import SwiftUI

/// Lying down: a recording or the timer, with everything else out of the way. The sheet behind it says how far it is.
struct PlayerView: View {
    /// Where the hem of the sheet is.
    let edge: Double
    @Binding var deckTop: Double
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.layoutDirection) private var direction
    @Environment(\.dynamicTypeSize) private var text
    @State private var idle = false
    @State private var woken = 0
    @State private var drop = 0.0
    @State private var deckHeight = Double.infinity
    @State private var listed = false

    var body: some View {
        let player = model.player, session = player.session, done = model.done
        ZStack(alignment: .topLeading) {
            // A finger wakes the controls with its tap, so the first one on the empty sheet presses nothing.
            Color.clear.contentShape(.rect).onTapGesture { woken += 1 }.accessibilityHidden(true)
            VStack(spacing: 0) {
                bar(session, done)
                // Everything at once, with the largest letters that leave room for it; only then it scrolls.
                ViewThatFits(in: .vertical) {
                    ForEach([text] + DynamicTypeSize.allCases.reversed().filter { $0 < text && $0 >= .xxxLarge }, id: \.self) { size in
                        VStack(spacing: 0) { Spacer(minLength: 0); deck(session, done) }.dynamicTypeSize(size)
                    }
                    ScrollView { deck(session, done).padding(.vertical, 8) }.scrollBounceBehavior(.basedOnSize).dynamicTypeSize(...DynamicTypeSize.xxxLarge)
                }
                .padding(.leading, place.low ? place.col : place.pad)
                .padding(.trailing, place.pad)
            }
            .overlay(alignment: .topLeading) {
                if let session, !done, !place.low, !session.chapters.isEmpty {
                    // The chapters lie on the sheet where that is free; otherwise a button at the top has them.
                    ViewThatFits(in: .vertical) {
                        ChapterList(session: session).onAppear { listed = true }.onDisappear { listed = false }
                        Color.clear
                    }
                    .padding(.leading, place.side ? place.col : max(place.pad, place.clockStart))
                    .padding(.trailing, max(place.pad, place.clockEnd))
                    .frame(height: max(0, place.H - bottom - deckHeight - 12 - chaptersTop), alignment: .top)
                    .padding(.top, chaptersTop)
                }
            }
            .padding(.bottom, bottom)
            .frame(width: place.W, height: place.H)
            .opacity(idle ? 0 : 1 - min(drop / 400, 0.6))
            .allowsHitTesting(!idle)
            .offset(y: drop * 0.6)
            .animation(.easeInOut(duration: still ? 0 : 0.7), value: idle)
        }
        .simultaneousGesture(DragGesture(minimumDistance: 24).onChanged { drag in
            guard !idle, abs(drag.translation.height) > abs(drag.translation.width) else { return }
            drop = max(0, drag.translation.height)
        }.onEnded { drag in
            let far = drop > 0 && (drag.translation.height > 140 || drag.predictedEndTranslation.height > 320)
            if far { model.getUp() }
            withAnimation(.spring(duration: 0.4)) { drop = 0 }
        })
        .simultaneousGesture(TapGesture().onEnded { woken += 1 })
        .onContinuousHover { if case .active = $0 { woken += 1 } }
        .task(id: Nap(resting: done ? session?.sleep == true : model.isPlaying && !player.isLoading, woken: woken)) {
            idle = false
            #if DEBUG
            if UserDefaults.standard.bool(forKey: "awake") { return }
            #endif
            guard done ? session?.sleep == true : model.isPlaying && !player.isLoading, !UIAccessibility.isVoiceOverRunning, !UIAccessibility.isSwitchControlRunning else { return }
            try? await Task.sleep(for: .seconds(4.5))
            if !Task.isCancelled { idle = true }
        }
        .persistentSystemOverlays(idle ? .hidden : .automatic)
        .statusBarHidden(idle)
        .accessibilityElement(children: .contain)
        .accessibilityIdentifier("player")
        .accessibilityAddTraits(.isModal)
        .accessibilityAction(.escape) { model.getUp() }
        .accessibilityAction(.magicTap) { if !done { model.toggle() } }
        .onChange(of: keepsAwake, initial: true) { UIApplication.shared.isIdleTimerDisabled = keepsAwake }
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
    }

    private var bottom: Double { place.bottom + (place.low ? 16 : place.phone ? 20 : 34) }
    /// The chapters hang from the hem and never lie on the letters.
    private var chaptersTop: Double { max(place.hi, (edge + place.roll).rounded() + 8) }

    private struct Nap: Equatable { var resting: Bool, woken: Int }
    /// The screen stays on for a timer you can watch; one without an end, or a long one, leaves it to the system.
    private var keepsAwake: Bool { model.player.session == nil && model.sit.status == .running && (model.sit.duration ?? .infinity) <= 3600 }

    private func bar(_ session: Session?, _ done: Bool) -> some View {
        HStack(spacing: 4) {
            if let session {
                FavoriteButton(session: session).frame(minWidth: 56, minHeight: 56)
                if !done, !listed, !session.chapters.isEmpty {
                    Menu {
                        ForEach(session.chapters, id: \.t) { chapter in Button("\(Words.clock(chapter.t))  \(chapter.label)") { model.player.seek(chapter.t) } }
                    } label: { Icon("chapters").frame(minWidth: 56, minHeight: 56) }
                        .buttonStyle(Plain())
                        .accessibilityLabel(say("session.chapters"))
                }
            }
            Spacer(minLength: 0)
            Button { model.getUp() } label: { Icon("down", 28).frame(minWidth: 56, minHeight: 56) }
                .buttonStyle(Plain())
                .keyboardShortcut(.cancelAction)
                .accessibilityLabel(say("player.close"))
                .accessibilityIdentifier("close")
        }
        .padding(.top, place.top - (place.phone ? 62 : place.low ? 58 : 78))
        .padding(.leading, max(place.pad - 16, place.start))
        .padding(.trailing, max(place.pad - 16, place.end))
    }

    @ViewBuilder private func deck(_ session: Session?, _ done: Bool) -> some View {
        let narrow = place.phone || place.low || place.W < 700
        VStack(alignment: .leading, spacing: place.low ? 14 : narrow ? 22 : 26) {
            if narrow {
                words(session, done)
                Group { if done { after(spread: true) } else { keys(session) } }.frame(maxWidth: .infinity)
            } else {
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .bottom, spacing: 40) {
                        words(session, done)
                        Group { if done { after(spread: false) } else { keys(session) } }.fixedSize()
                    }
                    VStack(alignment: .leading, spacing: 26) {
                        words(session, done)
                        if done { after(spread: false) } else { keys(session) }
                    }
                }
            }
            if let session, !done { Times(session: session) }
        }
        .onGeometryChange(for: Double.self) { $0.size.height } action: { deckHeight = $0 }
        .onChange(of: place.H - bottom - deckHeight, initial: true) { deckTop = max($1, place.top) }
    }

    private func words(_ session: Session?, _ done: Bool) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Title().heading(place.low ? 34 : place.phone ? 36 : min(max(36, place.W * 0.032), 50)).accessibilityIdentifier("title")
            Text(line(session, done)).type(19).fixedSize(horizontal: false, vertical: true).accessibilityIdentifier("line")
            if done, let latest = model.library.history.first { Feelings(entry: latest) }
        }
        .leading()
    }
    private func line(_ session: Session?, _ done: Bool) -> String {
        if done { return session?.sleep == true ? say("done.good_night") : model.library.history.first?.feeling != nil ? say("done.noted") : say("feel.ask") }
        guard let session else { return say(model.sit.status == .running ? "timer.running" : "timer.paused") }
        if let error = model.player.error { return error }
        if model.player.isLoading { return say("player.loading") }
        if session.sleep, model.player.time < 20 { return say("player.sleep_note") }
        return ChapterList.now(session, model.player.time)?.label ?? say("player.with", session.voice)
    }

    private func after(spread: Bool) -> some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 26) { getUp; if spread { Spacer(minLength: 0) }; again }
            VStack(spacing: 8) { getUp; again }.frame(maxWidth: .infinity)
        }
    }
    private var getUp: some View { Button(say("done.done")) { model.getUp() }.buttonStyle(Start(height: place.low ? 52 : 64)).fixedSize().accessibilityIdentifier("done") }
    private var again: some View { Button(say("done.again")) { model.again() }.buttonStyle(Quiet()).fixedSize().accessibilityIdentifier("again") }

    private func keys(_ session: Session?) -> some View {
        // On a small screen at the largest size the keys come closer together, then their words get smaller, but they stay in one line.
        ViewThatFits(in: .horizontal) {
            ForEach([place.phone ? 28.0 : 18, 8, 0], id: \.self) { gap in keys(session, gap) }
            ForEach([27.0, 21, 17], id: \.self) { cap in keys(session, 6, cap) }
        }
        .environment(\.layoutDirection, session == nil ? direction : .leftToRight)
    }
    private func keys(_ session: Session?, _ gap: Double, _ cap: Double = 34) -> some View {
        HStack(spacing: gap) {
            if session != nil { Skip(by: -15) } else {
                Button(say("timer.end")) { model.sit.end(); if !model.done { model.getUp() } }.buttonStyle(Quiet(cap: cap)).frame(minWidth: 72).fixedSize().accessibilityIdentifier("end")
            }
            PlayKey()
            if session != nil { Skip(by: 15) } else if model.sit.duration != nil {
                Button(say("timer.add_five")) { model.sit.addFive() }.buttonStyle(Quiet(cap: cap)).frame(minWidth: 72).fixedSize().accessibilityLabel(say("timer.add_five_label")).accessibilityIdentifier("five")
            } else { Color.clear.frame(width: 72, height: 1) }
        }
    }

    /// Apart, as it changes with every second of a timer.
    private struct Title: View {
        @Environment(Model.self) private var model
        var body: some View {
            let sit = model.sit
            if model.done { Text(say("done.title", Words.spoken(minutesOf(model.player.session?.duration ?? sit.duration ?? 0)))) } else if let session = model.player.session { Text(session.short) } else {
                Text(Words.clock(sit.duration == nil ? sit.passed : sit.left.rounded(.up))).monospacedDigit()
            }
        }
    }
}

private struct PlayKey: View {
    @Environment(Model.self) private var model
    @Environment(\.tones) private var tones
    var body: some View {
        Button { model.toggle() } label: {
            Icon(model.isPlaying ? "pause" : "play", 40, cap: 48)
                .foregroundStyle(tones.onGo)
                .frame(width: 84, height: 84)
                .background(tones.go, in: .circle)
                .contentShape(.circle)
                .contentShape(.hoverEffect, .circle)
                .hoverEffect(.lift)
        }
        .buttonStyle(Press())
        .sensoryFeedback(.impact(weight: .light), trigger: model.isPlaying)
        .accessibilityLabel(say(model.isPlaying ? "player.pause" : "player.play"))
        .accessibilityIdentifier("play")
    }
    private struct Press: ButtonStyle {
        func makeBody(configuration: Configuration) -> some View { configuration.label.scaleEffect(configuration.isPressed ? 0.94 : 1).animation(.easeOut(duration: 0.15), value: configuration.isPressed) }
    }
}

private struct Skip: View {
    let by: Int
    @Environment(Model.self) private var model
    var body: some View {
        Button { model.player.skip(Double(by)) } label: {
            Icon(by < 0 ? "back" : "ahead", 40, cap: 48)
                .overlay { Text("15").font(Face.font(15.5, 700)).fixedSize().offset(y: 2.6) }
                .frame(width: 56, height: 56)
        }
        .buttonStyle(Plain())
        .keyboardShortcut(by < 0 ? .leftArrow : .rightArrow, modifiers: [])
        .accessibilityLabel(say(by < 0 ? "player.back" : "player.ahead", 15))
        .accessibilityIdentifier(by < 0 ? "back" : "ahead")
    }
}

struct ChapterList: View {
    let session: Session
    @Environment(Model.self) private var model
    static func now(_ session: Session, _ time: Double) -> Session.Chapter? { session.chapters.last { $0.t <= time + 0.5 } }
    var body: some View {
        let now = Self.now(session, model.player.time)
        VStack(alignment: .leading, spacing: 0) {
            ForEach(session.chapters, id: \.t) { chapter in
                let on = chapter == now
                Button { model.player.seek(chapter.t); Touch.mark() } label: {
                    HStack(alignment: .firstTextBaseline, spacing: 13) {
                        Text(Words.clock(chapter.t)).type(17, on ? 640 : 440, line: 1.2, digits: true).fixedSize().frame(minWidth: 48, alignment: .leading)
                        Text(chapter.label).type(17, on ? 640 : 440, line: 1.2).fixedSize(horizontal: false, vertical: true)
                    }
                    .frame(minHeight: 44)
                }
                .buttonStyle(Plain())
                .opacity(on ? 1 : 0.72)
                .accessibilityAddTraits(on ? .isSelected : [])
                .accessibilityIdentifier("chapter")
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(say("session.chapters"))
    }
}

/// Where it is and how much is left. Time runs from left to right in every language.
private struct Times: View {
    let session: Session
    @Environment(Model.self) private var model
    @State private var held: Double?
    var body: some View {
        let time = held ?? model.player.time, total = session.duration.rounded()
        VStack(spacing: 2) {
            SeekSlider(time: model.player.time, total: total, held: $held) { model.player.seek($0) }
                .frame(height: 32)
                .accessibilityElement()
                .accessibilityLabel(say("player.seek"))
                .accessibilityValue(say("player.position", Words.clock(time), Words.clock(total)))
                .accessibilityAdjustableAction { model.player.skip($0 == .increment ? 15 : -15) }
                .accessibilityIdentifier("seek")
            ViewThatFits(in: .horizontal) {
                HStack { passed(time); Spacer(minLength: 8); left(total - time.rounded(.down)) }
                VStack { passed(time); left(total - time.rounded(.down)) }
            }
        }
        .environment(\.layoutDirection, .leftToRight)
    }
    private func passed(_ time: Double) -> some View { Text(Words.clock(time)).type(17, line: 1.2, digits: true).fixedSize().accessibilityIdentifier("passed") }
    private func left(_ left: Double) -> some View { Text(say("player.left", Words.clock(left))).type(17, line: 1.2, digits: true).lineLimit(1).minimumScaleFactor(0.5).fixedSize(horizontal: false, vertical: true) }
}

/// The system's slider in the bed's own drawing.
private struct SeekSlider: UIViewRepresentable {
    let time: Double, total: Double
    @Binding var held: Double?
    let seek: (Double) -> Void
    @Environment(\.tones) private var tones

    final class Slider: UISlider {
        override func trackRect(forBounds bounds: CGRect) -> CGRect { CGRect(x: 0, y: bounds.midY - 3, width: bounds.width, height: 6) }
        override func thumbRect(forBounds bounds: CGRect, trackRect: CGRect, value: Float) -> CGRect {
            let part = CGFloat((value - minimumValue) / max(maximumValue - minimumValue, 1))
            return CGRect(x: trackRect.minX + part * (trackRect.width - 20), y: bounds.midY - 10, width: 20, height: 20)
        }
        override func point(inside point: CGPoint, with event: UIEvent?) -> Bool { bounds.insetBy(dx: -10, dy: -10).contains(point) }
    }
    final class Hand {
        var slider: SeekSlider
        init(_ slider: SeekSlider) { self.slider = slider }
        @objc func moved(_ view: UISlider) { slider.held = Double(view.value) }
        @objc func let_go(_ view: UISlider) {
            slider.seek(Double(view.value))
            slider.held = nil
        }
    }
    func makeCoordinator() -> Hand { Hand(self) }
    func makeUIView(context: Context) -> Slider {
        let view = Slider()
        view.semanticContentAttribute = .forceLeftToRight
        view.isAccessibilityElement = false
        view.addTarget(context.coordinator, action: #selector(Hand.moved), for: .valueChanged)
        view.addTarget(context.coordinator, action: #selector(Hand.let_go), for: [.touchUpInside, .touchUpOutside, .touchCancel])
        return view
    }
    func updateUIView(_ view: Slider, context: Context) {
        context.coordinator.slider = self
        let ink = UIColor(tones.ink)
        if view.minimumTrackTintColor != ink {
            view.minimumTrackTintColor = ink
            view.maximumTrackTintColor = ink.withAlphaComponent(0.26)
            let dot = UIGraphicsImageRenderer(size: CGSize(width: 20, height: 20)).image { ink.setFill(); $0.cgContext.fillEllipse(in: CGRect(x: 0, y: 0, width: 20, height: 20)) }
            for state in [UIControl.State.normal, .highlighted] { view.setThumbImage(dot, for: state) }
        }
        view.maximumValue = Float(total)
        if !view.isTracking { view.value = Float(time) }
    }
}

/// Asks how a session felt. Pressing the same answer again takes it back.
private struct Feelings: View {
    let entry: Entry
    @Environment(Model.self) private var model
    var body: some View {
        Flow(gap: 10, line: 10) {
            ForEach(Feeling.allCases, id: \.self) { feeling in
                Button(Words.feeling(feeling)) { model.library.rate(entry.id, entry.feeling == feeling ? nil : feeling) }
                    .buttonStyle(Pill(isOn: entry.feeling == feeling))
                    .accessibilityAddTraits(entry.feeling == feeling ? .isSelected : [])
                    .accessibilityIdentifier("feel.\(feeling.rawValue)")
            }
        }
        .sensoryFeedback(.selection, trigger: entry.feeling)
        .padding(.top, 4)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(say("feel.ask"))
    }
}

/// What is playing, or the timer, while you are elsewhere in the app.
struct Mini: View {
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.tones) private var tones

    var body: some View {
        let session = model.player.session, sit = model.sit
        HStack(spacing: 0) {
            Button { model.toggle() } label: { Icon(model.isPlaying ? "pause" : "play", cap: 32).frame(minWidth: 44, minHeight: 44) }
                .accessibilityLabel(say(model.isPlaying ? "player.pause" : "player.play"))
                .accessibilityIdentifier("mini-play")
            Button { model.open() } label: {
                HStack(spacing: 14) {
                    Text(session?.short ?? say("nav.timer")).type(17, 640, line: 1.1, cap: 28).lineLimit(1).truncationMode(.tail)
                    Text(Words.clock(session.map { $0.duration.rounded() - model.player.time.rounded(.down) } ?? (sit.duration == nil ? sit.passed : sit.left.rounded(.up))))
                        .type(17, line: 1.1, digits: true, cap: 28).fixedSize()
                }
                .padding(.horizontal, 8)
                .frame(minHeight: 44)
            }
            .accessibilityLabel(say("player.open", session?.title ?? say("timer.label")))
            .accessibilityIdentifier("mini")
            Button { if session != nil { model.player.close() } else { sit.end() } } label: { Icon("close", cap: 32).frame(minWidth: 44, minHeight: 44) }
                .accessibilityLabel(say(session != nil ? "player.close" : "timer.end"))
                .accessibilityIdentifier("mini-close")
        }
        .buttonStyle(Plain(highlights: false))
        .padding(.horizontal, 6)
        .frame(minHeight: 52)
        .foregroundStyle(tones.cloth)
        .background(tones.ink, in: .capsule)
        .frame(maxWidth: place.low ? place.col - place.pad - 20 : min(420, place.W - 2 * place.pad))
        .padding(.leading, place.low ? place.pad : 0)
        .frame(width: place.W, height: place.H - 14 - place.bottom, alignment: place.low ? .bottomLeading : .bottom)
        .accessibilityElement(children: .contain)
        .accessibilityLabel(say(session != nil ? "player.label" : "timer.label"))
    }
}
