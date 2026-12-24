import Foundation
import SwiftUI

/// The words come from Localizable.xcstrings, which scripts/i18n.mjs writes from i18n/<lang>.json.
nonisolated func say(_ key: String, _ args: CVarArg...) -> String {
    let text = Bundle.main.localizedString(forKey: key, value: nil, table: nil)
    return args.isEmpty ? text : String(format: text, locale: .current, arguments: args)
}

nonisolated enum Words {
    static func spoken(_ minutes: Int) -> String {
        let (h, m) = (minutes / 60, minutes % 60)
        if h == 0 { return say("unit.minutes", minutes) }
        return m == 0 ? say("unit.hours", h) : say("unit.hours_minutes_short", h, m)
    }
    static func short(_ minutes: Double) -> String {
        let total = Int(minutes.rounded()), (h, m) = (total / 60, total % 60)
        if h == 0 { return say("unit.minutes_short", m) }
        return m == 0 ? say("unit.hours", h) : say("unit.hours_minutes_short", h, m)
    }
    /// The ruler's own name for a mark: "A quarter of an hour".
    static func length(_ minutes: Int) -> String { say("length.\(minutes)") }

    /// 4:05, 12:00, 1:02:10
    static func clock(_ seconds: Double) -> String {
        let s = max(0, Int(seconds)), (h, m) = (s / 3600, s / 60 % 60)
        return h > 0 ? String(format: "%d:%02d:%02d", locale: .current, h, m, s % 60) : String(format: "%d:%02d", locale: .current, m, s % 60)
    }

    static func time(_ date: Date, now: Date = .now) -> String {
        let time = date.formatted(date: .omitted, time: .shortened)
        let calendar = Calendar.current
        if calendar.isDate(date, inSameDayAs: now) { return say("you.today", time) }
        if let yesterday = calendar.date(byAdding: .day, value: -1, to: now), calendar.isDate(date, inSameDayAs: yesterday) { return say("you.yesterday", time) }
        return date.formatted(.dateTime.month(.abbreviated).day().hour().minute())
    }

    static func size(_ bytes: Int64) -> String { bytes.formatted(.byteCount(style: .file)) }
    static func feeling(_ feeling: Feeling) -> String { say("feel.\(feeling.rawValue)") }

    /// "Serena · AI voice", or a person's name.
    static func voice(_ s: Session) -> String { s.ai ? say("session.voice_ai", s.voice) : s.voice }
    static func readBy(_ s: Session) -> String {
        let by = say(s.ai ? "session.read_by_ai" : "session.read_by", s.voice)
        return english(s).map { "\(by). \($0)" } ?? by
    }
    /// The recordings are in English, and say so to everyone who reads the app in another language.
    static func english(_ s: Session) -> String? {
        let app = Locale(identifier: Bundle.main.preferredLocalizations.first ?? "en").language.languageCode?.identifier ?? "en"
        return s.language.hasPrefix("en") && app != "en" ? say("session.in_english") : nil
    }
    static func title(_ entry: Entry, _ shelf: Session?) -> String {
        entry.kind == .timer ? say("timer.label") : shelf?.title ?? entry.title
    }
}
