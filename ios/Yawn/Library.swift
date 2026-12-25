import Foundation

nonisolated enum Feeling: String, Codable, CaseIterable, Sendable { case bad, ok, great }

/// A session that ran to its end. The same fields as `yawn.v1.history` on the web and in 1.x.
nonisolated struct Entry: Codable, Identifiable, Equatable, Sendable {
    enum Kind: String, Codable, Sendable { case guided, timer }
    var id = UUID().uuidString
    var trackId: String?
    var title: String
    var pillar: Pillar
    var durationSec: Double
    var completedAt: Date
    var kind: Kind
    var feeling: Feeling?

    var minutes: Double { durationSec / 60 }

    private enum CodingKeys: String, CodingKey { case id, trackId, title, pillar, durationSec, completedAt, kind, feeling }
    init(trackId: String? = nil, title: String, pillar: Pillar, durationSec: Double, completedAt: Date = .now, kind: Kind, feeling: Feeling? = nil) {
        (self.trackId, self.title, self.pillar, self.durationSec) = (trackId, title, pillar, durationSec)
        (self.completedAt, self.kind, self.feeling) = (completedAt, kind, feeling)
    }
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        id = try c.decode(String.self, forKey: .id)
        trackId = try c.decodeIfPresent(String.self, forKey: .trackId)
        title = try c.decode(String.self, forKey: .title)
        pillar = (try? c.decode(Pillar.self, forKey: .pillar)) ?? .meditation
        durationSec = try c.decode(Double.self, forKey: .durationSec)
        kind = (try? c.decode(Kind.self, forKey: .kind)) ?? .guided
        feeling = try? c.decodeIfPresent(Feeling.self, forKey: .feeling)
        let text = try c.decode(String.self, forKey: .completedAt)
        guard let date = Entry.date(text) else { throw DecodingError.dataCorruptedError(forKey: .completedAt, in: c, debugDescription: text) }
        completedAt = date
    }
    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encodeIfPresent(trackId, forKey: .trackId)
        try c.encode(title, forKey: .title)
        try c.encode(pillar, forKey: .pillar)
        try c.encode(durationSec, forKey: .durationSec)
        try c.encode((completedAt + 0.0005).formatted(Entry.iso), forKey: .completedAt) // the format cuts, it does not round
        try c.encode(kind, forKey: .kind)
        try c.encodeIfPresent(feeling, forKey: .feeling)
    }
    static let iso = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
    static func date(_ text: String) -> Date? { (try? Date(text, strategy: iso)) ?? (try? Date(text, strategy: .iso8601)) }
}

nonisolated enum Ambience: String, Codable, CaseIterable, Sendable { case none, rain, ocean, hum }

nonisolated struct Settings: Codable, Equatable, Sendable {
    var pillar = Pillar.nsdr
    /// How long to rest, for the recordings and for the timer.
    var minutes = 10
    /// The timer has no end.
    var open = false
    var ambience = Ambience.none
    /// Minutes between the bells, 0 for none.
    var bellEvery = 0
    var closingBell = true
    /// nil follows the system.
    var dark: Bool?
    var wifiOnly = true
    /// Finished sessions also go to Apple Health. Optional, since settings kept before 2.1 do not have it.
    var health: Bool?
}

/// What the app remembers: all of it stays on this device.
@Observable final class Library {
    private(set) var history: [Entry]
    /// Latest first.
    private(set) var favorites: [String]
    @ObservationIgnored private var positions: [String: Double]
    var settings: Settings { didSet { if settings != oldValue { Stored.write(settings, "settings") } } }

    init() {
        history = Stored.read([Entry].self, "history") ?? []
        favorites = Stored.read([String].self, "favorites") ?? []
        positions = Stored.read([String: Double].self, "positions") ?? [:]
        settings = Stored.read(Settings.self, "settings") ?? Settings()
    }

    /// `rested`: how many seconds of it were really heard, for Apple Health.
    func log(_ entry: Entry, rested: Double? = nil) {
        history.insert(entry, at: 0)
        Stored.write(history, "history")
        let seconds = min(rested ?? entry.durationSec, entry.durationSec)
        if settings.health == true, seconds > 0 { Health.save(end: entry.completedAt, seconds: seconds) }
    }
    func rate(_ id: Entry.ID, _ feeling: Feeling?) {
        guard let i = history.firstIndex(where: { $0.id == id }) else { return }
        history[i].feeling = feeling
        Stored.write(history, "history")
    }
    func clear() {
        history = []
        Stored.write(history, "history")
    }

    func isFavorite(_ id: String) -> Bool { favorites.contains(id) }
    func toggleFavorite(_ id: String) {
        if let i = favorites.firstIndex(of: id) { favorites.remove(at: i) } else { favorites.insert(id, at: 0) }
        Stored.write(favorites, "favorites")
    }

    /// Where this recording picks up again, in seconds; 0 from the start.
    func position(_ session: Session) -> Double {
        let saved = positions[session.id] ?? 0
        return saved > 10 && saved < session.duration - 15 ? saved : 0
    }
    func keep(_ seconds: Double, _ id: String) {
        positions[id] = seconds > 0 ? seconds : nil
        Stored.write(positions, "positions")
    }

    /// Adds what 1.x had kept. True once it is safely on disk.
    func take(_ old: Old) -> Bool {
        let known = Set(history.map(\.id))
        history = (history + old.history.filter { !known.contains($0.id) }).sorted { $0.completedAt > $1.completedAt }
        positions.merge(old.positions) { now, _ in now }
        if let next = old.settings { settings = next }
        return Stored.write(history, "history") && Stored.write(positions, "positions") && Stored.write(settings, "settings")
    }
}

/// The week and the days in a row.
nonisolated enum Days {
    struct Day: Equatable { var date: Date, minutes: Double, isToday: Bool }

    /// Monday to Sunday.
    static func week(_ history: [Entry], now: Date = .now, calendar: Calendar = .current) -> [Day] {
        let today = calendar.startOfDay(for: now)
        let monday = calendar.date(byAdding: .day, value: -((calendar.component(.weekday, from: today) + 5) % 7), to: today)!
        var minutes: [Date: Double] = [:]
        for entry in history where entry.completedAt >= monday { minutes[calendar.startOfDay(for: entry.completedAt), default: 0] += entry.minutes }
        return (0..<7).map { i in
            let date = calendar.date(byAdding: .day, value: i, to: monday)!
            return Day(date: date, minutes: minutes[date] ?? 0, isToday: date == today)
        }
    }

    static func streak(_ history: [Entry], now: Date = .now, calendar: Calendar = .current) -> Int {
        let days = Set(history.map { calendar.startOfDay(for: $0.completedAt) })
        func before(_ day: Date) -> Date { calendar.date(byAdding: .day, value: -1, to: day)! }
        var day = calendar.startOfDay(for: now), n = 0
        if !days.contains(day) { day = before(day) }
        while days.contains(day) { (n, day) = (n + 1, before(day)) }
        return n
    }
}
