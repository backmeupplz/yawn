import SwiftUI

/// Who made each recording, how it may be reused, and what was changed.
struct CreditsView: View {
    @Environment(Model.self) private var model
    @Environment(\.place) private var place

    var body: some View {
        let all = Pillar.allCases.flatMap { model.shelf.section($0) }
        VStack(alignment: .leading, spacing: 0) {
            Text(say("you.credits")).heading(place.phone ? 38 : 56)
            Text(say("credits.lead")).type(21, line: 1.45).readable().padding(.top, 22)
            part("credits.open") {
                Text(say("credits.open_about"))
                ForEach(all.filter { $0.source == .open }) { session in
                    entry(session.title, Out.text(line(session)))
                }
            }
            part("credits.originals") {
                Text(say("credits.originals_about"))
                ForEach(all.filter { $0.source == .yawn }) { session in
                    entry(session.title, Text("\(Words.short(Double(session.minutes))). \(say("nav.\(session.pillar.rawValue)")). \(Words.voice(session))."))
                }
            }
            part("credits.made") { Out.text(say("credits.made_about", Out.link("SIL Open Font License 1.1", "https://openfontlicense.org"))) }
            part("credits.source") { Out.text(say("credits.source_about", Out.link("Forgejo", "https://git.borodutch.com/backmeupplz/yawn"), Out.link("GitHub", "https://github.com/backmeupplz/yawn"))) }
            part("credits.note") {
                Text(say("credits.note_health"))
                Text(say("credits.note_names"))
            }
        }
        .padding(.horizontal, place.pad)
        .padding(.top, place.top + (place.phone ? 118 : 144))
        .leading()
    }

    private func line(_ s: Session) -> String {
        guard let license = s.license else { return "\(s.voice)." }
        return ["\(license.author), \(Words.short(Double(s.minutes))). \(Out.link(license.name, license.url)), \(Out.link(license.sourceName, license.sourceUrl)).", license.modifications, s.note].compactMap { $0 }.joined(separator: " ")
    }
    private func part<Content: View>(_ title: String, @ViewBuilder _ content: () -> Content) -> some View {
        let line = place.side ? AnyLayout(HStackLayout(alignment: .top, spacing: 40)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 18))
        return line {
            Text(say(title)).heading(28).frame(width: place.side ? (place.W - 2 * place.pad) * 0.36 : nil, alignment: .leading)
            VStack(alignment: .leading, spacing: 18) { content() }.type(17, line: 1.5).fixedSize(horizontal: false, vertical: true).readable().leading()
        }
        .padding(.top, place.side ? 96 : 72)
    }
    private func entry(_ title: String, _ text: Text) -> some View {
        VStack(alignment: .leading, spacing: 4) { Text(title).type(17, 640, line: 1.4); text }
    }
}
