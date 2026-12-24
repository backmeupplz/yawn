#if DEBUG
import Foundation

/// Launch arguments that put the debug app in a state without taps, for tests, screenshots and checks by hand:
/// `-fresh 1` forgets everything, `-week 1` fills the history, `-page nsdr|meditation|hypnosis|timer|you|credits`, `-minutes 20`,
/// `-play <session id>` (`-at <seconds>`) or `-playlong nsdr` (`-part 0.5`), `-hour 19`, `-sit <seconds>` or `-sit open` starts the timer (`-sitleft <seconds>`), `-bell <minutes>`, `-ambience rain`,
/// `-loved id,id`, `-dark 0|1`, `-get id,id` downloads, `-lie 0` leaves the player closed. Read elsewhere: `-base <server>`, `-offline 1`, `-mobile 1`,
/// `-nomail 1`, `-awake 1` keeps the player's controls on the screen, `-fps 1` moves the sheet for ten seconds, then lets it breathe, and writes frames.log, `-belllog 1`, `-alive 1`.
enum Hooks {
    static func fresh() {
        let d = UserDefaults.standard
        guard d.bool(forKey: "fresh") else { return }
        try? FileManager.default.removeItem(at: URL.applicationSupportDirectory.appending(path: "Yawn"))
        try? FileManager.default.removeItem(at: URL.cachesDirectory.appending(path: "media"))
    }

    static func run(_ me: Model) {
        let d = UserDefaults.standard
        func list(_ key: String) -> [String] { d.string(forKey: key)?.split(separator: ",").map(String.init) ?? [] }
        if d.object(forKey: "dark") != nil { me.library.settings.dark = d.bool(forKey: "dark") }
        if d.object(forKey: "minutes") != nil { me.library.settings.minutes = d.integer(forKey: "minutes") }
        if d.object(forKey: "bell") != nil { me.library.settings.bellEvery = d.integer(forKey: "bell") }
        if let ambience = d.string(forKey: "ambience").flatMap(Ambience.init) { me.library.settings.ambience = ambience }
        for id in list("loved").reversed() where !me.library.isFavorite(id) { me.library.toggleFavorite(id) }
        if d.bool(forKey: "week"), me.library.history.isEmpty {
            let sessions = me.shelf.sessions
            for i in (0..<9).reversed() {
                guard !sessions.isEmpty else { break }
                let s = sessions[(i * 7) % sessions.count]
                me.library.log(Entry(trackId: s.id, title: s.title, pillar: s.pillar, durationSec: [600, 1200, 900, 300][i % 4], completedAt: .now.addingTimeInterval(-Double(i) * 0.62 * 86400), kind: .guided, feeling: [.great, .ok, .great, .bad, .great][i % 5]))
            }
        }
        switch d.string(forKey: "page") ?? "" {
        case "timer": me.turn(to: .timer)
        case "you": me.turn(to: .you)
        case "credits": me.turn(to: .credits)
        case let name: if let pillar = Pillar(rawValue: name) { me.turn(to: .rest(pillar)) }
        }
        if d.bool(forKey: "fps") {
            Task {
                for i in 0..<20 {
                    try? await Task.sleep(for: .seconds(0.5))
                    me.setMinutes([5, 30][i % 2])
                }
            }
        }
        if d.bool(forKey: "alive") { // shows that iOS stops an app that plays nothing
            Timer.scheduledTimer(withTimeInterval: 5, repeats: true) { _ in
                let url = URL.documentsDirectory.appending(path: "alive.log"), line = Date.now.formatted(Entry.iso) + "\n"
                try? (((try? Data(contentsOf: url)) ?? Data()) + Data(line.utf8)).write(to: url)
            }
        }
        Task {
            let get = list("get").compactMap { me.shelf[$0] }
            if !get.isEmpty { me.downloads.start(get) }
            let longest = d.string(forKey: "playlong").flatMap(Pillar.init).flatMap { pillar in me.shelf.section(pillar).last { $0.source == .yawn } }
            if let session = me.shelf[d.string(forKey: "play")] ?? longest {
                me.begin(session)
                if d.object(forKey: "part") != nil { me.player.seek(session.duration * d.double(forKey: "part")) }
                if d.object(forKey: "at") != nil { me.player.seek(d.double(forKey: "at")) }
            }
            if let sit = d.string(forKey: "sit") {
                me.library.settings.open = sit == "open"
                if let seconds = Double(sit) { me.library.settings.minutes = max(1, Int(seconds / 60)) }
                me.beginTimer()
                if d.object(forKey: "sitleft") != nil { me.sit.setLeft(d.double(forKey: "sitleft")) }
            }
            if d.object(forKey: "lie") != nil, !d.bool(forKey: "lie") { me.getUp() }
        }
    }
}
/// Frames of the bed per second, how long each kept the main thread, and what the whole app took of one core.
enum Frames {
    private static var from = 0.0, frames = 0, spent = 0.0, moved = 0, cpu = 0.0
    static func count(_ seconds: Double, _ moving: Bool) {
        guard UserDefaults.standard.bool(forKey: "fps") else { return }
        (frames, spent, moved) = (frames + 1, spent + seconds, moved + (moving ? 1 : 0))
        let now = ProcessInfo.processInfo.systemUptime
        guard now - from >= 1 else { return }
        var use = rusage()
        getrusage(RUSAGE_SELF, &use)
        let all = Double(use.ru_utime.tv_sec + use.ru_stime.tv_sec) + Double(use.ru_utime.tv_usec + use.ru_stime.tv_usec) / 1e6
        if from > 0 {
            let line = String(format: "%.0f frames/s, %d%% moving, %.2f ms each, app %.1f%% of a core\n", Double(frames) / (now - from), moved * 100 / frames, spent / Double(frames) * 1000, (all - cpu) / (now - from) * 100)
            let url = URL.documentsDirectory.appending(path: "frames.log")
            try? (((try? Data(contentsOf: url)) ?? Data()) + Data(line.utf8)).write(to: url)
        }
        (from, frames, spent, moved, cpu) = (now, 0, 0, 0, all)
    }
}
#endif
