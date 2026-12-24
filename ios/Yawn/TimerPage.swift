import SwiftUI

/// The timer: the same sheet and ruler, further up, with its sounds and bells.
struct TimerPage: View {
    let hem: Hem
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.tones) private var tones
    @State private var typing = false

    var body: some View {
        let sit = model.sit, active = sit.isActive, open = model.isOpen
        Bedside(hem: hem) {
            Options()
        } what: {
            VStack(alignment: .leading, spacing: 10) {
                Group {
                    if active { Text(open ? Words.clock(sit.passed) : say("player.left", Words.clock(sit.left.rounded(.up)))).monospacedDigit() } else { Text(open ? say("timer.open") : Words.spoken(model.library.settings.minutes)) }
                }
                .heading(38)
                .accessibilityIdentifier("length")
                Text(say(open ? "timer.about_open" : model.library.settings.closingBell ? "timer.about_both" : "timer.about_start"))
                    .type(18).fixedSize(horizontal: false, vertical: true)
            }
        } go: {
            // While it runs the small player is the way back in.
            if !active || place.side || place.low {
                Go(wide: place.phone) {
                    Button { model.beginTimer() } label: {
                        Label { Text(say(sit.status == .running ? "rest.open" : active ? "rest.resume" : "rest.start")) } icon: { Icon("play", 26) }
                    }
                    .accessibilityIdentifier("start")
                } quiet: {
                    if !active {
                        Button(say("timer.custom")) { typing = true }.accessibilityIdentifier("custom")
                        if open {
                            Button(Words.spoken(model.library.settings.minutes)) { model.library.settings.open = false }.accessibilityIdentifier("open")
                        } else {
                            Button(say("timer.open")) { model.library.settings.open = true; Touch.mark() }.accessibilityIdentifier("open")
                        }
                    }
                }
            }
        }
        .sheet(isPresented: $typing) {
            LengthSheet(minutes: model.library.settings.minutes) { model.setMinutes($0) }
                .environment(\.tones, tones)
                .preferredColorScheme(model.isDark ? .dark : .light)
        }
    }

    private struct Options: View {
        @Environment(Model.self) private var model
        @Environment(\.place) private var place
        var body: some View {
            @Bindable var library = model.library
            let settings = library.settings
            if place.side {
                VStack(alignment: .leading, spacing: 4) {
                    Text(say("timer.options")).type(17, 620, line: 1.4).padding(.bottom, 4).accessibilityAddTraits(.isHeader)
                    all(library: $library.settings, settings)
                }
            } else {
                Flow(gap: 30, line: 0) { all(library: $library.settings, settings) }
            }
        }

        @ViewBuilder private func all(library: Binding<Settings>, _ settings: Settings) -> some View {
            Choice(name: say("timer.sound"), value: say("timer.sound.\(settings.ambience.rawValue)")) {
                Picker(say("timer.sound"), selection: library.ambience) { ForEach(Ambience.allCases, id: \.self) { Text(say("timer.sound.\($0.rawValue)")).tag($0) } }
            }
            .onChange(of: settings.ambience) { model.sit.soundChanged() }
            Choice(name: say("timer.bell_every"), value: settings.bellEvery > 0 ? Words.spoken(settings.bellEvery) : say("timer.never")) {
                Picker(say("timer.bell_every"), selection: library.bellEvery) { ForEach([0, 5, 10, 15, 20, 30, 45, 60], id: \.self) { Text($0 > 0 ? Words.spoken($0) : say("timer.never")).tag($0) } }
            }
            .onChange(of: settings.bellEvery) { model.sit.bellsChanged() }
            Choice(name: say("timer.closing_bell"), value: say(settings.closingBell ? "timer.on" : "timer.off")) {
                Picker(say("timer.closing_bell"), selection: library.closingBell) { ForEach([true, false], id: \.self) { Text(say($0 ? "timer.on" : "timer.off")).tag($0) } }
            }
        }
    }
}

/// A name and what is chosen for it, which opens the system's menu.
struct Choice<Options: View>: View {
    let name: String, value: String
    var strong = true
    @ViewBuilder let options: Options
    @Environment(\.place) private var place
    @ScaledMetric(relativeTo: .body) private var column = 160.0
    var body: some View {
        Menu { options.pickerStyle(.inline).labelsHidden() } label: {
            HStack(alignment: .firstTextBaseline, spacing: 9) {
                if !name.isEmpty { Text(name).type(17, line: 1.2).multilineTextAlignment(.leading).frame(minWidth: place.side ? column : nil, alignment: .leading) }
                Text(value).type(17, strong ? 640 : 440, line: 1.2).modifier(Quiet.Underlined()).fixedSize(horizontal: false, vertical: true)
            }
            .frame(minHeight: 44)
        }
        .buttonStyle(Plain())
        .accessibilityLabel(name)
        .accessibilityValue(value)
    }
}

/// Any length up to 99 hours 59 minutes.
private struct LengthSheet: View {
    @State private var hours: Int
    @State private var minutes: Int
    let set: (Int) -> Void
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var text
    @Environment(\.verticalSizeClass) private var height
    @Environment(\.tones) private var tones

    init(minutes all: Int, set: @escaping (Int) -> Void) {
        _hours = State(initialValue: all / 60)
        _minutes = State(initialValue: all % 60)
        self.set = set
    }
    var body: some View {
        ViewThatFits(in: .vertical) { content; ScrollView { content } }
            .foregroundStyle(tones.ink)
            .tint(tones.ink)
            .presentationBackground(tones.cloth)
            .presentationDetents(text.isAccessibilitySize ? [.large] : [.medium, .large])
            .presentationCornerRadius(28)
    }
    private var content: some View {
        VStack(spacing: height == .compact ? 6 : 18) {
            Text(say("timer.custom")).heading(27).leading()
            HStack(spacing: 0) {
                wheel(say("timer.hours"), $hours, 0...99)
                wheel(say("timer.minutes"), $minutes, 0...59)
            }
            VStack(spacing: 4) {
                Button { set(hours * 60 + minutes); dismiss() } label: { Text(say("timer.set")) }
                    .buttonStyle(Start(wide: true))
                    .disabled(hours + minutes == 0)
                    .accessibilityIdentifier("set")
                Button(say("common.cancel")) { dismiss() }.buttonStyle(Quiet())
            }
        }
        .padding(.horizontal, 24)
        .padding(.vertical, height == .compact ? 10 : 24)
    }
    private func wheel(_ name: String, _ value: Binding<Int>, _ range: ClosedRange<Int>) -> some View {
        VStack(spacing: 0) {
            Text(name).type(17, 620, cap: 30).lineLimit(1).minimumScaleFactor(0.5).accessibilityHidden(true)
            Picker(name, selection: value) { ForEach(range, id: \.self) { Text("\($0)").type(20, digits: true, cap: 26).tag($0) } }
                .pickerStyle(.wheel)
                .frame(maxWidth: .infinity)
                .frame(height: height == .compact ? 110 : 150)
                .clipped()
        }
    }
}
