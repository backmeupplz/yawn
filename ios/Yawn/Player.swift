import AVFoundation
import MediaPlayer
import UIKit

/// Plays one recording: from the file when it is on the device, from the network otherwise.
@Observable final class Player {
    private(set) var session: Session?
    /// Playing, or about to as soon as there is sound.
    private(set) var isPlaying = false
    private(set) var isLoading = false
    private(set) var completed = false
    private(set) var error: String?
    private(set) var time: Double = 0

    @ObservationIgnored private let av = AVPlayer()
    @ObservationIgnored private var stream: Stream?
    @ObservationIgnored private var watches: [NSKeyValueObservation] = []
    @ObservationIgnored private var kept: Double = 0
    /// Seconds of it that were heard, and when that was last counted.
    @ObservationIgnored private var heard: Double = 0
    @ObservationIgnored private var counted = ContinuousClock.now
    @ObservationIgnored private let library: Library
    @ObservationIgnored private let file: (Session) -> URL?
    /// Called when play is pressed, before there is sound.
    @ObservationIgnored var onPlay: () -> Void = {}
    /// Called when anything the lock screen shows has changed.
    @ObservationIgnored var onChange: () -> Void = {}

    /// `file` finds the whole recording on the device.
    init(library: Library, file: @escaping (Session) -> URL?) {
        (self.library, self.file) = (library, file)
        av.allowsExternalPlayback = false
        _ = av.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 4), queue: .main) { [weak self] at in
            let seconds = at.seconds
            MainActor.assumeIsolated { self?.passed(seconds) }
        }
        watches = [av.observe(\.timeControlStatus) { [weak self] _, _ in Task { @MainActor in self?.look() } }]
        let center = NotificationCenter.default
        let ends: [(Notification.Name, @MainActor @Sendable (Player) -> Void)] = [
            (AVPlayerItem.didPlayToEndTimeNotification, { $0.ended() }),
            (AVPlayerItem.failedToPlayToEndTimeNotification, { $0.failed() }),
        ]
        for (name, act) in ends {
            center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                let item = (note.object as? AVPlayerItem).map(ObjectIdentifier.init)
                MainActor.assumeIsolated { if let self, item == self.av.currentItem.map(ObjectIdentifier.init) { act(self) } }
            }
        }
    }

    func play(_ next: Session) {
        if session?.id != next.id {
            put()
            session = next
            time = library.position(next)
            kept = time
            heard = 0
            completed = false
        }
        play()
    }

    func play() {
        guard let session else { return }
        onPlay()
        error = nil
        if completed {
            completed = false
            time = 0
            kept = 0
        }
        Audio.start()
        if av.currentItem == nil || av.currentItem?.status == .failed { load(session) }
        isPlaying = true
        isLoading = true
        av.play()
        look()
        onChange()
    }

    func pause() {
        guard isPlaying else { return }
        isPlaying = false
        isLoading = false
        av.pause()
        keep()
        onChange()
    }
    func toggle() { isPlaying ? pause() : play() }

    func seek(_ seconds: Double) {
        guard let session else { return }
        let next = min(max(seconds, 0), session.duration - 0.15)
        time = next
        completed = false
        keep()
        // Exact, so a chapter starts with its first word.
        av.seek(to: CMTime(seconds: next, preferredTimescale: 1000), toleranceBefore: .zero, toleranceAfter: .zero)
        onChange()
    }
    func skip(_ by: Double) { seek(time + by) }

    /// Puts the recording away.
    func close() {
        guard session != nil else { return }
        put()
        session = nil
        time = 0
        completed = false
        error = nil
        Audio.stop()
        onChange()
    }

    private func put() {
        if isPlaying || time > 0, !completed { keep() }
        av.pause()
        av.replaceCurrentItem(with: nil)
        stream?.close()
        stream = nil
        isPlaying = false
        isLoading = false
    }

    private func load(_ session: Session) {
        stream?.close()
        stream = nil
        let asset: AVURLAsset
        if let url = file(session) {
            asset = AVURLAsset(url: url, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
        } else if let stream = Stream(session.audio) {
            self.stream = stream
            asset = stream.asset()
        } else { return failed() }
        let item = AVPlayerItem(asset: asset)
        item.audioTimePitchAlgorithm = .timeDomain
        av.replaceCurrentItem(with: item)
        let watch = item.observe(\.status) { [weak self] _, _ in Task { @MainActor in self?.look() } }
        watches = [watches[0], watch]
        if time > 0 { av.seek(to: CMTime(seconds: time, preferredTimescale: 1000), toleranceBefore: .zero, toleranceAfter: .zero) }
    }

    private func look() {
        if isPlaying, av.currentItem?.status == .failed { return failed() }
        let loading = isPlaying && av.timeControlStatus != .playing
        if loading != isLoading {
            isLoading = loading
            if !loading { counted = .now } // waiting was not listening
            onChange()
        }
    }
    /// No more than the clock says: what was skipped was not heard.
    nonisolated static func heard(from: Double, to: Double, within clock: Double) -> Double { min(max(to - from, 0), clock) }
    private func passed(_ seconds: Double) {
        guard session != nil, isPlaying, !isLoading, seconds.isFinite, seconds > 0 else { return }
        let now = ContinuousClock.now
        heard += Self.heard(from: time, to: seconds, within: counted.duration(to: now).seconds)
        counted = now
        time = seconds
        if abs(seconds - kept) >= 3 { keep() }
    }
    private func keep() {
        guard let session, time >= 1 else { return }
        kept = time
        library.keep(time, session.id)
    }
    private func ended() {
        guard let session else { return }
        time = session.duration
        isPlaying = false
        isLoading = false
        completed = true
        library.keep(0, session.id)
        library.log(Entry(trackId: session.id, title: session.title, pillar: session.pillar, durationSec: session.duration.rounded(), kind: .guided), rested: heard.rounded())
        heard = 0
        av.replaceCurrentItem(with: nil)
        stream?.close()
        stream = nil
        Audio.stop()
        onChange()
    }
    private func failed() {
        guard session != nil else { return }
        keep()
        av.replaceCurrentItem(with: nil)
        stream?.close()
        stream = nil
        isPlaying = false
        isLoading = false
        error = say("player.error")
        onChange()
    }
}

/// The device's sound: playback that goes on with the screen off and the ringer silent.
enum Audio {
    static func start() {
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback)
        try? session.setActive(true)
    }
    /// Gives the sound back to whoever had it before.
    static func stop() { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }

    enum Event { case interrupted, over(resume: Bool), unplugged, reset }

    static func watch(_ act: @escaping @MainActor @Sendable (Event) -> Void) {
        let center = NotificationCenter.default
        func on(_ name: Notification.Name, _ read: @escaping @Sendable (Notification) -> Event?) {
            center.addObserver(forName: name, object: nil, queue: .main) { note in
                let event = read(note)
                MainActor.assumeIsolated { if let event { act(event) } }
            }
        }
        on(AVAudioSession.interruptionNotification) { note in
            switch (note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init) {
            case .began: .interrupted
            case .ended: .over(resume: (note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt).map { AVAudioSession.InterruptionOptions(rawValue: $0).contains(.shouldResume) } ?? false)
            default: nil
            }
        }
        on(AVAudioSession.routeChangeNotification) { note in
            (note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt).flatMap(AVAudioSession.RouteChangeReason.init) == .oldDeviceUnavailable ? .unplugged : nil
        }
        on(AVAudioSession.mediaServicesWereResetNotification) { _ in .reset }
    }
}
