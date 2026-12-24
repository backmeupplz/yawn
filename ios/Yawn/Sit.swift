import AVFoundation
import UIKit

/// The timer: counts down, or up when it is open-ended, with an ambience and bells.
///
/// It has to ring on time for hours with the phone locked. iOS lets an app run then only while it plays, so an audio engine
/// runs for as long as the timer does, silent if no ambience is chosen. Time is a monotonic clock, not ticks, and each bell
/// is one exact wake-up that is set again after the last.
@Observable final class Sit {
    enum Status: String, Codable { case idle, running, paused, finished }

    private(set) var status = Status.idle
    /// In seconds; nil without an end.
    private(set) var duration: Double?
    /// Seconds passed, moving a few times a second while someone looks.
    private(set) var passed: Double = 0

    var isActive: Bool { status == .running || status == .paused }
    var left: Double { max(0, (duration ?? 0) - passed) }

    @ObservationIgnored private let library: Library
    @ObservationIgnored private let sound = Sound()
    /// What had passed when it was last started, and since when it runs.
    @ObservationIgnored private var before: Double = 0
    @ObservationIgnored private var since = ContinuousClock.now
    @ObservationIgnored private var ticks: Timer?
    @ObservationIgnored private var bell: DispatchSourceTimer?
    @ObservationIgnored private var rung = 0
    @ObservationIgnored var onPlay: () -> Void = {}
    @ObservationIgnored var onChange: () -> Void = {}
    /// Nobody sees the clock while the app is in the background.
    @ObservationIgnored var isSeen = true { didSet { if isSeen != oldValue { tick(); clockwork() } } }

    private struct Kept: Codable { var duration: Double?, passed: Double }

    init(library: Library) {
        self.library = library
        // If the app went away while a timer ran, it comes back paused where its sound stopped.
        if let kept = Stored.read(Kept?.self, "timer") ?? nil, kept.duration.map({ kept.passed < $0 - 1 }) ?? true, kept.passed > 1 {
            (duration, passed, before, status) = (kept.duration, kept.passed, kept.passed, .paused)
        }
        sound.onTrouble = { [weak self] in self?.pause() }
    }

    private var elapsed: Double {
        status == .running ? before + since.duration(to: .now).seconds : before
    }

    func start() {
        let settings = library.settings
        duration = settings.open ? nil : Double(settings.minutes) * 60
        before = 0
        run()
        sound.ring(.soft, 0.6)
    }
    func resume() {
        if status == .paused { run() }
    }
    func toggle() { status == .running ? pause() : resume() }

    private func run() {
        onPlay()
        Audio.start()
        since = .now
        status = .running
        passed = before
        rung = bells(before)
        sound.start(library.settings.ambience)
        keep()
        clockwork()
        onChange()
    }

    func pause() {
        guard status == .running else { return }
        before = min(elapsed, duration ?? .infinity)
        passed = before
        status = .paused
        sound.stop()
        keep()
        clockwork()
        onChange()
    }

    /// Changes how long it still has.
    func setLeft(_ seconds: Double) {
        guard isActive else { return }
        duration = elapsed + seconds
        keep()
        tick()
        clockwork()
        onChange()
    }
    func addFive() { setLeft(left + 300) }

    /// Ended by hand. An open-ended one that ran a minute or longer counts, and is asked about.
    func end() {
        let ran = elapsed
        if isActive, duration == nil, ran >= 60 {
            duration = ran.rounded()
            finish(ringing: library.settings.closingBell)
        } else { reset() }
    }
    func reset() {
        if status == .running { sound.stop() }
        status = .idle
        before = 0
        passed = 0
        duration = nil
        keep()
        clockwork()
        onChange()
    }

    private func finish(ringing: Bool) {
        let ran = duration ?? 0
        before = ran
        passed = ran
        status = .finished
        // The sound stays on until the bell has rung out, or iOS would stop the app in the middle of it.
        sound.stop(after: ringing ? Sound.Bell.double.length : 0)
        if ringing { sound.ring(.double, 0.8) }
        library.log(Entry(title: "Unguided meditation · \(minutesOf(ran)) min", pillar: .meditation, durationSec: ran.rounded(), kind: .timer))
        keep()
        clockwork()
        onChange()
    }

    func soundChanged() {
        if status == .running { sound.start(library.settings.ambience) }
    }
    func bellsChanged() {
        rung = bells(elapsed)
        clockwork()
    }
    /// The system took the audio down and built it up again.
    func rebuild() {
        sound.build()
        if status == .running { sound.start(library.settings.ambience) }
    }

    // MARK: The clock

    /// How many interval bells there are up to a moment.
    private func bells(_ seconds: Double) -> Int { Self.bells(seconds, every: library.settings.bellEvery) }
    nonisolated static func bells(_ seconds: Double, every minutes: Int) -> Int { minutes > 0 ? Int((seconds + 0.05) / Double(minutes * 60)) : 0 }
    /// When something happens next: the next bell or the end, in seconds passed.
    nonisolated static func next(after seconds: Double, every minutes: Int, duration: Double?) -> Double? {
        let ring = minutes > 0 ? Double((bells(seconds, every: minutes) + 1) * minutes * 60) : nil
        // The last bell and the end at the same moment are only the end.
        return [ring.flatMap { r in duration.map { r < $0 - 0.35 } ?? true ? r : nil }, duration].compactMap { $0 }.min()
    }

    private func clockwork() {
        ticks?.invalidate()
        ticks = nil
        bell?.cancel()
        bell = nil
        guard status == .running else { return }
        if isSeen {
            let timer = Timer(timeInterval: 0.25, repeats: true) { [weak self] _ in MainActor.assumeIsolated { self?.tick() } }
            timer.tolerance = 0.05
            RunLoop.main.add(timer, forMode: .common)
            ticks = timer
        }
        // At least once a minute, to keep how far it got.
        let now = elapsed
        let wait = min((Self.next(after: now, every: library.settings.bellEvery, duration: duration) ?? .infinity) - now, 60)
        let timer = DispatchSource.makeTimerSource(flags: .strict, queue: .main)
        timer.schedule(wallDeadline: .now() + max(wait, 0), leeway: .nanoseconds(0))
        timer.setEventHandler { [weak self] in MainActor.assumeIsolated { self?.due() } }
        timer.activate()
        bell = timer
    }

    private func tick() {
        guard status == .running else { return }
        let now = duration.map { min(elapsed, $0) } ?? elapsed
        if Int(now * 4) != Int(passed * 4) { passed = now }
    }

    private func due() {
        guard status == .running else { return }
        let now = elapsed
        if let duration, now >= duration - 0.02 { return finish(ringing: library.settings.closingBell) }
        let count = bells(now)
        if count > rung {
            sound.ring(.soft, 0.5)
            log("bell \(count)", now)
        }
        rung = count
        keep()
        clockwork()
    }

    private func keep() {
        let kept: Kept? = isActive ? Kept(duration: duration, passed: elapsed) : nil
        Stored.write(kept, "timer")
    }

    /// `-belllog 1` writes down when each bell rang, to check hours of them.
    private func log(_ what: String, _ at: Double) {
        #if DEBUG
        guard UserDefaults.standard.bool(forKey: "belllog") else { return }
        let line = "\(Date.now.formatted(Entry.iso)) \(what) at \(String(format: "%.3f", at)) s, app \(UIApplication.shared.applicationState.rawValue), engine \(sound.isRunning)\n"
        let url = URL.documentsDirectory.appending(path: "bells.log")
        if let handle = try? FileHandle(forWritingTo: url) {
            _ = try? handle.seekToEnd()
            try? handle.write(contentsOf: Data(line.utf8))
            try? handle.close()
        } else { try? Data(line.utf8).write(to: url) }
        #endif
    }
}

extension Duration {
    nonisolated var seconds: Double { Double(components.seconds) + Double(components.attoseconds) / 1e18 }
}

/// An engine that always runs while the timer does: an ambience that loops without a seam, and bells over it.
final class Sound {
    enum Bell: String {
        case soft = "bell-soft", double = "bell-double"
        var length: Double { self == .soft ? 5.5 : 9.5 }
    }

    private var engine = AVAudioEngine()
    private var ambience = AVAudioPlayerNode()
    private var bells = AVAudioPlayerNode()
    private var buffers: [String: AVAudioPCMBuffer] = [:]
    private var fading: Task<Void, Never>?
    private var stopping: Task<Void, Never>?
    private var watch: (any NSObjectProtocol)?
    /// What should be sounding, nil while nothing should.
    private var wanted: Ambience?
    /// The engine would not start: nothing would ring.
    var onTrouble: () -> Void = {}
    var isRunning: Bool { engine.isRunning }

    init() { build() }

    func build() {
        engine = AVAudioEngine()
        ambience = AVAudioPlayerNode()
        bells = AVAudioPlayerNode()
        let format = AVAudioFormat(standardFormatWithSampleRate: 44100, channels: 2)
        for node in [ambience, bells] {
            engine.attach(node)
            engine.connect(node, to: engine.mainMixerNode, format: format)
        }
        if let watch { NotificationCenter.default.removeObserver(watch) }
        // New headphones, another sample rate: the engine has stopped itself and wants to be started again.
        watch = NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { if let self, let wanted = self.wanted { self.start(wanted) } }
        }
    }

    func start(_ next: Ambience) {
        stopping?.cancel()
        fading?.cancel()
        wanted = next
        ambience.stop()
        if !engine.isRunning {
            engine.prepare()
            do { try engine.start() } catch { return onTrouble() }
        }
        bells.play()
        guard next != .none, let loop = loop(next.rawValue) else { return }
        ambience.volume = 0
        ambience.scheduleBuffer(loop, at: nil, options: .loops)
        ambience.play()
        fade(to: 0.55, 1.4)
    }

    /// Fades out, waits for a last bell, and lets the device sleep.
    func stop(after seconds: Double = 0) {
        wanted = nil
        fade(to: 0, 0.25)
        stopping?.cancel()
        stopping = Task {
            try? await Task.sleep(for: .seconds(seconds + 0.4))
            guard !Task.isCancelled else { return }
            ambience.stop()
            bells.stop()
            engine.stop()
            Audio.stop()
        }
    }

    func ring(_ bell: Bell, _ volume: Float) {
        guard engine.isRunning, let buffer = buffer(bell.rawValue) else { return }
        bells.volume = volume
        bells.scheduleBuffer(buffer, at: nil, options: .interrupts)
        bells.play()
    }

    private func fade(to volume: Float, _ seconds: Double) {
        fading?.cancel()
        let from = ambience.volume, node = ambience
        fading = Task {
            for step in 1...20 {
                try? await Task.sleep(for: .seconds(seconds / 20))
                guard !Task.isCancelled else { return }
                node.volume = from + (volume - from) * Float(step) / 20
            }
        }
    }

    private func buffer(_ name: String) -> AVAudioPCMBuffer? {
        if let found = buffers[name] { return found }
        guard let url = Bundle.main.url(forResource: name, withExtension: "mp3"), let file = try? AVAudioFile(forReading: url),
              let buffer = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)), (try? file.read(into: buffer)) != nil
        else { return nil }
        if name.hasPrefix("bell") { buffers[name] = buffer }
        return buffer
    }

    /// An mp3 begins and ends with a little silence: the end is laid over the beginning, and the loop has no seam.
    private func loop(_ name: String) -> AVAudioPCMBuffer? {
        guard let all = buffer(name), let samples = all.floatChannelData else { return nil }
        let rate = Int(all.format.sampleRate), edge = rate / 10, over = rate
        let count = Int(all.frameLength) - 2 * edge - over
        guard count > over, let out = AVAudioPCMBuffer(pcmFormat: all.format, frameCapacity: AVAudioFrameCount(count)), let to = out.floatChannelData else { return all }
        out.frameLength = AVAudioFrameCount(count)
        for channel in 0..<Int(all.format.channelCount) {
            let from = samples[channel] + edge
            to[channel].update(from: from, count: count)
            for i in 0..<over {
                let t = Float(i) / Float(over)
                to[channel][i] = from[i] * t.squareRoot() + from[count + i] * (1 - t).squareRoot()
            }
        }
        return out
    }
}
