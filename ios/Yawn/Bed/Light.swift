import Foundation
import simd
import SwiftUI

/// A light is a wall, the letters, and the cloth from its deepest shadow to its brightest crest; and the colours of the text
/// on it. Which one is on follows the clock, and lying down it is always night.
nonisolated enum Light: CaseIterable, Sendable {
    case morning, day, evening, night

    static func at(_ hour: Int, dark: Bool) -> Light {
        if dark { return .night }
        return switch hour { case 5..<11: .morning; case 11..<17: .day; default: .evening }
    }

    /// wall, letters, cloth ×5
    private var colors: [UInt32] {
        switch self {
        case .morning: [0xffcc57, 0x43257a, 0x7a5a9e, 0xb99ccc, 0xddcbe4, 0xf8f2f4, 0xffffff]
        case .day: [0xc4d3f7, 0xe8452b, 0x4a5da6, 0x8297dc, 0xb9c8f2, 0xeef2fd, 0xffffff]
        case .evening: [0xf2a19a, 0x7a1330, 0x6a4460, 0xb47f92, 0xdfbcc0, 0xf8edea, 0xffffff]
        case .night: [0x13070b, 0xcf6f60, 0x0a0306, 0x26080f, 0x5b1622, 0xa13c40, 0xe08d7c]
        }
    }
    /// x, y on the screen (0..1), how fast it falls off, how much it matters.
    private var lamp: SIMD4<Float> { self == .night ? [0.12, 0.1, 0.9, 0.85] : [0.2, 0, 0.25, 0.5] }

    /// wall, letters, cloth ×5 in OKLab, and the lamp: one flat list, so changing the light is one blend.
    var paint: [SIMD4<Float>] { colors.map(Self.lab) + [lamp] }

    static func lab(_ hex: UInt32) -> SIMD4<Float> {
        let c = [16, 8, 0].map { Double((hex >> $0) & 255) / 255 }.map { $0 <= 0.04045 ? $0 / 12.92 : pow(($0 + 0.055) / 1.055, 2.4) }
        let l = cbrt(0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2])
        let m = cbrt(0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2])
        let s = cbrt(0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2])
        return [Float(0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s), Float(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s),
                Float(0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s), 0]
    }

    /// The page: `--wall --cloth --ink --go --on-go` of the web's styles.
    struct Tones: Sendable { var wall, cloth, ink, go, onGo: Color }
    var tones: Tones {
        func c(_ hex: UInt32) -> Color { Color(.sRGB, red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
        return switch self {
        case .morning: Tones(wall: c(0xffe673), cloth: c(0xf6eff3), ink: c(0x2e1a5e), go: c(0x43257a), onGo: .white)
        case .day: Tones(wall: c(0xdeedff), cloth: c(0xebf0fd), ink: c(0x16224f), go: c(0xcf3a1f), onGo: .white)
        case .evening: Tones(wall: c(0xffb8b1), cloth: c(0xf6eae8), ink: c(0x5e0e26), go: c(0x7a1330), onGo: .white)
        case .night: Tones(wall: c(0x1a0d12), cloth: c(0x581621), ink: c(0xffd5c9), go: c(0xf0a08c), onGo: c(0x2a0a10))
        }
    }
}

/// The three cloth pictures and what each covers, in half letter strokes from the word's top left corner: x, y, width, height.
/// `tall` is how high the letters are in the same unit; the word is always 31.5 wide.
nonisolated enum Shape: String, Sendable {
    case wide, tall, plain
    var area: SIMD4<Float> {
        switch self { case .wide: [-5, -6, 56, 36]; case .tall: [-4, -9, 46, 81]; case .plain: [-8, -8, 68, 42.5] }
    }
    var tall: Double { switch self { case .wide: 19.5; case .tall: 30; case .plain: 0 } }
}

/// Where everything is on a stage of this size. The bed and the views both read it. The same questions as src/bed/layout.ts;
/// two columns begin at 900 points instead of 1024, so that the inner display of an iPhone Duo has them too (SPEC.md).
nonisolated struct Layout: Equatable, Sendable {
    var W: Double, H: Double
    var phone = false, low = false, side = false
    var pad = 0.0
    var shape = Shape.wide
    var word = CGRect.zero
    /// Where the hem is at the longest and at the shortest rest.
    var hi = 0.0, lo = 0.0
    /// Under the word, on the You page, and how thick the rolled edge is.
    var foot = 0.0, week = 0.0, roll = 0.0
    /// Where the second column starts, from the leading edge, and how wide the part of the hem you can hold is.
    var col = 0.0, grip = 0.0
    var top = 0.0, bottom = 0.0
    /// How far from the edges a row at the very top has to stay.
    var start = 0.0, end = 0.0
    /// The clock beside the camera of an iPhone Duo: a column on one side, which only the top of the screen makes room for.
    var clockStart = 0.0, clockEnd = 0.0
    static let clock = 160.0

    /// `scale`: how much larger than usual the text is. `safe`: what the system covers, leading and trailing already told apart.
    init(_ size: CGSize, safe: EdgeInsets = EdgeInsets(), corners: EdgeInsets = EdgeInsets(), scale: Double = 1, mirrored: Bool = false) {
        (W, H) = (max(size.width, 1), max(size.height, 1))
        phone = W <= 600
        low = H <= 500 && W > H
        side = !low && W >= 900 && W > H && scale < 1.7
        (start, end) = (max(corners.leading, safe.leading), max(corners.trailing, safe.trailing))
        if abs(safe.leading - safe.trailing) > 40 { (clockStart, clockEnd) = (safe.leading, safe.trailing) }
        pad = phone ? 20 : max(side ? 56 : 40, safe.leading - clockStart + 8, safe.trailing - clockEnd + 8)
        top = safe.top + (phone ? 72 : low ? 68 : 88)
        bottom = safe.bottom
        shape = H > W * 1.1 ? .tall : .wide
        let more = min(max(scale, 1), 1.35)
        let under = (phone ? 346 : low ? 20 : side ? H < 800 ? 304 : 344 : 290) * more + bottom // kept free for the sessions and the button
        let from = max(pad, clockStart)
        let across = low ? W * 0.42 : side ? min(W * 0.63, W - 466) : W - pad - from
        let unit = max(5, min(across / 31.5, (H - top - under) / shape.tall))
        let w = 31.5 * unit, h = shape.tall * unit
        word = CGRect(x: mirrored ? W - from - w : from, y: top, width: w, height: h)
        hi = top + h * (side ? 0.15 : 0.06) // beside the word is the ruler, and its first line keeps clear of the header
        lo = top + h * (side ? 0.95 : 0.86)
        foot = top + h
        week = H * (low ? 0.72 : 0.62)
        roll = (W * H).squareRoot() * 0.02
        col = from + w + (low ? 36 : 64)
        grip = side || low ? col - 20 : W
    }

    func height(_ pos: Double, of steps: Int) -> Double { lo - (lo - hi) * pos / Double(steps) }
}

/// How the bed lies.
nonisolated struct Lie: Equatable, Sendable {
    var light: Light
    var shape: Shape
    var word: CGRect
    var edge: Double
    /// How smooth the cloth lies away from the word, 0..1.
    var calm = 0.45
    var dim = 1.0
    /// How far each day of the week lifts the sheet, and where the days are: first x, column width.
    var days = [Double](repeating: 0, count: 7)
    var week: SIMD2<Double>?
    /// Below 1 is a slower, heavier pull.
    var pace = 1.0
    /// The sheet moves up over the wall with the page.
    var scrolls = true
}
