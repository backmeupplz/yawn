import MediaPlayer
import SwiftUI

nonisolated enum Page: Hashable { case rest(Pillar), timer, you, credits }

/// Everything the screens share.
@Observable final class Model {
    let net = Net()
    let library = Library()
    let shelf: Shelf
    let downloads: Downloads
    let player: Player
    let sit: Sit

    private(set) var page: Page
    /// The recording that was picked; otherwise the closest one is.
    private(set) var picked: Session.ID?
    /// Lying down: the player is open.
    private(set) var lying = false
    /// Where the sheet is while a hand holds it, and where the pointer would put it.
    var hand: Double?
    var hover: Double?
    /// Says something for a few seconds.
    private(set) var toast: String?
    /// A download that waits for an answer about mobile data.
    var asking: [Session]?

    /// The question about Apple Health is open: there is no answer yet, whatever happens to the app meanwhile.
    @ObservationIgnored private var askingHealth = false
    @ObservationIgnored private var interrupted: (() -> Void)?
    @ObservationIgnored private var toasting: Task<Void, Never>?
    @ObservationIgnored private var artwork: MPMediaItemArtwork?

    init() {
        let shelf = Shelf()
        (self.shelf, page) = (shelf, .rest(library.settings.pillar))
        let downloads = Downloads(net: net, library: library)
        self.downloads = downloads
        player = Player(library: library) { downloads.url($0.id) ?? Stream.whole($0.audio) }
        sit = Sit(library: library)

        player.onPlay = { [weak self] in self?.sit.pause() }
        sit.onPlay = { [weak self] in self?.player.close() }
        player.onChange = { [weak self] in self?.changed() }
        sit.onChange = { [weak self] in self?.changed() }
        net.onChange = { [weak self] in self?.downloads.rulesChanged() }
        Audio.watch { [weak self] in self?.heard($0) }
        listen()
        #if DEBUG
        Hooks.run(self)
        #endif
    }

    /// What 1.x kept is read once. Until that worked it stays where it is and is tried again on the next start.
    func moveIn() async {
        let done = "moved-in"
        guard !UserDefaults.standard.bool(forKey: done) else { return }
        if OldStorage.isThere {
            guard let old = await OldStorage().read(), library.take(Old(old)) else { return }
            if case .rest = page { page = .rest(library.settings.pillar) }
            await OldStorage.remove()
        }
        UserDefaults.standard.set(true, forKey: done)
    }

    func refresh() async {
        await shelf.refresh()
        downloads.renew(shelf)
    }

    // MARK: What you want

    var pillar: Pillar { library.settings.pillar }
    var timing: Bool { page == .timer }
    var steps: Int { timing ? Ruler.top : shelf.lastMark }
    /// How long to rest with a recording.
    var minutes: Int { min(library.settings.minutes, Ruler.marks[shelf.lastMark]) }
    var near: [Session] { shelf.nearest(pillar, minutes) }
    var chosen: Session? { shelf[picked] ?? near.first }
    /// The length the timer page speaks about.
    var timerMinutes: Int { sit.isActive ? max(1, Int((sit.left / 60).rounded(.up))) : library.settings.minutes }
    /// The timer page shows one without an end.
    var isOpen: Bool { sit.isActive ? sit.duration == nil : library.settings.open }
    /// Where the sheet lies on the ruler.
    var pos: Double {
        if let hand { return hand }
        if timing { return isOpen ? Double(steps) : Ruler.mark(of: sit.isActive ? sit.left / 60 : Double(library.settings.minutes)) }
        return Ruler.mark(of: Double(minutes))
    }

    func setMinutes(_ next: Int) {
        let next = min(max(next, 1), Ruler.longest)
        if timing, sit.isActive, sit.duration != nil { sit.setLeft(Double(next) * 60) } else if !(timing && sit.isActive) {
            library.settings.minutes = next
            if timing { library.settings.open = false }
        }
        if !timing { picked = nil }
    }
    /// The sheet in the hand moves freely; let go and it settles on a whole length.
    func pull(to pos: Double, settled: Bool) {
        hand = settled ? nil : pos
        setMinutes(Ruler.minutes(at: pos))
    }
    func pick(_ session: Session) {
        library.settings.pillar = session.pillar
        picked = session.id
        if !near.contains(where: { $0.id == session.id }) { library.settings.minutes = session.minutes }
    }

    func turn(to next: Page) {
        hand = nil
        hover = nil
        if case .rest(let pillar) = next {
            library.settings.pillar = pillar
            picked = nil
        }
        if page != next { page = next }
        getUp()
    }

    // MARK: Resting

    func isHere(_ session: Session) -> Bool { downloads.url(session.id) != nil || Stream.whole(session.audio) != nil }
    func canPlay(_ session: Session) -> Bool { net.online || isHere(session) }

    func begin(_ session: Session) {
        guard canPlay(session) else {
            if case .rest = page {} else { turn(to: .rest(session.pillar)) }
            pick(session)
            return say(toast: Yawn.say("offline.needs_download"))
        }
        if page != .you { pick(session) }
        player.play(session)
        lying = true
    }
    func beginTimer() {
        switch sit.status {
        case .paused: sit.resume()
        case .running: break
        default: sit.start()
        }
        lying = true
    }
    func open() { lying = true }

    /// What has ended stays on the screen until you get up, and is put away then.
    var done: Bool { player.session != nil ? player.completed : sit.status == .finished }
    func getUp() {
        lying = false
        guard done else { return }
        if player.session != nil { player.close() } else { sit.reset() }
    }
    func again() {
        if player.session != nil { player.play() } else { sit.start() }
    }

    /// What plays now, as the one button for it.
    var isPlaying: Bool { player.session != nil ? player.isPlaying : sit.status == .running }
    func toggle() {
        if player.session != nil { player.toggle() } else { sit.toggle() }
    }

    // MARK: Favorites, downloads, words

    func download(_ sessions: [Session]) {
        let missing = sessions.filter { if case .none = downloads.state($0.id) { true } else if case .failed = downloads.state($0.id) { true } else { false } }
        guard !missing.isEmpty else { return }
        if downloads.wouldWait { asking = missing } else { downloads.start(missing) }
    }

    /// Turning it on asks for permission first.
    func health(_ on: Bool) {
        library.settings.health = on
        guard on else { return }
        askingHealth = true
        Task {
            await Health.ask()
            askingHealth = false
            checkHealth()
        }
    }
    /// Without the permission, never given or taken back in the Health app, the switch goes off and says where to give it.
    func checkHealth() {
        guard library.settings.health == true, !askingHealth, !Health.isAllowed else { return }
        library.settings.health = false
        say(toast: Yawn.say("health.denied", Health.name))
    }

    func say(toast text: String) {
        toast = text
        AccessibilityNotification.Announcement(text).post()
        toasting?.cancel()
        toasting = Task {
            try? await Task.sleep(for: .seconds(8))
            if !Task.isCancelled { toast = nil }
        }
    }
    func hush() { toast = nil }

    // MARK: The lock screen and the headphones

    private func heard(_ event: Audio.Event) {
        switch event {
        case .interrupted:
            if player.isPlaying {
                interrupted = { [weak self] in self?.player.play() }
                player.pause()
            } else if sit.status == .running {
                interrupted = { [weak self] in self?.sit.resume() }
                sit.pause()
            }
        case .over(let resume):
            if resume { interrupted?() }
            interrupted = nil
        case .unplugged:
            player.pause()
            sit.pause()
        case .reset:
            let was = player.isPlaying
            player.pause()
            sit.rebuild()
            if was { player.play() }
        }
    }

    private func listen() {
        let center = MPRemoteCommandCenter.shared()
        func on(_ command: MPRemoteCommand, _ act: @escaping (Model, MPRemoteCommandEvent) -> Void) {
            command.addTarget { [weak self] event in
                nonisolated(unsafe) let event = event
                return MainActor.assumeIsolated {
                    guard let self, self.player.session != nil || self.sit.isActive else { return .noActionableNowPlayingItem }
                    act(self, event)
                    return .success
                }
            }
        }
        on(center.playCommand) { me, _ in if !me.isPlaying { me.toggle() } }
        on(center.pauseCommand) { me, _ in if me.isPlaying { me.toggle() } }
        on(center.togglePlayPauseCommand) { me, _ in me.toggle() }
        on(center.skipBackwardCommand) { me, _ in me.player.skip(-15) }
        on(center.skipForwardCommand) { me, _ in me.player.skip(15) }
        on(center.changePlaybackPositionCommand) { me, event in
            if let event = event as? MPChangePlaybackPositionCommandEvent { me.player.seek(event.positionTime) }
        }
        center.skipBackwardCommand.preferredIntervals = [15]
        center.skipForwardCommand.preferredIntervals = [15]
    }

    private func changed() {
        if done, !lying { lying = true } // it comes back to ask how it felt
        let center = MPNowPlayingInfoCenter.default(), commands = MPRemoteCommandCenter.shared()
        let recording = player.session != nil && !player.completed
        for command in [commands.skipBackwardCommand, commands.skipForwardCommand, commands.changePlaybackPositionCommand] { command.isEnabled = recording }
        var info: [String: Any] = [MPMediaItemPropertyAlbumTitle: "Yawn", MPNowPlayingInfoPropertyDefaultPlaybackRate: 1.0]
        if artwork == nil { artwork = Bed.artwork() }
        info[MPMediaItemPropertyArtwork] = artwork
        if recording, let session = player.session {
            info[MPMediaItemPropertyTitle] = session.title
            info[MPMediaItemPropertyArtist] = Words.voice(session)
            info[MPMediaItemPropertyPlaybackDuration] = session.duration
            info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = player.time
            info[MPNowPlayingInfoPropertyPlaybackRate] = player.isPlaying && !player.isLoading ? 1.0 : 0
        } else if player.session == nil, sit.isActive {
            info[MPMediaItemPropertyTitle] = Yawn.say("timer.label")
            if let duration = sit.duration { info[MPMediaItemPropertyPlaybackDuration] = duration } else { info[MPMediaItemPropertyArtist] = Yawn.say("timer.open") }
            info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = sit.passed
            info[MPNowPlayingInfoPropertyPlaybackRate] = sit.status == .running ? 1.0 : 0
        } else {
            center.nowPlayingInfo = nil
            center.playbackState = .stopped
            return
        }
        center.nowPlayingInfo = info
        center.playbackState = isPlaying ? .playing : .paused
    }
}
