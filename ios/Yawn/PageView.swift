import SwiftUI

/// The page: the kinds of rest above, and under them what belongs to the one that is open.
struct PageView: View {
    let hem: Hem
    @Binding var youHead: Double
    @Environment(Model.self) private var model
    @Environment(\.place) private var place

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                switch model.page {
                case .rest: RestView(hem: hem)
                case .timer: TimerPage(hem: hem)
                case .you: YouView(head: $youHead)
                case .credits: CreditsView()
                }
            }
            .frame(minHeight: place.H, alignment: .top)
            .overlay(alignment: .top) { TopBar() }
            .background { ScrollFinder(hem: hem) }
            .padding(.bottom, bottom)
        }
        .scrollIndicators(.hidden)
        .scrollBounceBehavior(.always)
        .id(model.page)
        .transition(.opacity)
        .animation(.easeInOut(duration: 0.25), value: model.page)
    }
    private var bottom: Double {
        switch model.page { case .rest, .timer: 0; default: 48 + place.bottom + (model.hasMini ? 72 : 0) }
    }
}

extension Model {
    /// The small player is there, and needs room.
    var hasMini: Bool { !lying && (player.session != nil ? !player.completed : sit.isActive) }
}

/// The kinds of rest, and at the other end what belongs to the app.
struct TopBar: View {
    @Environment(Model.self) private var model
    @Environment(\.place) private var place

    var body: some View {
        HStack(spacing: 0) {
            // Whole words, or one that opens a menu with all of them.
            ViewThatFits(in: .horizontal) {
                ForEach(place.phone ? [17, 16, 15, 14, 13] : [17], id: \.self) { size in row(size) }
                Menu {
                    ForEach(Array(Page.menu.enumerated()), id: \.offset) { _, page in
                        Button { model.turn(to: page) } label: { if page == model.page { Label(page.name, systemImage: "checkmark") } else { Text(page.name) } }
                    }
                } label: {
                    HStack(spacing: 10) {
                        Text(model.page.name).lineLimit(1).minimumScaleFactor(0.5)
                        Icon("down", 18, cap: 28)
                    }
                    .type(20, 640, line: 1.1, cap: 34)
                    .frame(minHeight: 44)
                    .leading()
                }
                .accessibilityIdentifier("menu")
            }
            if !place.phone, place.W > 760 {
                ViewThatFits(in: .horizontal) {
                    FeedbackButton().fixedSize()
                    Color.clear.frame(width: 0, height: 0)
                }
                .padding(.leading, 14)
                .fixedSize()
            }
            Button {
                model.library.settings.dark = !model.isDark
            } label: { Icon(model.isDark ? "sun" : "moon", cap: 34).frame(minWidth: 44, minHeight: 44) }
                .buttonStyle(Plain())
                .accessibilityLabel(say(model.isDark ? "theme.to_light" : "theme.to_dark"))
                .padding(.leading, 6)
        }
        .frame(minHeight: place.phone || place.low ? 64 : 76)
        .padding(.top, place.top - (place.phone ? 72 : place.low ? 68 : 88))
        .padding(.leading, max(place.pad - 6, place.start))
        .padding(.trailing, max(place.phone ? 10 : place.pad - 14, place.end))
        .accessibilityElement(children: .contain)
        .accessibilityLabel(say("nav.main"))
    }

    private func row(_ size: CGFloat) -> some View {
        HStack(spacing: 0) {
            ForEach(Array(Page.menu.enumerated()), id: \.offset) { i, page in
                if i > 0, place.phone || page == .you { Spacer(minLength: 0) }
                let on = page == model.page
                Button { model.turn(to: page) } label: {
                    Text(page.name)
                        .type(size, on ? 640 : 440, line: 1.1)
                        .padding(.bottom, 6)
                        .overlay(alignment: .bottom) { if on { Rectangle().frame(height: 2) } }
                        .padding(.top, 6)
                        .fixedSize()
                        .padding(.horizontal, place.phone ? 6 : 14)
                        .frame(minHeight: 44)
                }
                .buttonStyle(Plain())
                .accessibilityAddTraits(on ? .isSelected : [])
            }
        }
        .padding(.leading, place.phone ? 0 : -8)
    }
}

/// The part of the hem a hand can hold.
struct Grip: View {
    let hem: Hem
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.layoutDirection) private var direction
    @State private var from: Double?
    @State private var held = false

    var body: some View {
        let label = model.timing && model.isOpen ? say("timer.open") : Words.short(Double(model.shownMinutes))
        HStack(spacing: 12) {
            Capsule().frame(width: 44, height: 6).opacity(held ? 1 : 0.5).scaleEffect(x: held ? 1.25 : 1)
            Text(label).type(17, 640, line: 1.1, digits: true, cap: 26).lineLimit(1)
            if place.side { Text(say("rest.pull")).type(17, line: 1.1, cap: 26).lineLimit(1) }
        }
        .fixedSize()
        .frame(height: 24)
        .padding(.leading, place.side ? place.pad : place.low ? place.W * 0.36 - 22 : place.W * 0.5 - 22)
        .padding(.top, 40 + 5 + place.roll)
        .frame(width: place.grip, height: 112, alignment: .topLeading)
        .overlay { Pull(began: began, moved: moved, ended: ended) }
        .offset(y: hem.y - 40)
        .animation(.easeOut(duration: 0.2), value: held)
        .accessibilityElement(children: .ignore)
        .accessibilityIdentifier("grip")
        .accessibilityLabel(say("rest.how_long"))
        .accessibilityValue(model.timing && model.isOpen ? say("timer.open") : Words.spoken(model.shownMinutes))
        .accessibilityAdjustableAction { model.step($0 == .increment ? 1 : -1) }
    }

    private func began() {
        from = model.pos
        held = true
        Touch.ready()
    }
    private func moved(_ up: Double) {
        guard let from else { return }
        let steps = Double(model.steps), was = model.pos
        let next = min(max(from + up / ((place.lo - place.hi) / steps), 0), steps)
        model.pull(to: next, settled: false)
        if next != was, next == 0 || next == steps { Touch.end() } else if Int(next.rounded(.down)) != Int(was.rounded(.down)) { Touch.mark() }
    }
    private func ended() {
        held = false
        from = nil
        if let hand = model.hand { model.pull(to: hand, settled: true) }
    }
}

/// What a finger feels: a tick as the sheet passes a mark, a soft stop at either end.
enum Touch {
    private static let selection = UISelectionFeedbackGenerator(), stop = UIImpactFeedbackGenerator(style: .soft)
    static func ready() { selection.prepare() }
    static func mark() { selection.selectionChanged(); selection.prepare() }
    static func end() { stop.impactOccurred() }
}

/// A real pan, so that pulling the sheet and scrolling the page never argue.
private struct Pull: UIViewRepresentable {
    let began: () -> Void, moved: (Double) -> Void, ended: () -> Void

    final class Hand: NSObject, UIGestureRecognizerDelegate, UIPointerInteractionDelegate {
        var pull: Pull
        init(_ pull: Pull) { self.pull = pull }
        @objc func pan(_ pan: UIPanGestureRecognizer) {
            switch pan.state {
            case .began: pull.began()
            case .changed: pull.moved(-pan.translation(in: nil).y)
            case .ended, .cancelled, .failed: pull.ended()
            default: break
            }
        }
        func gestureRecognizer(_ gesture: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool { other is UIPanGestureRecognizer }
        func pointerInteraction(_ interaction: UIPointerInteraction, styleFor region: UIPointerRegion) -> UIPointerStyle? {
            UIPointerStyle(shape: .verticalBeam(length: 28), constrainedAxes: [])
        }
    }
    func makeCoordinator() -> Hand { Hand(self) }
    func makeUIView(context: Context) -> UIView {
        let view = UIView(), pan = UIPanGestureRecognizer(target: context.coordinator, action: #selector(Hand.pan))
        pan.maximumNumberOfTouches = 1
        pan.delegate = context.coordinator
        view.addGestureRecognizer(pan)
        view.addInteraction(UIPointerInteraction(delegate: context.coordinator))
        return view
    }
    func updateUIView(_ view: UIView, context: Context) { context.coordinator.pull = self }
}

/// The lengths beside the word. The lines the sheet covers lie on it.
struct RulerView: View {
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        let steps = model.steps, row = (place.lo - place.hi) / Double(steps), pos = model.pos
        let lines = Ruler.lines(steps, row: row, atLeast: 24)
        ZStack(alignment: .topLeading) {
            ForEach(lines, id: \.self) { i in
                let on = abs(Double(i) - pos) < 0.01, mark = Ruler.marks[i], tall = row * Double(lines.count > 1 ? lines[1] - lines[0] : 1)
                Button { model.pull(to: Double(i), settled: true); Touch.mark() } label: {
                    HStack(alignment: .firstTextBaseline, spacing: 14) {
                        Text("\(mark)").type(on ? min(max(20, row), 27) : 17, on ? 640 : 440, line: 1.08, digits: true, cap: 28).frame(minWidth: 34, alignment: .leading).fixedSize()
                        Text(Words.length(mark)).type(on ? min(max(20, row), 27) : 17, on ? 640 : 440, line: 1.08, cap: 28).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    .frame(maxWidth: .infinity, minHeight: tall, maxHeight: tall, alignment: .leading)
                }
                .buttonStyle(Plain(highlights: false))
                .onHover { model.hover = $0 ? Double(i) : nil }
                .accessibilityLabel(Words.spoken(mark))
                .accessibilityAddTraits(on ? .isSelected : [])
                .offset(y: place.height(Double(i), of: steps) - tall / 2 - row / 2 + (Double(i) < pos ? place.roll * 1.2 : 0))
                .animation(still ? nil : .spring(duration: 0.35, bounce: 0.25), value: Double(i) < pos)
            }
        }
        .padding(.leading, place.col)
        .padding(.trailing, max(place.pad, place.clockEnd))
        .frame(width: place.W, height: place.foot, alignment: .topLeading)
    }
}
