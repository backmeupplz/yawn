import CoreText
import SwiftUI

extension EnvironmentValues {
    @Entry var tones = Light.day.tones
    @Entry var place = Layout(CGSize(width: 390, height: 844))
}

/// The one typeface. Its lines are as tight as the web's headings (1.08); `line` adds the rest.
struct Face: ViewModifier {
    @ScaledMetric private var size: CGFloat
    @Environment(\.legibilityWeight) private var legibility
    private let weight: CGFloat, line: CGFloat, digits: Bool, cap: CGFloat

    init(_ size: CGFloat, _ weight: CGFloat, line: CGFloat, digits: Bool, cap: CGFloat) {
        // Large text grows less than small text, like the system's own styles.
        _size = ScaledMetric(wrappedValue: size, relativeTo: size >= 30 ? .largeTitle : size >= 24 ? .title : size >= 20 ? .title3 : .body)
        (self.weight, self.line, self.digits, self.cap) = (weight, line, digits, cap)
    }
    func body(content: Content) -> some View {
        let size = min(size, cap), heavy = legibility == .bold ? min(weight + 130, 700) : weight
        content
            .font(Self.font(size, heavy, digits))
            .tracking(weight >= 600 && size >= 24 && Self.spreads ? size * -0.022 : 0)
            .lineSpacing(max(0, (line - 1.08) * size))
    }

    /// Letters that join or stack must not be pushed together.
    private static let spreads = !["ar", "hi", "th", "ja", "ko", "zh"].contains(Locale.current.language.languageCode?.identifier ?? "en")
    private struct Key: Hashable { var size, weight: CGFloat, digits: Bool }
    private static var fonts: [Key: Font] = [:]

    static func font(_ size: CGFloat, _ weight: CGFloat, _ digits: Bool = false) -> Font {
        let key = Key(size: size, weight: weight, digits: digits)
        if let found = fonts[key] { return found }
        // What Yawn Sans has no letters for is set in the system's font, in the same weight.
        let system = UIFont.systemFont(ofSize: size, weight: weight >= 600 ? .semibold : .regular)
        var attributes: [UIFontDescriptor.AttributeName: Any] = [
            .name: "YawnSans",
            .init(rawValue: kCTFontVariationAttribute as String): [0x77676874: weight], // wght
            .cascadeList: [system.fontDescriptor],
        ]
        if digits { attributes[.featureSettings] = [[UIFontDescriptor.FeatureKey.type: kNumberSpacingType, .selector: kMonospacedNumbersSelector]] }
        let font = Font(UIFont(descriptor: UIFontDescriptor(fontAttributes: attributes), size: size))
        fonts[key] = font
        return font
    }
}

extension View {
    /// `size` is the web's, at the default text size; it follows Dynamic Type up to `cap`.
    func type(_ size: CGFloat, _ weight: CGFloat = 440, line: CGFloat = 1.42, digits: Bool = false, cap: CGFloat = .infinity) -> some View {
        modifier(Face(size, weight, line: line, digits: digits, cap: cap))
    }
    /// A heading: tight, and never cut.
    func heading(_ size: CGFloat) -> some View {
        type(size, 620, line: 1.08).fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader)
    }
    /// As wide as the page lets it be, from the leading edge.
    func leading() -> some View { frame(maxWidth: .infinity, alignment: .leading) }
    /// Lines short enough to read.
    func readable() -> some View { frame(maxWidth: 620, alignment: .leading) }
}

struct Icon: View {
    let name: String
    @ScaledMetric private var size: CGFloat
    private let cap: CGFloat
    init(_ name: String, _ size: CGFloat = 24, cap: CGFloat = 44) {
        self.name = name
        _size = ScaledMetric(wrappedValue: size, relativeTo: .body)
        self.cap = max(cap, size)
    }
    var body: some View {
        Image(name).resizable().frame(width: min(size, cap), height: min(size, cap)).accessibilityHidden(true)
    }
}

/// The filled pill: the one thing to press.
struct Start: ButtonStyle {
    var wide = false
    var height: CGFloat = 64
    @Environment(\.tones) private var tones
    @Environment(\.isEnabled) private var enabled
    @Environment(\.accessibilityReduceMotion) private var still
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .type(20, 640, line: 1.2)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 34)
            .padding(.vertical, 14)
            .frame(minHeight: height)
            .frame(maxWidth: wide ? .infinity : nil)
            .foregroundStyle(tones.onGo)
            .background(tones.go, in: .rect(cornerRadius: 40))
            .contentShape(.hoverEffect, .rect(cornerRadius: 40))
            .hoverEffect(.lift)
            .opacity(enabled ? 1 : 0.45)
            .scaleEffect(configuration.isPressed && !still ? 0.97 : 1)
            .animation(.easeOut(duration: 0.2), value: configuration.isPressed)
    }
}

/// Underlined words.
struct Quiet: ButtonStyle {
    var cap = CGFloat.infinity
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .modifier(Underlined())
            .type(17, cap: cap)
            .frame(minWidth: 44, minHeight: 44)
            .contentShape(.rect)
            .contentShape(.hoverEffect, .rect(cornerRadius: 10))
            .hoverEffect(.highlight)
            .opacity(configuration.isPressed ? 0.5 : 1)
    }
    struct Underlined: ViewModifier {
        func body(content: Content) -> some View {
            ViewThatFits(in: .horizontal) {
                content.lineLimit(1).fixedSize().padding(.bottom, 3).overlay(alignment: .bottom) { Rectangle().frame(height: 1) }
                content.underline().multilineTextAlignment(.leading).padding(.bottom, 3) // more than one line
            }
            .padding(.top, 3)
        }
    }
}

/// Words or a picture that react to a finger, without a look of their own.
struct Plain: ButtonStyle {
    var highlights = true
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .contentShape(.rect)
            .contentShape(.hoverEffect, .rect(cornerRadius: 12))
            .hoverEffect(highlights ? .highlight : .automatic)
            .opacity(configuration.isPressed ? 0.5 : 1)
            .animation(.easeOut(duration: 0.15), value: configuration.isPressed)
    }
}

/// A thin outline that fills when it is chosen.
struct Pill: ButtonStyle {
    let isOn: Bool
    @Environment(\.tones) private var tones
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .type(17, 640, line: 1.2)
            .padding(.horizontal, 20)
            .padding(.vertical, 8)
            .frame(minWidth: 84, minHeight: 48)
            .foregroundStyle(isOn ? tones.cloth : tones.ink)
            .background(isOn ? tones.ink : .clear, in: .capsule)
            .overlay(Capsule().strokeBorder(tones.ink, lineWidth: 1.5))
            .contentShape(.capsule)
            .contentShape(.hoverEffect, .capsule)
            .hoverEffect(.lift)
            .opacity(configuration.isPressed ? 0.6 : 1)
            .animation(.easeOut(duration: 0.2), value: isOn)
    }
}

/// Lays its views in lines like words, from the leading edge or centred.
struct Flow: SwiftUI.Layout {
    var gap: CGFloat = 32
    var line: CGFloat = 4
    var centered = false

    private func rows(_ width: CGFloat, _ views: Subviews) -> [(range: Range<Int>, sizes: [CGSize], width: CGFloat, height: CGFloat)] {
        var rows: [(range: Range<Int>, sizes: [CGSize], width: CGFloat, height: CGFloat)] = []
        var from = 0, sizes: [CGSize] = [], used: CGFloat = 0
        func close(_ to: Int) {
            if !sizes.isEmpty { rows.append((from..<to, sizes, used, sizes.map(\.height).max() ?? 0)) }
            (from, sizes, used) = (to, [], 0)
        }
        for i in views.indices {
            var size = views[i].sizeThatFits(.unspecified)
            if size.width > width { size = views[i].sizeThatFits(ProposedViewSize(width: width, height: nil)) }
            if !sizes.isEmpty, used + gap + size.width > width { close(i) }
            used += (sizes.isEmpty ? 0 : gap) + size.width
            sizes.append(size)
        }
        close(views.count)
        return rows
    }
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let all = rows(proposal.width ?? .infinity, subviews)
        let widest = all.map(\.width).max() ?? 0
        return CGSize(width: centered ? max(proposal.width ?? widest, widest) : widest, height: all.reduce(0) { $0 + $1.height } + line * CGFloat(max(all.count - 1, 0)))
    }
    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        var y = bounds.minY
        for row in rows(bounds.width, subviews) {
            var x = bounds.minX + (centered ? (bounds.width - row.width) / 2 : 0)
            for (i, size) in zip(row.range, row.sizes) {
                subviews[i].place(at: CGPoint(x: x, y: y + (row.height - size.height) / 2), proposal: ProposedViewSize(size))
                x += size.width + gap
            }
            y += row.height + line
        }
    }
}

extension View {
    /// There, but neither seen nor heard nor touched while something else is on.
    func shown(_ shown: Bool) -> some View { opacity(shown ? 1 : 0).allowsHitTesting(shown).accessibilityHidden(!shown) }
}
