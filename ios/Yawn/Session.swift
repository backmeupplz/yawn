import Foundation

nonisolated enum Pillar: String, Codable, CaseIterable, Sendable {
    case nsdr, meditation, hypnosis
}

/// One recording, as the catalogue describes it (SPEC.md). What a client does not know is ignored; what it cannot use is skipped.
nonisolated struct Session: Codable, Identifiable, Equatable, Sendable {
    enum Source: String, Codable, Sendable { case yawn, open }
    struct Audio: Codable, Equatable, Sendable {
        var url: URL
        var bytes: Int64
        var sha256: String
        /// The name carries the file's hash, so it is the name on this device too.
        var file: String { url.lastPathComponent }
    }
    struct Chapter: Codable, Equatable, Sendable {
        var t: Double
        var label: String
    }
    struct License: Codable, Equatable, Sendable {
        var name: String
        var url: String
        var author: String
        var sourceName: String
        var sourceUrl: String
        var modifications: String?
    }

    var id: String
    var pillar: Pillar
    var duration: Double
    var sleep: Bool
    var source: Source
    var voice: String
    var ai: Bool
    var language: String
    var audio: Audio
    var title: String
    var short: String
    var hook: String
    var description: String
    var when: String
    var chapters: [Chapter]
    var license: License?
    var note: String?

    private enum CodingKeys: String, CodingKey {
        case id, pillar, duration, sleep, source, voice, ai, language, audio, title, short, hook, description, when, chapters, license, note, version
    }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func text(_ key: CodingKeys) -> String { (try? c.decodeIfPresent(String.self, forKey: key)) ?? "" }
        if let version = try? c.decodeIfPresent(Int.self, forKey: .version), version != 1 {
            throw DecodingError.dataCorruptedError(forKey: .version, in: c, debugDescription: "a later version")
        }
        id = try c.decode(String.self, forKey: .id)
        pillar = try c.decode(Pillar.self, forKey: .pillar)
        source = try c.decode(Source.self, forKey: .source)
        duration = try c.decode(Double.self, forKey: .duration)
        audio = try c.decode(Audio.self, forKey: .audio)
        guard !id.isEmpty, duration > 0, audio.bytes > 0, audio.file.contains("."), !audio.file.hasPrefix(".") else {
            throw DecodingError.dataCorruptedError(forKey: .audio, in: c, debugDescription: "nothing to play")
        }
        sleep = (try? c.decodeIfPresent(Bool.self, forKey: .sleep)) ?? false
        ai = (try? c.decodeIfPresent(Bool.self, forKey: .ai)) ?? (source == .yawn)
        voice = text(.voice)
        language = (try? c.decodeIfPresent(String.self, forKey: .language)) ?? "en"
        title = try c.decode(String.self, forKey: .title)
        short = text(.short).isEmpty ? title : text(.short)
        hook = text(.hook)
        description = text(.description)
        when = text(.when)
        let length = duration
        chapters = ((try? c.decodeIfPresent([Chapter].self, forKey: .chapters)) ?? []).filter { $0.t < length }
        license = try? c.decodeIfPresent(License.self, forKey: .license)
        note = try? c.decodeIfPresent(String.self, forKey: .note)
    }

    func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(pillar, forKey: .pillar)
        try c.encode(duration, forKey: .duration)
        try c.encode(sleep, forKey: .sleep)
        try c.encode(source, forKey: .source)
        try c.encode(voice, forKey: .voice)
        try c.encode(ai, forKey: .ai)
        try c.encode(language, forKey: .language)
        try c.encode(audio, forKey: .audio)
        try c.encode(title, forKey: .title)
        try c.encode(short, forKey: .short)
        try c.encode(hook, forKey: .hook)
        try c.encode(description, forKey: .description)
        try c.encode(when, forKey: .when)
        try c.encode(chapters, forKey: .chapters)
        try c.encodeIfPresent(license, forKey: .license)
        try c.encodeIfPresent(note, forKey: .note)
    }

    var minutes: Int { minutesOf(duration) }
    /// The name next to its minutes on a ruler or a list, where "10-Minute Reset" would say 10 twice.
    var rulerName: String {
        let name = short.replacing(#/^\d+-Min(ute)? /#, with: "")
        return name.isEmpty ? short : name
    }
}

nonisolated func minutesOf(_ seconds: Double) -> Int { max(1, Int((seconds / 60).rounded())) }

nonisolated struct Catalogue: Decodable, Sendable {
    var sessions: [Session]

    private struct Maybe: Decodable {
        var session: Session?
        init(from decoder: Decoder) throws { session = try? Session(from: decoder) }
    }
    private enum CodingKeys: String, CodingKey { case version, sessions }

    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        guard try c.decode(Int.self, forKey: .version) == 1 else {
            throw DecodingError.dataCorruptedError(forKey: .version, in: c, debugDescription: "a later version")
        }
        var seen = Set<String>()
        sessions = try c.decode([Maybe].self, forKey: .sessions).compactMap(\.session).filter { seen.insert($0.id).inserted }
    }
}

/// The sessions: the snapshot in the app, or the later copy from useyawn.com once there is one.
@Observable final class Shelf {
    private(set) var sessions: [Session] = []
    private var byId: [String: Session] = [:]
    private var byLength: [Session] = []
    @ObservationIgnored private var asking = false

    /// The debug build can read another server: `-base http://localhost:8123`.
    nonisolated static let home = "https://useyawn.com"
    nonisolated static let base: String = {
        #if DEBUG
        UserDefaults.standard.string(forKey: "base") ?? home
        #else
        home
        #endif
    }()
    nonisolated static func address(_ url: URL) -> URL {
        base == home ? url : URL(string: url.absoluteString.replacingOccurrences(of: home, with: base)) ?? url
    }

    /// The language the app itself is shown in.
    static var language: String { Bundle.main.preferredLocalizations.first ?? "en" }
    private static let every: TimeInterval = 6 * 3600

    private struct Copy: Codable {
        var language: String
        var build: String
        var etag: String?
        var checked: Date
    }
    private var copy = Stored.read(Copy.self, "catalogue-copy")

    init() {
        let fresh = copy.flatMap { copy in
            // An update of the app brings its own, newer snapshot.
            copy.language == Self.language && copy.build == Release.build ? try? Data(contentsOf: Stored.url("catalogue")) : nil
        }
        if let fresh, let found = Self.read(fresh) { put(found) } else {
            copy = nil
            let snapshot = ["\(Self.language).json", "en.json"].lazy.compactMap { try? Data(contentsOf: Bundle.main.bundleURL.appending(path: "catalogue/\($0)")) }.first
            put(snapshot.flatMap(Self.read) ?? [])
        }
    }

    init(_ sessions: [Session]) { put(sessions) }

    static func read(_ data: Data) -> [Session]? {
        guard let found = try? JSONDecoder().decode(Catalogue.self, from: data).sessions, !found.isEmpty else { return nil }
        return found
    }

    private func put(_ next: [Session]) {
        sessions = next
        byId = Dictionary(uniqueKeysWithValues: next.map { ($0.id, $0) })
        byLength = next.enumerated().sorted { ($0.element.duration, $0.offset) < ($1.element.duration, $1.offset) }.map(\.element)
    }

    subscript(id: String?) -> Session? { id.flatMap { byId[$0] } }

    func section(_ pillar: Pillar) -> [Session] { byLength.filter { $0.pillar == pillar } }

    /// The recordings of one kind closest to a length, closest first.
    func nearest(_ pillar: Pillar, _ minutes: Int) -> [Session] {
        func off(_ s: Session) -> Double { abs(s.duration - Double(minutes) * 60) }
        return Array(section(pillar).enumerated().sorted { (off($0.element), $0.offset) < (off($1.element), $1.offset) }.map(\.element).prefix(4))
    }

    /// The last mark of the ruler that a recording reaches.
    var lastMark: Int {
        let longest = byLength.last?.minutes ?? 30
        return max(Ruler.marks.lastIndex { $0 <= longest } ?? 0, 2)
    }

    /// Asks useyawn.com for a newer list, at most every 6 hours, and says nothing about it.
    func refresh() async {
        if let copy, copy.checked.timeIntervalSinceNow > -Self.every, copy.checked <= .now { return }
        guard !asking, let url = URL(string: "\(Self.base)/catalogue/v1/\(Self.language).json") else { return }
        asking = true
        defer { asking = false }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20)
        if let etag = copy?.etag { request.setValue(etag, forHTTPHeaderField: "If-None-Match") }
        guard let (data, response) = try? await URLSession.shared.data(for: request), let http = response as? HTTPURLResponse else { return }
        if http.statusCode == 304 { copy?.checked = .now } else {
            guard http.statusCode == 200, let found = Self.read(data) else { return }
            Stored.write(data, "catalogue")
            copy = Copy(language: Self.language, build: Release.build, etag: http.value(forHTTPHeaderField: "ETag"), checked: .now)
            put(found)
        }
        if let copy { Stored.write(copy, "catalogue-copy") }
    }
}

/// Small files in Application Support.
nonisolated enum Stored {
    static let folder: URL = {
        let url = URL.applicationSupportDirectory.appending(path: "Yawn", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }()
    static func url(_ name: String) -> URL { folder.appending(path: "\(name).json") }
    static func read<T: Decodable>(_: T.Type, _ name: String) -> T? {
        (try? Data(contentsOf: url(name))).flatMap { try? JSONDecoder().decode(T.self, from: $0) }
    }
    @discardableResult static func write(_ data: Data, _ name: String) -> Bool {
        // Readable while the phone is locked: the timer and the player go on there.
        (try? data.write(to: url(name), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }
    @discardableResult static func write<T: Encodable>(_ value: T, _ name: String) -> Bool {
        guard let data = try? JSONEncoder().encode(value) else { return false }
        return write(data, name)
    }
}

/// What the app says about itself.
nonisolated enum Release {
    static let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""
    static let build = "\(version) (\(Bundle.main.infoDictionary?["CFBundleVersion"] as? String ?? ""))"
}
