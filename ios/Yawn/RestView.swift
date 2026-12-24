import SwiftUI

/// Home: one control, the sheet itself. From top to bottom: the kind (TopBar), how long (the sheet and its ruler), which one
/// and the way in (the band). Below, everything is written on the sheet.
struct RestView: View {
    let hem: Hem
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.accessibilityReduceMotion) private var still

    var body: some View {
        ScrollViewReader { reader in
            VStack(spacing: 0) {
                Bedside(hem: hem) {
                    if place.side {
                        Near(rows: 4)
                    } else {
                        Near(rows: place.H <= 600 && !place.low || place.H <= 800 && model.hasMini ? 3 : 4)
                    }
                } what: {
                    if place.side, let session = model.chosen {
                        VStack(alignment: .leading, spacing: 10) {
                            Text(session.short).heading(38)
                            Text("\(session.hook)\n\(Words.spoken(session.minutes)). \(Words.readBy(session)).").type(18)
                        }
                    }
                } go: {
                    Go(wide: place.phone) {
                        if let session = model.chosen {
                            Button { model.begin(session) } label: {
                                Label { Text(say(model.player.session?.id == session.id && model.player.isPlaying ? "rest.open" : model.library.position(session) > 0 ? "rest.resume" : "rest.start")) } icon: { Icon("play", 26) }
                            }
                            .accessibilityLabel(say("session.play", session.title))
                            .accessibilityIdentifier("start")
                            .opacity(model.canPlay(session) ? 1 : 0.5)
                        }
                    } quiet: {
                        Button(say("rest.about")) { withAnimation(still ? nil : .easeInOut(duration: 0.6)) { reader.scrollTo("about", anchor: .top) } }
                        if place.W <= 760, !place.low { FeedbackButton() }
                    }
                }
                if !model.net.online {
                    Text(say("offline.now")).type(17).leading().padding(.horizontal, place.pad).padding(.bottom, 12)
                }
                if let session = model.chosen {
                    About(session: session).id("about")
                }
                Section(pillar: model.pillar)
            }
        }
        .padding(.bottom, 48 + place.bottom + (model.hasMini ? 72 : 0))
    }
}

/// The first screen: the sheet and its ruler, and under the word the band with what to choose and the way in.
struct Bedside<Choice: View, What: View, Way: View>: View {
    let hem: Hem
    @ViewBuilder let choice: Choice
    @ViewBuilder let what: What
    @ViewBuilder let go: Way
    @Environment(Model.self) private var model
    @Environment(\.place) private var place

    var body: some View {
        let mini = model.hasMini && !place.low ? 72.0 : 0
        let small = place.H < 700, below = place.low ? 16.0 : small ? 14 : 24
        ZStack(alignment: .topLeading) {
            Color.clear
            Group {
                if place.side {
                    HStack(alignment: .top, spacing: 0) {
                        choice.padding(.trailing, 40).frame(width: place.col - place.pad, alignment: .leading)
                        VStack(alignment: .leading, spacing: 22) { what; go }.leading()
                    }
                    .padding(.top, place.foot + 40)
                } else if place.low {
                    VStack(alignment: .leading, spacing: 12) { what; choice; Spacer(minLength: 0); go }
                        .leading()
                        .frame(minHeight: place.H - place.top - 16 - place.bottom)
                        .padding(.leading, place.col - place.pad)
                        .padding(.top, place.top)
                } else {
                    VStack(alignment: .leading, spacing: small ? 6 : 14) { what; choice; Spacer(minLength: 0); go }
                        .leading()
                        .frame(minHeight: max(place.H, 540) - place.foot - 18 - below - place.bottom - mini)
                        .padding(.top, place.foot + 18)
                }
            }
            .padding(.horizontal, place.pad)
            .padding(.bottom, below + place.bottom + mini)
            Grip(hem: hem)
            if place.side { RulerView() }
        }
        .frame(minHeight: place.H)
    }
}

/// The way in, and the quiet words under or beside it.
struct Go<Main: View, Words: View>: View {
    let wide: Bool
    @ViewBuilder let main: Main
    @ViewBuilder let quiet: Words
    @Environment(\.place) private var place
    var body: some View {
        if wide {
            VStack(spacing: 4) {
                main.buttonStyle(Start(wide: true))
                Flow(gap: 26, centered: true) { quiet }.buttonStyle(Quiet())
            }
        } else {
            Flow(gap: 26) {
                main.buttonStyle(Start(height: place.low ? 52 : 64))
                quiet.buttonStyle(Quiet())
            }
        }
    }
}

/// The recordings closest to that length, and the one that Start plays.
private struct Near: View {
    let rows: Int
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    @Environment(\.accessibilityReduceMotion) private var still
    @Environment(\.dynamicTypeSize) private var text

    var body: some View {
        let near = model.near, chosen = model.chosen
        // Too low for four: three, the picked one among them.
        let first = near.prefix(rows)
        let few = near.count <= rows || first.contains { $0.id == chosen?.id } ? Array(first) : first.dropLast() + near.filter { $0.id == chosen?.id }
        // On a phone on its side the hem lies across the list: a row it would cross moves under it, and so do those below.
        let under = place.low && !text.isAccessibilitySize ? few.indices.first { place.top + 42 * Double($0 + 1) > place.height(model.pos, of: model.steps) } : nil
        VStack(alignment: .leading, spacing: 0) {
            if place.side { Text(say("rest.closest", Words.spoken(model.minutes))).type(17, 620, line: 1.4).padding(.bottom, 8).accessibilityAddTraits(.isHeader) }
            ForEach(Array(few.enumerated()), id: \.element.id) { i, session in
                Row(session: session, isOn: session.id == chosen?.id)
                    .offset(y: under.map { i >= $0 } ?? false ? 48 : 0)
                    .animation(still ? nil : .spring(duration: 0.35, bounce: 0.25), value: model.pos)
            }
        }
        .padding(.bottom, under == nil ? 0 : 48)
    }

    private struct Row: View {
        let session: Session, isOn: Bool
        @Environment(Model.self) private var model
        @Environment(\.place) private var place
        @ScaledMetric(relativeTo: .body) private var number = 28.0

        var body: some View {
            Button { model.pick(session); Touch.mark() } label: {
                HStack(alignment: .firstTextBaseline, spacing: 14) {
                    Text("\(session.minutes)").type(18, isOn ? 640 : 440, line: 1.2, digits: true).frame(minWidth: number, alignment: .leading)
                    ViewThatFits(in: .horizontal) {
                        HStack(alignment: .firstTextBaseline, spacing: 14) { name; Spacer(minLength: 0); voice }
                        VStack(alignment: .leading, spacing: 2) { name; voice }.leading()
                    }
                }
                .padding(.vertical, 6)
                .frame(minHeight: place.low ? 42 : place.side ? 48 : 44)
            }
            .buttonStyle(Plain())
            .opacity(!model.canPlay(session) ? 0.4 : isOn ? 1 : 0.78)
            .contextMenu { SessionMenu(session: session) }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(session.title), \(Words.spoken(session.minutes)), \(Words.readBy(session))")
            .accessibilityAddTraits(isOn ? [.isButton, .isSelected] : .isButton)
            .accessibilityIdentifier("near")
        }
        private var name: some View {
            HStack(spacing: 8) {
                Text(session.rulerName).type(18, isOn ? 640 : 440, line: 1.2).fixedSize(horizontal: false, vertical: true)
                if model.library.isFavorite(session.id) { Icon("heart-on", 14) }
            }
        }
        private var voice: some View { Text(Words.voice(session)).type(17, line: 1.2).fixedSize(horizontal: false, vertical: true) }
    }
}

/// The page of the picked recording.
private struct About: View {
    let session: Session
    @Environment(\.place) private var place
    var body: some View {
        Pair {
            Text(say("session.about", session.short)).heading(30)
            Text(session.description).type(21, line: 1.45).padding(.top, 22)
            Text(session.when).type(17, line: 1.5).padding(.top, 18)
            Flow(gap: 26) {
                FavoriteButton(session: session, words: true)
                DownloadButton(session: session, words: true)
            }
            .padding(.top, 18)
        } second: {
            if let license = session.license {
                Text(say("session.recording")).type(17, 620).accessibilityAddTraits(.isHeader)
                Out.text(say("session.licensed", session.voice, Out.link(license.name, license.url), Out.link(license.sourceName, license.sourceUrl)))
                    .type(17, line: 1.5).padding(.top, 10)
                if let note = session.note { Text(note).type(17, line: 1.5).padding(.top, 14) }
            } else {
                if !session.chapters.isEmpty {
                    Text(say("session.chapters")).type(17, 620).accessibilityAddTraits(.isHeader)
                    Chapters(chapters: session.chapters).padding(.top, 10)
                }
                Text(say(session.pillar == .hypnosis ? "session.written_hypnosis" : "session.written_for_yawn", session.voice)).type(16, line: 1.5).padding(.top, 18)
            }
            if let english = Words.english(session) { Text(english).type(16, line: 1.5).padding(.top, 14) }
            Text(say("session.not_medical")).type(16, line: 1.5).padding(.top, 14)
        }
        .padding(.top, place.side ? 72 : 48)
        .padding(.bottom, place.side ? 60 : 24)
    }

    private struct Chapters: View {
        let chapters: [Session.Chapter]
        var body: some View {
            Grid(alignment: .leadingFirstTextBaseline, horizontalSpacing: 18, verticalSpacing: 14) {
                ForEach(chapters, id: \.t) { chapter in
                    GridRow {
                        Text(Words.clock(chapter.t)).type(17, line: 1.2, digits: true).fixedSize()
                        Text(chapter.label).type(17, line: 1.2).fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
        }
    }
}

/// The kind of rest, and everything there is of it.
private struct Section: View {
    let pillar: Pillar
    @Environment(Model.self) private var model
    @Environment(\.place) private var place
    var body: some View {
        let all = model.shelf.section(pillar)
        Pair {
            Text(say("pillar.\(pillar.rawValue).name")).heading(place.phone ? 44 : min(max(44, place.W * 0.062), 84))
            Text(say("pillar.\(pillar.rawValue).summary")).type(21, line: 1.45).padding(.top, 24)
            Text(say("pillar.\(pillar.rawValue).how")).type(17, line: 1.5).padding(.top, 18)
            Text(say("pillar.\(pillar.rawValue).footnote")).type(16, line: 1.5).padding(.top, 18)
        } second: {
            VStack(spacing: 0) { ForEach(all) { SessionRow(session: $0) } }
            if all.contains(where: { model.downloads.state($0.id) == .none }) {
                Button { model.download(all) } label: { HStack(spacing: 10) { Icon("download", 20); Text(say("download.all")).modifier(Quiet.Underlined()) }.type(17).frame(minHeight: 44) }
                    .buttonStyle(Plain())
                    .padding(.top, 14)
            }
        }
        .padding(.top, place.side ? 100 : 72)
    }
}

/// Two columns that begin where those of the bed do, or one under the other.
struct Pair<First: View, Second: View>: View {
    @ViewBuilder let first: First
    @ViewBuilder let second: Second
    @Environment(\.place) private var place
    var body: some View {
        let line = place.side ? AnyLayout(HStackLayout(alignment: .top, spacing: 0)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 40))
        line {
            VStack(alignment: .leading, spacing: 0) { first }
                .readable()
                .fixedSize(horizontal: false, vertical: true) // or a last line is cut when the columns share out their height
                .padding(.trailing, place.side ? 60 : 0)
                .frame(width: place.side ? place.col - place.pad : nil, alignment: .leading)
            VStack(alignment: .leading, spacing: 0) { second }.readable().fixedSize(horizontal: false, vertical: true).leading()
        }
        .padding(.horizontal, place.pad)
        .leading()
    }
}

/// A recording in a list: press it and it plays.
struct SessionRow: View {
    let session: Session
    var size: String?
    @Environment(Model.self) private var model
    @Environment(\.dynamicTypeSize) private var text
    @ScaledMetric(relativeTo: .title3) private var number = 34.0

    var body: some View {
        let line = text.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0)) : AnyLayout(HStackLayout(alignment: .center, spacing: 4))
        line {
            Button { model.begin(session) } label: {
                HStack(alignment: .firstTextBaseline, spacing: 14) {
                    Text("\(session.minutes)").type(20, line: 1.3, digits: true).fixedSize().frame(minWidth: number, alignment: .trailing)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(session.rulerName).type(20, line: 1.3)
                        Text(size.map { "\(Words.voice(session)). \($0)" } ?? Words.readBy(session)).type(17, line: 1.3)
                    }
                    .fixedSize(horizontal: false, vertical: true)
                }
                .padding(.vertical, 12)
                .leading()
            }
            .buttonStyle(Plain())
            .opacity(model.canPlay(session) ? 1 : 0.4)
            .accessibilityLabel("\(say("session.play", session.title)), \(Words.spoken(session.minutes)), \(Words.readBy(session))")
            .accessibilityIdentifier("session")
            HStack(spacing: 0) {
                FavoriteButton(session: session)
                DownloadButton(session: session)
            }
            .padding(.leading, text.isAccessibilitySize ? number : 0)
        }
        .contextMenu { SessionMenu(session: session) }
    }
}

/// What a long press or a right click offers.
struct SessionMenu: View {
    let session: Session
    @Environment(Model.self) private var model
    var body: some View {
        Button { model.begin(session) } label: { Label(say("session.play", session.short), systemImage: "play") }
        let loved = model.library.isFavorite(session.id)
        Button { model.library.toggleFavorite(session.id) } label: { Label(say(loved ? "favorite.remove" : "favorite.add"), systemImage: loved ? "heart.slash" : "heart") }
        switch model.downloads.state(session.id) {
        case .none, .failed: Button { model.download([session]) } label: { Label(say("download.start"), systemImage: "arrow.down.to.line") }
        case .done: Button(role: .destructive) { model.downloads.remove(session.id) } label: { Label(say("download.remove"), systemImage: "trash") }
        default: Button(role: .destructive) { model.downloads.cancel(session.id) } label: { Label(say("download.cancel"), systemImage: "xmark") }
        }
    }
}

struct FavoriteButton: View {
    let session: Session
    var words = false
    @Environment(Model.self) private var model
    var body: some View {
        let on = model.library.isFavorite(session.id), name = say(on ? "favorite.remove" : "favorite.add")
        Button { model.library.toggleFavorite(session.id) } label: { Iconed(icon: on ? "heart-on" : "heart", name: name, words: words) }
            .buttonStyle(Plain())
            .sensoryFeedback(.impact(weight: .light), trigger: on)
            .accessibilityLabel(words ? name : "\(name): \(session.title)")
            .accessibilityIdentifier("favorite")
    }
}

/// A picture, with its name written beside it where there is room for words.
private struct Iconed<Picture: View>: View {
    let picture: Picture, name: String, words: Bool
    init(name: String, words: Bool, @ViewBuilder picture: () -> Picture) { (self.name, self.words, self.picture) = (name, words, picture()) }
    var body: some View {
        HStack(spacing: 10) {
            picture
            if words { Text(name).type(17, line: 1.2).multilineTextAlignment(.leading).modifier(Quiet.Underlined()) }
        }
        .frame(minWidth: 44, minHeight: 44)
    }
}
extension Iconed where Picture == Icon {
    init(icon: String, name: String, words: Bool) { self.init(name: name, words: words) { Icon(icon, 22) } }
}

/// Every session has one: nothing, waiting, how far it is, here, or what went wrong.
struct DownloadButton: View {
    let session: Session
    var words = false
    @Environment(Model.self) private var model

    var body: some View {
        let state = model.downloads.state(session.id)
        Group {
            switch state {
            case .none: Button { model.download([session]) } label: { Iconed(icon: "download", name: name(state), words: words) }
            case .failed: Button { model.download([session]) } label: { Iconed(icon: "retry", name: name(state), words: words) }
            case .done: Menu { Button(say("download.remove"), role: .destructive) { model.downloads.remove(session.id) } } label: { Iconed(icon: "here", name: name(state), words: words) }
            case .waiting, .waitingForWifi, .progress:
                Menu { Button(say("download.cancel"), role: .destructive) { model.downloads.cancel(session.id) } } label: {
                    Iconed(name: name(state), words: words) { Ring(part: { if case .progress(let p) = state { p } else { 0 } }()) }
                }
            }
        }
        .buttonStyle(Plain())
        .accessibilityLabel(words ? name(state) : "\(name(state)): \(session.title)")
        .accessibilityIdentifier("download")
    }
    private func name(_ state: Downloads.State) -> String {
        switch state {
        case .none: say("download.start")
        case .waiting: say("download.waiting")
        case .waitingForWifi: say("download.waiting_wifi")
        case .progress(let part): say("download.progress", Int(part * 100))
        case .done: say("download.done")
        case .failed(let why): say(why)
        }
    }
    private struct Ring: View {
        let part: Double
        @ScaledMetric private var size = 18.0
        var body: some View {
            ZStack {
                Circle().stroke(lineWidth: 2.4).opacity(0.25)
                Circle().trim(from: 0, to: part).stroke(style: StrokeStyle(lineWidth: 2.4, lineCap: .round)).rotationEffect(.degrees(-90)).animation(.linear(duration: 0.3), value: part)
            }
            .frame(width: min(size, 36), height: min(size, 36))
            .padding(2)
        }
    }
}

/// Links that leave the app.
enum Out {
    static func link(_ name: String, _ url: String) -> String { "[\(name)](\(url))" }
    /// Words with links in them, underlined like every other.
    static func text(_ markdown: String) -> Text {
        guard var text = try? AttributedString(markdown: markdown, options: .init(interpretedSyntax: .inlineOnlyPreservingWhitespace)) else { return Text(markdown) }
        for run in text.runs where run.link != nil { text[run.range].underlineStyle = .single }
        return Text(text)
    }
}
