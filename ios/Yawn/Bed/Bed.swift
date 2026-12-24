import MediaPlayer
@preconcurrency import Metal
import SwiftUI

/// The bed: a wall, the word "yawn", and a sheet pulled over it. A port of src/bed/bed.ts and sheet.frag: the same baked cloth,
/// lights, spring and breathing. The rest of the app only says where the hem is and where the word lies, in points.
final class Bed: UIView {
    override class var layerClass: AnyClass { CAMetalLayer.self }
    private var metal: CAMetalLayer { layer as! CAMetalLayer }

    /// Breathing changes the light by less than one step of brightness per frame at this rate; more frames only heat the device.
    private static let calmRate = CAFrameRateRange(minimum: 10, maximum: 20, preferred: 15)
    private static let fullRate = CAFrameRateRange(minimum: 60, maximum: 120, preferred: 120)

    /// Follows the hem: how high it lies, and whether the sheet reaches the top of the screen.
    var onHem: (Double, Bool) -> Void = { _, _ in }
    /// How far from the left and the right a row at the top has to stay.
    var onCorners: (UIEdgeInsets) -> Void = { _ in }
    /// How far the page is scrolled.
    var scrolled: () -> Double = { 0 }
    var still = UIAccessibility.isReduceMotionEnabled { didSet { if still != oldValue { wake() } } }
    /// Nothing is drawn while nobody sees it.
    var isSeen = true { didSet { if isSeen != oldValue { isSeen ? wake() : stop() } } }

    private struct Now {
        var edge = 0.0, side = 0.0
        var word = SIMD4<Double>(0, 0, 1, 1)
        var calm = 0.0, dim = 1.0
        var days = SIMD8<Double>.zero
        var paint = Light.day.paint
    }
    private var now = Now()
    private(set) var to: Lie?
    private var goal = Now()
    private var speed = 0.0, sideSpeed = 0.0, lift = 0.0, slip = 0.0, breath = 0.0
    private var link: CADisplayLink?
    private var moving = false, last = 0.0, sheet: (any MTLTexture)?, hung: Shape?
    private var scale = 1.0, watched = 0, spent = 0.0, before = Double.infinity

    override init(frame: CGRect) {
        super.init(frame: frame)
        isUserInteractionEnabled = false
        isAccessibilityElement = false
        metal.device = Cloth.device
        metal.pixelFormat = .bgra8Unorm
        metal.colorspace = CGColorSpace(name: CGColorSpace.sRGB)
        metal.framebufferOnly = true
        metal.isOpaque = true
        metal.presentsWithTransaction = true // the hem moves in the same frame as the text on it
        NotificationCenter.default.addObserver(forName: UIAccessibility.reduceMotionStatusDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.still = UIAccessibility.isReduceMotionEnabled }
        }
    }
    required init?(coder: NSCoder) { nil }

    override func willMove(toWindow window: UIWindow?) {
        if window == nil { link?.invalidate(); link = nil }
    }
    override func didMoveToWindow() {
        guard window != nil, link == nil else { return }
        let link = CADisplayLink(target: Weak(self), selector: #selector(Weak.tick(_:)))
        link.isPaused = true
        link.add(to: .main, forMode: .common)
        self.link = link
        resize()
        wake()
    }
    override func layoutSubviews() {
        super.layoutSubviews()
        // The buttons of an iPad's window and the clock beside the camera of an iPhone Duo reach into the corners.
        if #available(iOS 26, *) { onCorners(edgeInsets(for: .safeArea(cornerAdaptation: .horizontal))) } else { onCorners(safeAreaInsets) }
        resize()
    }
    private func resize() {
        let d = (window?.screen.scale ?? traitCollection.displayScale) * scale
        let size = CGSize(width: (bounds.width * d).rounded(), height: (bounds.height * d).rounded())
        guard size.width > 0, size != metal.drawableSize else { return }
        metal.contentsScale = d
        metal.drawableSize = size
        if sheet != nil { draw() } // a resized layer shows the old picture stretched until it is drawn again
    }

    func lie(_ next: Lie, jump: Bool = false) {
        let old = to
        guard next != old || jump else { return }
        let up = next.scrolls ? scrolled() : 0
        if let old, next.scrolls != old.scrolls { slip += lift - up } // let go of the difference slowly
        let soon = !moving && !jump && old != nil && abs(next.edge - old!.edge) < 2 && next.light == old!.light && next.word == old!.word && next.days == old!.days
        to = next
        goal = Now(edge: next.edge, side: next.edge, word: [next.word.minX, next.word.minY, next.word.width, next.word.height], calm: next.calm, dim: next.dim,
                   days: SIMD8(next.days + [0]), paint: next.light.paint)
        if next.shape != hung {
            now.word = goal.word // another picture hangs elsewhere: go there at once
            hang(next.shape)
        }
        if jump {
            settle()
            lift = up
            if sheet != nil { draw() }
        }
        if !soon || still { wake() } // otherwise the next calm frame will do
    }

    /// The page was scrolled: the sheet goes with it in this very frame.
    func follow() {
        guard sheet != nil, isSeen, to?.scrolls == true, scrolled() != lift else { return }
        lift = scrolled()
        draw()
        tell()
    }

    private func hang(_ shape: Shape) {
        hung = shape
        if let ready = Cloth.ready(shape) { sheet = ready; return }
        sheet = nil
        Task {
            let texture = await Cloth.texture(shape)
            guard shape == hung else { return }
            sheet = texture
            wake()
            _ = await Cloth.texture(.plain) // the other pages lie on it, so have it ready
        }
    }

    private func settle() {
        now = goal
        (speed, sideSpeed, slip) = (0, 0, 0)
    }

    /// One step towards `goal`. Says whether anything still moves enough to need every frame.
    private func step(_ dt: Double) -> Bool {
        let pace = to?.pace ?? 1
        // The sheet is a heavy spring; its sides trail behind the hand.
        let k = 70 * pace * pace, damp = 13.5 * pace
        let n = max(4, Int((dt / 0.005).rounded(.up))), h = dt / Double(n)
        for _ in 0..<n {
            speed += ((goal.edge - now.edge) * k - speed * damp) * h
            now.edge += speed * h
            sideSpeed += ((now.edge - now.side) * k * 0.9 - sideSpeed * damp) * h
            now.side += sideSpeed * h
        }
        var busy = abs(speed) + abs(sideSpeed) > 12 || abs(goal.edge - now.edge) > 1
        let ease = 1 - exp(-dt * 5.5 * pace), slower = 1 - exp(-dt * 2.6 * pace)
        func near(_ a: inout Double, _ b: Double, _ by: Double, _ visible: Double) {
            busy = busy || abs(b - a) > visible
            a += (b - a) * by
        }
        near(&slip, 0, ease, 0.7)
        for i in 0..<4 { near(&now.word[i], goal.word[i], ease, 0.7) }
        for i in 0..<7 { near(&now.days[i], goal.days[i], ease, 0.7) }
        near(&now.calm, goal.calm, ease, 0.02)
        near(&now.dim, goal.dim, slower, 0.02)
        for i in now.paint.indices {
            let d = goal.paint[i] - now.paint[i]
            busy = busy || simd_reduce_max(simd_abs(d)) > 0.004
            now.paint[i] += d * Float(slower)
        }
        return busy
    }

    /// If motion keeps missing frames, draw fewer pixels. If that does not help, the system is only saving power: go back.
    private func watch(_ gap: Double) {
        spent += gap
        watched += 1
        guard watched >= 20 else { return }
        let mean = spent / Double(watched)
        (watched, spent) = (0, 0)
        guard mean > 0.024, before != 0 else { return }
        let helped = mean < before * 0.9
        if helped, scale <= 0.5 { return }
        scale = helped ? scale * 0.75 : 1
        before = helped ? mean : 0
        resize()
    }

    fileprivate func tick(_ link: CADisplayLink) {
        guard sheet != nil, isSeen else { return stop() }
        #if DEBUG
        let began = CACurrentMediaTime()
        defer { Frames.count(CACurrentMediaTime() - began, moving) }
        #endif
        let gap = last == 0 ? 1.0 / 60 : link.targetTimestamp - last
        last = link.targetTimestamp
        if moving, gap < 0.5 { watch(gap) }
        let dt = min(gap, 0.1), up = to?.scrolls == true ? scrolled() : 0, went = up != lift
        lift = up
        breath += dt
        if still {
            settle()
            moving = false
        } else { moving = step(dt) || went }
        draw()
        tell()
        if still { return stop() }
        let rate = moving ? Self.fullRate : Self.calmRate
        if link.preferredFrameRateRange != rate { link.preferredFrameRateRange = rate }
    }
    private func tell() { onHem(now.edge, now.edge < lift + slip) }

    private func stop() {
        link?.isPaused = true
        last = 0
        moving = false
    }
    /// Something changed: draw every frame until it is still again.
    private func wake() {
        guard sheet != nil, isSeen, let link else { return }
        if link.isPaused { last = 0 }
        link.preferredFrameRateRange = Self.fullRate
        link.isPaused = false
    }

    private func draw() {
        guard let sheet, let to, metal.drawableSize.width > 0, let drawable = metal.nextDrawable(), let buffer = Cloth.queue?.makeCommandBuffer() else { return }
        let inhaled = still ? 0 : 0.5 - 0.5 * cos(2 * .pi * pow((breath / 6.6).truncatingRemainder(dividingBy: 1), 1.25))
        var u = Uniforms(paint: now.paint)
        u.word = SIMD4<Float>(now.word)
        u.area = to.shape.area
        u.res = [Float(drawable.texture.width), Float(drawable.texture.height)]
        u.dpr = Float(Double(drawable.texture.width) / bounds.width)
        u.edge = [Float(now.edge), Float(now.side)]
        if let week = to.week { u.week = [Float(week.x), Float(week.y), 1, 0] }
        u.days = SIMD8<Float>(now.days)
        (u.breath, u.dim, u.calm, u.lift) = (Float(inhaled), Float(now.dim), Float(now.calm), Float(lift + slip))
        Cloth.paint(u, sheet, on: drawable.texture, buffer)
        buffer.commit()
        buffer.waitUntilScheduled()
        drawable.present()
    }

    /// The word under the sheet at night, for the lock screen.
    static func artwork() -> MPMediaItemArtwork? {
        guard let image = Cloth.picture(600) else { return nil }
        // The system asks from a thread of its own.
        return MPMediaItemArtwork(boundsSize: image.size) { @Sendable _ in image }
    }

    private final class Weak: NSObject {
        weak var bed: Bed?
        init(_ bed: Bed) { self.bed = bed }
        @objc func tick(_ link: CADisplayLink) { bed?.tick(link) ?? link.invalidate() }
    }
}

nonisolated private struct Uniforms {
    var word = SIMD4<Float>.zero, lamp: SIMD4<Float>, area = SIMD4<Float>.zero
    var cloth: (SIMD4<Float>, SIMD4<Float>, SIMD4<Float>, SIMD4<Float>, SIMD4<Float>), wall: SIMD4<Float>, ink: SIMD4<Float>
    var res = SIMD2<Float>.zero, edge = SIMD2<Float>.zero
    var week: SIMD4<Float> = [0, 1, 0, 0]
    var days = SIMD8<Float>.zero
    var dpr: Float = 1, breath: Float = 0, dim: Float = 1, calm: Float = 0, lift: Float = 0

    init(paint: [SIMD4<Float>]) {
        (wall, ink) = (paint[0], paint[1])
        cloth = (paint[2], paint[3], paint[4], paint[5], paint[6])
        lamp = paint[7]
    }
}

/// What every bed is drawn with.
private enum Cloth {
    static let device = MTLCreateSystemDefaultDevice()
    static let queue = device?.makeCommandQueue()
    /// The shader is compiled on the device, off the main thread, so that no build machine needs Xcode's separate Metal toolchain.
    /// That takes up to a second on the very first start, with only the wall to see, and 3 ms later, as the system keeps the result.
    // ponytail: with the Metal toolchain on the CI Mac, Sheet.msl can become Sheet.metal and this makeDefaultLibrary().
    nonisolated private static func compile(_ device: (any MTLDevice)?) -> (any MTLRenderPipelineState)? {
        #if DEBUG
        let began = CACurrentMediaTime()
        defer { print("sheet compiled in", CACurrentMediaTime() - began) }
        #endif
        guard let device, let url = Bundle.main.url(forResource: "Sheet", withExtension: "msl"), let source = try? String(contentsOf: url, encoding: .utf8),
              let library = try? device.makeLibrary(source: source, options: nil) else { return nil }
        let d = MTLRenderPipelineDescriptor()
        d.vertexFunction = library.makeFunction(name: "sheetVertex")
        d.fragmentFunction = library.makeFunction(name: "sheetFragment")
        d.colorAttachments[0].pixelFormat = .bgra8Unorm
        return try? device.makeRenderPipelineState(descriptor: d)
    }
    private static let compiling = Task.detached(priority: .userInitiated) { [device] in compile(device) }
    private static var pipeline: (any MTLRenderPipelineState)?
    private static var textures: [Shape: any MTLTexture] = [:]
    private static var loading: [Shape: Task<(any MTLTexture)?, Never>] = [:]

    static func ready(_ shape: Shape) -> (any MTLTexture)? { textures[shape] }

    static func texture(_ shape: Shape) async -> (any MTLTexture)? {
        if let found = textures[shape] { return found }
        _ = compiling
        let task = loading[shape] ?? Task.detached(priority: .userInitiated) { [device] in load(shape, device) }
        loading[shape] = task
        if pipeline == nil { pipeline = await compiling.value }
        textures[shape] = await task.value
        loading[shape] = nil
        return textures[shape]
    }

    /// The picture as one grey channel.
    nonisolated private static func load(_ shape: Shape, _ device: (any MTLDevice)?) -> (any MTLTexture)? {
        guard let device, let url = Bundle.main.url(forResource: shape.rawValue, withExtension: "webp"), let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { return nil }
        let (w, h) = (image.width, image.height)
        // The numbers in the file are the light itself, so no colour profile may touch them.
        guard let context = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w, space: image.colorSpace?.model == .monochrome ? image.colorSpace! : CGColorSpaceCreateDeviceGray(), bitmapInfo: 0) else { return nil }
        context.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h))
        let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .r8Unorm, width: w, height: h, mipmapped: false)
        d.usage = .shaderRead
        guard let data = context.data, let texture = device.makeTexture(descriptor: d) else { return nil }
        texture.replace(region: MTLRegionMake2D(0, 0, w, h), mipmapLevel: 0, withBytes: data, bytesPerRow: w)
        return texture
    }

    static func paint(_ uniforms: Uniforms, _ sheet: any MTLTexture, on target: any MTLTexture, _ buffer: any MTLCommandBuffer) {
        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target
        pass.colorAttachments[0].loadAction = .dontCare
        pass.colorAttachments[0].storeAction = .store
        guard let pipeline, let encoder = buffer.makeRenderCommandEncoder(descriptor: pass) else { return }
        encoder.setRenderPipelineState(pipeline)
        encoder.setFragmentTexture(sheet, index: 0)
        withUnsafeBytes(of: uniforms) { encoder.setFragmentBytes($0.baseAddress!, length: MemoryLayout<Uniforms>.stride, index: 0) }
        encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
        encoder.endEncoding()
    }

    static func picture(_ size: Int) -> UIImage? {
        guard pipeline != nil, let sheet = textures[.wide] ?? load(.wide, device), let buffer = queue?.makeCommandBuffer() else { return nil }
        let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .bgra8Unorm, width: size, height: size, mipmapped: false)
        d.usage = [.renderTarget, .shaderRead]
        d.storageMode = .shared
        guard let target = device?.makeTexture(descriptor: d) else { return nil }
        var u = Uniforms(paint: Light.night.paint)
        let width = Double(size) * 0.78, height = width / 31.5 * Shape.wide.tall
        u.word = SIMD4<Float>(SIMD4(Double(size) * 0.11, Double(size) * 0.24, width, height))
        u.area = Shape.wide.area
        u.res = SIMD2(repeating: Float(size))
        u.edge = SIMD2(repeating: Float(Double(size) * 0.24 + height * 0.5))
        (u.dim, u.calm) = (1, 0.1)
        paint(u, sheet, on: target, buffer)
        buffer.commit()
        buffer.waitUntilCompleted()
        var bytes = [UInt8](repeating: 0, count: size * size * 4)
        target.getBytes(&bytes, bytesPerRow: size * 4, from: MTLRegionMake2D(0, 0, size, size), mipmapLevel: 0)
        let info = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.noneSkipFirst.rawValue
        guard let provider = CGDataProvider(data: Data(bytes) as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB),
              let image = CGImage(width: size, height: size, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: size * 4, space: space, bitmapInfo: CGBitmapInfo(rawValue: info), provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        else { return nil }
        return UIImage(cgImage: image)
    }
}

/// Where the hem is right now. Apart from everything else, as it moves with every frame.
@Observable final class Hem {
    var y = 0.0
    var covered = false
    /// The page's own scroll view, which the bed follows without a frame of delay.
    @ObservationIgnored weak var scroll: UIScrollView? { didSet { if scroll !== oldValue { watch() } } }
    @ObservationIgnored weak var bed: Bed?
    @ObservationIgnored private var offset: NSKeyValueObservation?

    private func watch() {
        offset = scroll?.observe(\.contentOffset) { [weak self] _, _ in
            MainActor.assumeIsolated { self?.bed?.follow() }
        }
    }
}

struct BedView: UIViewRepresentable {
    let lie: Lie
    let size: CGSize
    let hem: Hem
    let isSeen: Bool
    @Binding var corners: UIEdgeInsets

    func makeUIView(context: Context) -> Bed {
        let bed = Bed()
        hem.bed = bed
        bed.scrolled = { [weak hem] in Double(hem?.scroll?.contentOffset.y ?? 0) }
        bed.onHem = { [weak hem] y, covered in
            guard let hem else { return }
            if abs(y - hem.y) >= 0.05 { hem.y = y }
            if covered != hem.covered { hem.covered = covered }
        }
        bed.onCorners = { next in if next.left != corners.left || next.right != corners.right { Task { corners = next } } }
        return bed
    }
    func updateUIView(_ bed: Bed, context: Context) {
        bed.isSeen = isSeen
        if context.coordinator.size != size {
            // The first time, the sheet is pulled up as you arrive.
            var first = lie
            if context.coordinator.size == .zero { first.edge = size.height * 1.04 }
            context.coordinator.size = size
            bed.lie(first, jump: true)
        }
        bed.lie(lie)
    }
    final class Coordinator { var size = CGSize.zero }
    func makeCoordinator() -> Coordinator { Coordinator() }
}

/// Finds the scroll view it lies in.
struct ScrollFinder: UIViewRepresentable {
    let hem: Hem
    final class Finder: UIView {
        var found: (UIScrollView) -> Void = { _ in }
        override func didMoveToWindow() {
            var view = superview
            while let next = view, !(next is UIScrollView) { view = next.superview }
            if let scroll = view as? UIScrollView { found(scroll) }
        }
    }
    func makeUIView(context: Context) -> Finder {
        let view = Finder()
        view.isUserInteractionEnabled = false
        view.found = { [weak hem] in hem?.scroll = $0 }
        return view
    }
    func updateUIView(_ view: Finder, context: Context) {}
}
