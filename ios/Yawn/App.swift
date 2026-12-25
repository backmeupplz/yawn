import SwiftUI

@main struct YawnApp: App {
    @UIApplicationDelegateAdaptor private var delegate: Delegate
    @State private var model = Model.shared
    var body: some Scene {
        WindowGroup { RootView().environment(model) }.commands { Keys(model: model) }
    }
}

extension Model {
    /// The one the system's callbacks and the screen share.
    static let shared: Model = {
        #if DEBUG
        Hooks.fresh()
        #endif
        return Model()
    }()
}

final class Delegate: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, handleEventsForBackgroundURLSession identifier: String, completionHandler: @escaping () -> Void) {
        Model.shared.downloads.whenDone = completionHandler
    }
}

/// The bed behind everything, the page on it, and the player when you lie down.
struct RootView: View {
    @Environment(Model.self) private var model
    @Environment(\.scenePhase) private var phase
    @Environment(\.layoutDirection) private var direction
    @Environment(\.accessibilityReduceMotion) private var still
    @ScaledMetric(relativeTo: .body) private var hundred = 100.0
    @State private var hem = Hem()
    @State private var corners = UIEdgeInsets.zero
    @State private var hour = Self.now
    /// How far down the words at the top of You reach, so that the hills stay clear of them.
    @State private var youHead = 0.0
    /// Where the words of the player begin.
    @State private var deckTop = 0.0

    var body: some View {
        GeometryReader { geo in
            let safe = geo.safeAreaInsets
            let size = CGSize(width: geo.size.width + safe.leading + safe.trailing, height: geo.size.height + safe.top + safe.bottom)
            let mirrored = direction == .rightToLeft
            let at = EdgeInsets(top: 0, leading: mirrored ? corners.right : corners.left, bottom: 0, trailing: mirrored ? corners.left : corners.right)
            let place = Layout(size, safe: safe, corners: at, scale: hundred / 100, mirrored: mirrored)
            let lie = lie(place)
            let page = !model.lying
            ZStack(alignment: .topLeading) {
                BedView(lie: lie, size: size, hem: hem, isSeen: phase != .background, corners: $corners)
                    .accessibilityHidden(true)
                PageView(hem: hem, youHead: $youHead)
                    .shown(page)
                Veil(hem: hem, height: safe.top, clock: max(place.clockStart, place.clockEnd), leads: place.clockStart > 0).shown(page)
                if page, model.player.session != nil ? !model.player.completed : model.sit.isActive {
                    Mini().transition(.opacity)
                }
                if model.lying { PlayerView(edge: lie.edge, deckTop: $deckTop).transition(.opacity) }
                Toast()
            }
            .frame(width: size.width, height: size.height)
            .environment(\.place, place)
            .environment(\.tones, lie.light.tones)
            .foregroundStyle(lie.light.tones.ink)
            .tint(lie.light.tones.ink)
            .animation(.easeInOut(duration: still ? 0 : 0.7), value: lie.light)
            .animation(.easeInOut(duration: still ? 0 : 0.4), value: model.lying)
            .preferredColorScheme(lie.light == .night ? .dark : .light)
            .ignoresSafeArea()
        }
        .confirmationDialog(say("downloads.use_mobile"), isPresented: Binding { model.asking != nil } set: { if !$0 { model.asking = nil } }, titleVisibility: .visible, presenting: model.asking) { sessions in
            Button(say("downloads.use_mobile_yes")) { model.downloads.start(sessions, mobile: true) }
            Button(say("downloads.wait_wifi")) { model.downloads.start(sessions) }
            Button(say("common.cancel"), role: .cancel) {}
        } message: { sessions in Text(Words.size(sessions.reduce(0) { $0 + $1.audio.bytes })) }
        .onChange(of: phase) {
            model.sit.isSeen = phase != .background
            hour = Self.now
            if phase == .active {
                model.checkHealth()
                Task { await model.refresh() }
            }
        }
        .task {
            await model.moveIn()
            await model.refresh()
            await Task.detached(priority: .background) { Stream.tidy() }.value
        }
        .task(id: phase) { // the light follows the clock
            while phase == .active, !Task.isCancelled {
                try? await Task.sleep(for: .seconds(60))
                hour = Self.now
            }
        }
    }

    private static var now: Int {
        #if DEBUG
        if UserDefaults.standard.object(forKey: "hour") != nil { return UserDefaults.standard.integer(forKey: "hour") }
        #endif
        return Calendar.current.component(.hour, from: .now)
    }

    private func lie(_ g: Layout) -> Lie {
        let session = model.player.session, up = model.lying && model.done && session?.sleep != true
        var next = Lie(light: model.lying && !up ? .night : .at(hour, dark: model.isDark), shape: g.shape, word: g.word, edge: g.phone ? 118 : 150, scrolls: !model.lying)
        if up {
            next.edge = min(g.foot + g.roll, max(deckTop - 16, g.top))
        } else if model.lying, let session {
            // Awake at the end: the sheet slowly comes down. Asleep at the end: it stays, and the lamp goes out.
            let p = min(model.player.time / session.duration, 1)
            next.edge = session.sleep ? g.H * -0.2 : g.H * -0.12 + (g.lo + g.H * 0.12) * p
            next.dim = session.sleep ? 0.95 - 0.8 * min(p * 1.6, 1) : 0.9
            next.calm = 0.1
            if p < 0.01 { next.pace = 0.55 }
        } else if model.lying {
            next.edge = model.sit.duration == nil ? g.hi : g.height(Ruler.mark(of: model.sit.left / 60), of: Ruler.top)
            next.dim = 0.85
            next.calm = 0.1
        } else {
            switch model.page {
            case .rest, .timer: next.edge = g.height(model.hover ?? model.pos, of: model.steps)
            case .you:
                next.shape = .plain
                let side = g.phone ? 8 : g.pad, column = (g.W - 2 * side) / 7
                let minutes = Days.week(model.library.history).map(\.minutes), most = max(minutes.max() ?? 0, 15)
                let height = min(g.H * 0.24, column * 2.2, g.week - 200)
                next.edge = YouView.week(g, head: youHead)
                next.days = minutes.map { $0 > 0 ? 18 + $0 / most * height : 0 }
                if direction == .rightToLeft { next.days.reverse() }
                next.week = [side + column / 2, column]
                next.word = CGRect(x: 0, y: 0, width: max(g.W * 0.65, g.H * 0.9), height: 0)
            case .credits:
                next.shape = .plain
                next.word = CGRect(x: 0, y: 0, width: max(g.W * 0.65, g.H * 0.9), height: 0)
            }
        }
        // Very large text reaches up to the letters: they step back into the dark.
        if model.lying, !up, !g.low, deckTop < min(next.edge, g.foot), deckTop > 0 { next.dim = min(next.dim, 0.3) }
        return next
    }
}

/// Scrolled down, the text fades out under the clock and the battery.
private struct Veil: View {
    let hem: Hem
    let height: Double
    let clock: Double, leads: Bool
    @Environment(\.tones) private var tones
    var body: some View {
        LinearGradient(stops: [.init(color: tones.cloth, location: 0), .init(color: tones.cloth, location: height / (height + 14)), .init(color: tones.cloth.opacity(0), location: 1)], startPoint: .top, endPoint: .bottom)
            .frame(height: height + 14)
            .opacity(height > 0 ? 1 : 0)
            .overlay(alignment: leads ? .topLeading : .topTrailing) {
                if clock > 0 { tones.cloth.frame(width: clock + 20, height: Layout.clock + 30).blur(radius: 10).offset(x: leads ? -10 : 10, y: -14) }
            }
            .opacity(hem.covered ? 1 : 0)
            .animation(.easeOut(duration: 0.2), value: hem.covered)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// What a keyboard can do, besides the keys of the player's own buttons; iPad shows the list while Command is held, and in its menu bar.
private struct Keys: Commands {
    let model: Model
    var body: some Commands {
        CommandMenu(say("player.label")) {
            Button(say(model.isPlaying ? "player.pause" : "player.play")) {
                if model.lying ? !model.done : model.player.session != nil || model.sit.isActive { model.toggle() } else if model.lying { model.getUp() } else if model.timing { model.beginTimer() } else if case .rest = model.page, let session = model.chosen { model.begin(session) }
            }
            .keyboardShortcut(.space, modifiers: [])
        }
        CommandMenu(say("nav.main")) {
            ForEach(Array(Page.menu.enumerated()), id: \.offset) { i, page in
                Button(page.name) { model.turn(to: page) }.keyboardShortcut(KeyEquivalent(Character("\(i + 1)")), modifiers: .command).disabled(model.lying)
            }
            Divider()
            Button(say("rest.pull")) { model.step(1) }.keyboardShortcut("+", modifiers: .command)
            Button(say("rest.push")) { model.step(-1) }.keyboardShortcut("-", modifiers: .command)
        }
    }
}

extension Page {
    static let menu: [Page] = Pillar.allCases.map { .rest($0) } + [.timer, .you]
    var name: String {
        switch self {
        case .rest(let pillar): say("nav.\(pillar.rawValue)")
        case .timer: say("nav.timer")
        case .you: say("nav.you")
        case .credits: say("you.credits")
        }
    }
}

extension Model {
    /// The switch in the header, or what the system says until it is used.
    var isDark: Bool { library.settings.dark ?? (UIScreen.main.traitCollection.userInterfaceStyle == .dark) }
    /// One mark up or down the ruler.
    func step(_ by: Int) {
        guard !lying, timing || { if case .rest = page { true } else { false } }() else { return }
        let next = by > 0 ? Ruler.marks.prefix(steps + 1).firstIndex { Double($0) > Double(shownMinutes) } ?? steps : Ruler.marks.prefix(steps + 1).lastIndex { Double($0) < Double(shownMinutes) } ?? 0
        setMinutes(Ruler.marks[next])
    }
    var shownMinutes: Int { timing ? timerMinutes : minutes }
}
