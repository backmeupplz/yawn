import SwiftUI

/// You: the week is the same sheet, higher where you rested longer. Under it, what you keep and what you said.
struct YouView: View {
    @Binding var head: Double
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @State private var asking = false

    /// Where the sheet lies on days without rest: at its usual height, or lower when large text above it needs the room.
    static func week(_ g: Layout, head: Double) -> Double { max(g.week, head + min(g.H * 0.24, g.W / 7 * 2.2) + 40) }

    var body: some View {
        let history = model.library.history, days = Days.week(history), week = days.reduce(0) { $0 + $1.minutes }, streak = Days.streak(history)
        VStack(alignment: .leading, spacing: 0) {
            ZStack(alignment: .topLeading) {
                Color.clear
                VStack(alignment: .leading, spacing: 14) {
                    Text(week > 0 ? say("you.week", Words.short(week)) : say("you.week_none")).heading(place.phone ? 38 : min(max(38, place.W * 0.044), 60))
                    Text(history.isEmpty ? say("you.none") : say("you.total", Words.short(history.reduce(0) { $0 + $1.minutes }), say("unit.sessions", history.count)) + (streak > 1 ? " \(say("unit.days_in_a_row", streak))" : ""))
                        .type(19)
                        .fixedSize(horizontal: false, vertical: true)
                }
                .padding(.top, place.top + (place.phone ? 20 : place.low ? 16 : 24))
                .padding(.leading, max(place.pad, place.clockStart))
                .padding(.trailing, max(place.pad, place.clockEnd))
                .onGeometryChange(for: Double.self) { $0.size.height } action: { head = $0 }
                Week(days: days)
                    .padding(.horizontal, place.phone ? 8 : place.pad)
                    .offset(y: Self.week(place, head: head) + place.roll + 34)
            }
            .frame(height: Self.week(place, head: head) + place.roll + 170, alignment: .top)

            Pair { Favorites() } second: { Kept() }.padding(.bottom, 64)
            Felt().padding(.horizontal, place.pad).padding(.bottom, 64)
            Pair { Recent() } second: { settings }
        }
        .alert(say("you.clear_ask"), isPresented: $asking) {
            Button(say("you.clear_keep"), role: .cancel) {}
            Button(say("you.clear_yes"), role: .destructive) { model.library.clear() }
        } message: { Text(say("you.clear_warning")) }
    }

    @ViewBuilder private var settings: some View {
        Text(say("you.settings")).heading(30)
        Text(say("you.stored")).type(17, line: 1.5).padding(.top, 18)
        if Health.isThere {
            Toggle(isOn: Binding { model.library.settings.health == true } set: { model.health($0) }) { Text(say("health.save", Health.name)).type(17, line: 1.3).fixedSize(horizontal: false, vertical: true) }
                .frame(minHeight: 44)
                .padding(.top, 12)
                .accessibilityIdentifier("health")
            Text(say("health.note", Health.name)).type(17, line: 1.5).padding(.top, 4)
        }
        Text(say("you.write")).type(17, line: 1.5).padding(.top, 18)
        Flow(gap: 32, line: 4) {
            FeedbackButton()
            Button(say("you.credits")) { model.turn(to: .credits) }.buttonStyle(Quiet())
            Link(say("you.privacy"), destination: URL(string: "https://useyawn.com/privacy")!).buttonStyle(Quiet())
            Link(say("you.support"), destination: URL(string: "https://useyawn.com/support")!).buttonStyle(Quiet())
            if !model.library.history.isEmpty { Button(say("you.clear")) { asking = true }.buttonStyle(Quiet()) }
        }
        .padding(.top, 14)
    }
}

private struct Week: View {
    let days: [Days.Day]
    /// Portugal's short names are whole words ("domingo"): too wide for a seventh of a phone, and "dom" is what people write.
    private func short(_ day: Date) -> String {
        let name = day.formatted(.dateTime.weekday(.abbreviated))
        return Locale.current.identifier(.bcp47).hasPrefix("pt-PT") ? String(name.prefix(3)) : name
    }
    @Environment(\.dynamicTypeSize) private var text
    @Environment(\.place) private var place
    var body: some View {
        HStack(alignment: .top, spacing: 0) {
            ForEach(days, id: \.date) { day in
                VStack(spacing: 2) {
                    let minutes = day.minutes > 0 ? "\(max(1, Int(day.minutes.rounded())))" : " "
                    Text(minutes).type(place.phone ? 17 : min(max(17, place.W * 0.02), 26), 640, line: 1.4, cap: 34).lineLimit(1).minimumScaleFactor(0.5)
                    Text(text >= .accessibility1 ? day.date.formatted(.dateTime.weekday(.narrow)) : short(day.date))
                        .type(17, day.isToday ? 640 : 440, line: 1.2, cap: 34)
                        .lineLimit(1)
                        .minimumScaleFactor(0.6)
                        .padding(.bottom, 4)
                        .overlay(alignment: .bottom) { if day.isToday { Rectangle().frame(height: 2) } }
                }
                .frame(maxWidth: .infinity)
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(day.date.formatted(.dateTime.weekday(.wide)))
                .accessibilityValue(Words.spoken(Int(day.minutes.rounded())))
                .accessibilityAddTraits(day.isToday ? .isSelected : [])
            }
        }
        .accessibilityElement(children: .contain)
        .accessibilityLabel(say("you.days_label"))
    }
}

/// A list that shows its beginning, and the rest when asked.
private struct Some: View {
    let sessions: [Session]
    var size: (Session) -> String? = { _ in nil }
    @State private var all = false
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(all || sessions.count <= 6 ? sessions[...] : sessions.prefix(5)) { SessionRow(session: $0, size: size($0)) }
            if sessions.count > 6, !all { Button(say("unit.sessions", sessions.count)) { withAnimation { all = true } }.buttonStyle(Quiet()) }
        }
        .padding(.top, 8)
    }
}

private struct Favorites: View {
    @Environment(Model.self) private var model
    var body: some View {
        let sessions = model.library.favorites.compactMap { id in model.shelf[id] ?? model.downloads.kept.first { $0.id == id }?.session }
        Text(say("favorites.title")).heading(30).accessibilityIdentifier("favorites")
        if sessions.isEmpty { Text(say("favorites.empty")).type(17, line: 1.5).padding(.top, 18) } else { Some(sessions: sessions) }
    }
}

private struct Kept: View {
    @Environment(Model.self) private var model
    @State private var asking = false
    var body: some View {
        @Bindable var library = model.library
        let sessions = model.downloads.listed
        Text(say("downloads.title")).heading(30).accessibilityIdentifier("downloads")
        if sessions.isEmpty { Text(say("downloads.empty")).type(17, line: 1.5).padding(.top, 18) } else {
            if model.downloads.bytes > 0 { Text(say("downloads.size", Words.size(model.downloads.bytes))).type(17, line: 1.5).padding(.top, 18) }
            Some(sessions: sessions) { Words.size($0.audio.bytes) }
        }
        Toggle(isOn: $library.settings.wifiOnly) { Text(say("downloads.wifi_only")).type(17, line: 1.3).fixedSize(horizontal: false, vertical: true) }
            .frame(minHeight: 44)
            .padding(.top, 12)
            .onChange(of: library.settings.wifiOnly) { model.downloads.rulesChanged() }
        if !sessions.isEmpty {
            Button(say("downloads.remove_all")) { asking = true }
                .buttonStyle(Quiet())
                .confirmationDialog(say("downloads.remove_all_ask"), isPresented: $asking, titleVisibility: .visible) {
                    Button(say("downloads.remove_all"), role: .destructive) { model.downloads.removeAll() }
                    Button(say("common.cancel"), role: .cancel) {}
                }
        }
    }
}

/// How the latest sessions felt: one dot each, oldest first, higher for better.
private struct Felt: View {
    @Environment(Model.self) private var model
    @Environment(\.tones) private var tones
    @ScaledMetric(relativeTo: .body) private var row = 40.0
    private static let rows: [Feeling] = [.great, .ok, .bad], shown = 20

    var body: some View {
        let rated = Array(model.library.history.filter { $0.feeling != nil }.prefix(Self.shown).reversed())
        VStack(alignment: .leading, spacing: 18) {
            Text(say("you.felt")).heading(30)
            Text(rated.isEmpty ? say("you.felt_none") : say("you.felt_latest", rated.count)).type(17, line: 1.5).readable()
            if !rated.isEmpty {
                HStack(spacing: 16) {
                    VStack(alignment: .leading, spacing: 0) { ForEach(Self.rows, id: \.self) { Text(Words.feeling($0)).type(17, line: 1.1, cap: 40).fixedSize().frame(height: row) } }
                    VStack(spacing: 0) {
                        ForEach(Self.rows, id: \.self) { feeling in
                            GeometryReader { geo in
                                let step = geo.size.width / Double(Self.shown)
                                Rectangle().opacity(0.26).frame(height: 1).position(x: geo.size.width / 2, y: row / 2)
                                ForEach(Array(rated.enumerated()), id: \.element.id) { x, entry in
                                    if entry.feeling == feeling {
                                        Circle().frame(width: 12, height: 12).overlay(Circle().inset(by: -2).stroke(tones.cloth, lineWidth: 2)).position(x: step * (Double(x) + 0.5), y: row / 2)
                                            .accessibilityElement()
                                            .accessibilityLabel("\(Words.feeling(feeling)): \(Words.title(entry, model.shelf[entry.trackId])), \(Words.time(entry.completedAt))")
                                    }
                                }
                            }
                            .frame(height: row)
                        }
                    }
                    VStack(alignment: .trailing, spacing: 0) { ForEach(Self.rows, id: \.self) { f in Text("\(rated.count { $0.feeling == f })").type(17, 640, line: 1.1, digits: true, cap: 40).frame(height: row) } }
                }
                .frame(maxWidth: 760)
            }
        }
        .leading()
    }
}

private struct Recent: View {
    @Environment(Model.self) private var model
    @Environment(\.dynamicTypeSize) private var text
    var body: some View {
        let recent = model.library.history.prefix(10)
        Text(say("you.recent")).heading(30)
        if recent.isEmpty {
            Text(say("you.recent_none")).type(17, line: 1.5).padding(.top, 18)
            Button(say("you.find")) { model.turn(to: .rest(model.pillar)) }.buttonStyle(Quiet()).padding(.top, 8)
        }
        VStack(spacing: 24) {
            ForEach(recent) { entry in
                let line = text.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4)) : AnyLayout(HStackLayout(alignment: .top, spacing: 24))
                line {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(Words.title(entry, model.shelf[entry.trackId])).type(17, 640, line: 1.3)
                        Text(Words.time(entry.completedAt)).type(17, line: 1.3)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    .leading()
                    VStack(alignment: text.isAccessibilitySize ? .leading : .trailing, spacing: 0) {
                        Text(Words.short(entry.minutes.rounded(.up))).type(17, line: 1.3)
                        Feel(entry: entry)
                    }
                    .fixedSize()
                }
            }
        }
        .padding(.top, 22)
    }

    private struct Feel: View {
        let entry: Entry
        @Environment(Model.self) private var model
        var body: some View {
            Menu {
                Picker("", selection: Binding { entry.feeling } set: { model.library.rate(entry.id, $0) }) {
                    ForEach(Feeling.allCases.reversed(), id: \.self) { Text(Words.feeling($0)).tag(Feeling?.some($0)) }
                    Text(say("feel.none")).tag(Feeling?.none)
                }
                .pickerStyle(.inline)
                .labelsHidden()
            } label: {
                Text(entry.feeling.map(Words.feeling) ?? say("feel.none")).type(17, entry.feeling == nil ? 440 : 640, line: 1.2).modifier(Quiet.Underlined()).padding(.bottom, 8).padding(.leading, 20).contentShape(.rect)
            }
            .buttonStyle(Plain())
            .accessibilityLabel(say("feel.ask"))
            .accessibilityValue(entry.feeling.map(Words.feeling) ?? "")
        }
    }
}
