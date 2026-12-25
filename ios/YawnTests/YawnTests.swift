import AVFoundation
import HealthKit
import MediaPlayer
import SwiftUI
import XCTest
@testable import Yawn

@MainActor final class YawnTests: XCTestCase {
    // MARK: The catalogue

    private func session(_ id: String, _ minutes: Double, _ pillar: String = "nsdr", source: String = "yawn", more: String = "") -> String {
        """
        {"id":"\(id)","pillar":"\(pillar)","duration":\(minutes * 60),"source":"\(source)","voice":"Theo","audio":{"url":"https://useyawn.com/media/\(id).3f9a1c20.m4a","bytes":10,"sha256":"x"},"title":"\(Int(minutes))-Minute \(id)"\(more)}
        """
    }
    private func shelf(_ sessions: [String]) throws -> Shelf {
        Shelf(try XCTUnwrap(Shelf.read(Data(#"{"version":1,"sessions":[\#(sessions.joined(separator: ","))]}"#.utf8))))
    }

    func testWhatItDoesNotKnowIsSkipped() throws {
        let shelf = try shelf([
            session("a", 10, more: #","colour":"blue","chapters":[{"t":0,"label":"Arrive","mood":1}],"license":null"#),
            session("b", 10, "breathwork"), session("c", 10, source: "radio"), session("d", 10, more: #","version":2"#), #"{"id":"e"}"#, "7", session("a", 20),
        ])
        XCTAssertEqual(shelf.sessions.map(\.id), ["a"])
        XCTAssertEqual(shelf.sessions[0].chapters.map(\.label), ["Arrive"])
        XCTAssertEqual(shelf.sessions[0].rulerName, "a")
        XCTAssertNil(Shelf.read(Data(#"{"version":2,"sessions":[]}"#.utf8)))
        XCTAssertNil(Shelf.read(Data("<html>".utf8)))
    }

    func testNearestAndAnyNumberPerLength() throws {
        let many = (0..<10).map { session("ten\($0)", 10) } + [session("two", 2), session("thirty", 30), session("med", 11, "meditation")]
        let shelf = try shelf(many)
        XCTAssertEqual(shelf.nearest(.nsdr, 10).map(\.id), ["ten0", "ten1", "ten2", "ten3"])
        XCTAssertEqual(shelf.nearest(.nsdr, 1).first?.id, "two")
        XCTAssertEqual(shelf.nearest(.hypnosis, 10), [])
        XCTAssertEqual(shelf.section(.nsdr).last?.id, "thirty")
        XCTAssertEqual(Ruler.marks[shelf.lastMark], 30)
        XCTAssertEqual(Ruler.marks[Shelf([]).lastMark], 30)
    }

    func testBundledSnapshotAndResources() throws {
        XCTAssertGreaterThan(Shelf().sessions.count, 20)
        for language in Bundle.main.localizations where language != "Base" {
            let data = try Data(contentsOf: Bundle.main.bundleURL.appending(path: "catalogue/\(language).json"))
            XCTAssertNotNil(Shelf.read(data), language)
        }
        for name in ["rain.mp3", "ocean.mp3", "hum.mp3", "bell-soft.mp3", "bell-double.mp3", "wide.webp", "tall.webp", "plain.webp", "Sheet.msl", "OFL.txt"] {
            XCTAssertTrue(FileManager.default.fileExists(atPath: Bundle.main.bundleURL.appending(path: name).path), name)
        }
        XCTAssertNotNil(UIFont(name: "YawnSans", size: 17))
    }

    // MARK: The ruler and the timer

    func testRuler() {
        XCTAssertEqual(Ruler.minutes(at: 0), 1)
        XCTAssertEqual(Ruler.minutes(at: 5), 10)
        XCTAssertEqual(Ruler.minutes(at: 5.4), 12)
        XCTAssertEqual(Ruler.minutes(at: Double(Ruler.top)), 240)
        XCTAssertEqual(Ruler.minutes(at: 14.5) % 5, 0)
        for (i, mark) in Ruler.marks.enumerated() { XCTAssertEqual(Ruler.mark(of: Double(mark)), Double(i), accuracy: 1e-9) }
        XCTAssertEqual(Ruler.mark(of: 0.25), -0.75)
        XCTAssertEqual(Ruler.mark(of: 5999), Double(Ruler.top))
        XCTAssertEqual(Ruler.lines(12, row: 16, atLeast: 24), [0, 2, 4, 6, 8, 10, 12])
        XCTAssertEqual(Ruler.lines(6, row: 40, atLeast: 24), Array(0...6))
    }

    func testBellsForNinetyNineHours() {
        // Walk through the longest timer from bell to bell, waking up a little late each time, as the system does.
        let end = Double(99 * 60 + 59) * 60
        var at = 0.0, rung = 0, wakes = 0
        while at < end {
            guard let next = Sit.next(after: at, every: 5, duration: end) else { return XCTFail("no next event") }
            XCTAssertGreaterThan(next, at)
            at = next + (wakes % 3 == 0 ? 0 : 0.004)
            wakes += 1
            if at < end { rung += 1; XCTAssertEqual(Sit.bells(at, every: 5), rung) }
        }
        XCTAssertEqual(rung, 99 * 12 + 11)
        // The bell at the very end is the closing one, and an open-ended timer has only the bells.
        XCTAssertEqual(Sit.next(after: 1500, every: 10, duration: 1800), 1800)
        XCTAssertNil(Sit.next(after: 0, every: 0, duration: nil))
        XCTAssertEqual(Sit.next(after: 359_999, every: 60, duration: nil), 360_000)
    }

    func testTimerCountsPausesAndEnds() async throws {
        let library = Library()
        library.clear()
        library.settings = Settings()
        library.settings.minutes = 1
        let sit = Sit(library: library)
        sit.start()
        sit.setLeft(1.2)
        try await Task.sleep(for: .seconds(0.5))
        sit.pause()
        let left = sit.left
        XCTAssertEqual(left, 0.7, accuracy: 0.3)
        try await Task.sleep(for: .seconds(0.4))
        XCTAssertEqual(sit.left, left)
        sit.resume()
        try await Task.sleep(for: .seconds(1.2))
        XCTAssertEqual(sit.status, .finished)
        XCTAssertEqual(library.history.count, 1)
        sit.reset()
        // Open-ended: under a minute it leaves nothing behind.
        library.settings.open = true
        sit.start()
        XCTAssertNil(sit.duration)
        try await Task.sleep(for: .seconds(0.3))
        sit.end()
        XCTAssertEqual(sit.status, .idle)
        XCTAssertEqual(library.history.count, 1)
        library.settings = Settings()
        library.clear()
    }

    // MARK: Keeping

    func testPieces() {
        var pieces = Pieces()
        pieces.add(100..<200)
        pieces.add(0..<50)
        XCTAssertEqual(pieces.end(from: 0), 50)
        XCTAssertEqual(pieces.next(after: 50), 100)
        XCTAssertNil(pieces.end(from: 50))
        pieces.add(50..<100)
        XCTAssertEqual(pieces.ranges, [0..<200])
        XCTAssertTrue(pieces.isWhole(200))
        XCTAssertFalse(pieces.isWhole(201))
        pieces.add(300..<300)
        XCTAssertEqual(pieces.ranges.count, 1)
    }

    func testWhatOneLeftBehind() throws {
        let old = Old([
            "yawn.v1.history": #"[{"id":"1-a","trackId":"yawn-deep-rest-20","title":"20-Minute Deep Rest","pillar":"nsdr","durationSec":1200,"completedAt":"2026-12-20T21:14:03.512Z","kind":"guided","feeling":"great"},{"id":"broken"},{"id":"1-b","title":"Unguided meditation · 10 min","pillar":"meditation","durationSec":600,"completedAt":"2026-12-19T08:00:00Z","kind":"timer"}]"#,
            "yawn.v1.positions": #"{"yawn-nightfall-15":312.5,"x":0}"#,
            "yawn.v1.pillar": #""hypnosis""#, "yawn.v1.theme": #""dark""#,
            "yawn.v1.timer": #"{"settings":{"minutes":45,"ambient":"ocean","intervalBell":true,"intervalMinutes":15,"endBell":false},"session":{"status":"paused"}}"#,
            "other": "not json",
        ])
        XCTAssertEqual(old.history.map(\.id), ["1-a", "1-b"])
        XCTAssertEqual(old.history[0].feeling, .great)
        XCTAssertEqual(old.history[1].kind, .timer)
        XCTAssertEqual(old.positions, ["yawn-nightfall-15": 312.5])
        let settings = try XCTUnwrap(old.settings)
        XCTAssertEqual(settings, { var s = Settings(); s.pillar = .hypnosis; s.dark = true; s.minutes = 45; s.ambience = .ocean; s.bellEvery = 15; s.closingBell = false; return s }())
        XCTAssertNil(Old([:]).settings)
        // What was written is read back the same.
        let again = try JSONDecoder().decode([Entry].self, from: JSONEncoder().encode(old.history))
        XCTAssertEqual(again, old.history)
    }

    func testAppleHealth() throws {
        // Settings kept before there was this switch are read as they were, with it off.
        let old = #"{"pillar":"hypnosis","minutes":45,"open":true,"ambience":"rain","bellEvery":15,"closingBell":false,"dark":true,"wifiOnly":false}"#
        let settings = try JSONDecoder().decode(Settings.self, from: Data(old.utf8))
        XCTAssertEqual([settings.minutes, settings.bellEvery], [45, 15])
        XCTAssertFalse(settings.wifiOnly)
        XCTAssertNil(settings.health)
        XCTAssertNil(Settings().health)
        let sample = Health.sample(end: Date(timeIntervalSince1970: 1_000_600), seconds: 600)
        XCTAssertEqual(sample.categoryType, HKCategoryType(.mindfulSession))
        XCTAssertEqual(sample.startDate, Date(timeIntervalSince1970: 1_000_000))
        XCTAssertEqual(sample.endDate, Date(timeIntervalSince1970: 1_000_600))
        // Played, skipped ahead, skipped back.
        XCTAssertEqual(Player.heard(from: 10, to: 10.25, within: 0.26), 0.25)
        XCTAssertEqual(Player.heard(from: 10, to: 900, within: 0.25), 0.25)
        XCTAssertEqual(Player.heard(from: 900, to: 10, within: 0.25), 0)
    }

    func testWeekAndStreak() throws {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = try XCTUnwrap(TimeZone(identifier: "America/Vancouver"))
        let now = try XCTUnwrap(Entry.date("2026-12-23T20:00:00Z")) // a Wednesday
        func rest(_ date: String, _ minutes: Double) throws -> Entry { Entry(title: "x", pillar: .nsdr, durationSec: minutes * 60, completedAt: try XCTUnwrap(Entry.date(date)), kind: .guided) }
        let history = try [rest("2026-12-23T18:00:00Z", 10), rest("2026-12-22T18:00:00Z", 20), rest("2026-12-21T18:00:00Z", 5), rest("2026-12-21T19:00:00Z", 5), rest("2026-12-20T18:00:00Z", 60)]
        XCTAssertEqual(Days.week(history, now: now, calendar: calendar).map(\.minutes), [10, 20, 10, 0, 0, 0, 0])
        XCTAssertEqual(Days.streak(history, now: now, calendar: calendar), 4)
        XCTAssertEqual(Days.streak(Array(history.dropFirst()), now: now, calendar: calendar), 3)
        XCTAssertEqual(Days.streak([], now: now, calendar: calendar), 0)
    }

    // MARK: Words

    func testWords() {
        XCTAssertEqual(Words.clock(245), "4:05")
        XCTAssertEqual(Words.clock(3730), "1:02:10")
        XCTAssertEqual(Words.spoken(1), "1 minute")
        XCTAssertEqual(Words.spoken(10), "10 minutes")
        XCTAssertEqual(Words.spoken(120), "2 hours")
        XCTAssertEqual(say("unit.sessions", 1), "1 session")
        XCTAssertEqual(say("done.title", Words.spoken(10)), "That was 10 minutes")
        XCTAssertEqual(say("you.felt_latest", 1), "Your latest answer.")
        for mark in Ruler.marks { XCTAssertFalse(Words.length(mark).hasPrefix("length.")) }
    }

    func testFeedbackMail() throws {
        let mail = Feedback(platform: "iPhone", version: "2.0.0", build: "9", system: "iOS 27.2", device: "iPhone18,2", language: "en-CA")
        let url = mail.url.absoluteString
        XCTAssertTrue(url.hasPrefix("mailto:support@borodutch.com?subject=Yawn%20feedback%20%28iPhone%202.0.0%29&body=%0D%0A%0D%0A--%0D%0AApp%3A%20Yawn%20iPhone%202.0.0%20%289%29%0D%0A"), url)
        XCTAssertTrue(mail.text.hasPrefix("To: support@borodutch.com\nSubject: Yawn feedback (iPhone 2.0.0)\n"))
    }

    func testLights() {
        XCTAssertEqual(Light.at(6, dark: false), .morning)
        XCTAssertEqual(Light.at(16, dark: false), .day)
        XCTAssertEqual(Light.at(3, dark: false), .evening)
        XCTAssertEqual(Light.at(12, dark: true), .night)
    }

    /// A call, an alarm, headphones pulled out; and what the lock screen says meanwhile.
    func testInterruptionsAndTheLockScreen() {
        let model = Model.shared, minutes = model.library.settings.minutes
        func post(_ name: Notification.Name, _ info: [String: UInt]) { NotificationCenter.default.post(name: name, object: nil, userInfo: info) }
        func rate() -> Double? { MPNowPlayingInfoCenter.default().nowPlayingInfo?[MPNowPlayingInfoPropertyPlaybackRate] as? Double }
        defer { model.sit.reset(); model.library.settings.minutes = minutes }
        model.library.settings.minutes = 3
        model.library.settings.open = false
        model.sit.start()
        XCTAssertEqual(rate(), 1)
        XCTAssertEqual(MPNowPlayingInfoCenter.default().nowPlayingInfo?[MPMediaItemPropertyPlaybackDuration] as? Double, 180)
        let kind = AVAudioSessionInterruptionTypeKey, option = AVAudioSessionInterruptionOptionKey
        post(AVAudioSession.interruptionNotification, [kind: AVAudioSession.InterruptionType.began.rawValue])
        XCTAssertEqual(model.sit.status, .paused)
        XCTAssertEqual(MPNowPlayingInfoCenter.default().playbackState, .paused, "\(MPNowPlayingInfoCenter.default().nowPlayingInfo ?? [:])")
        XCTAssertNotNil(MPNowPlayingInfoCenter.default().nowPlayingInfo?[MPNowPlayingInfoPropertyElapsedPlaybackTime])
        post(AVAudioSession.interruptionNotification, [kind: AVAudioSession.InterruptionType.ended.rawValue, option: AVAudioSession.InterruptionOptions.shouldResume.rawValue])
        XCTAssertEqual(model.sit.status, .running)
        post(AVAudioSession.routeChangeNotification, [AVAudioSessionRouteChangeReasonKey: AVAudioSession.RouteChangeReason.newDeviceAvailable.rawValue])
        XCTAssertEqual(model.sit.status, .running)
        post(AVAudioSession.routeChangeNotification, [AVAudioSessionRouteChangeReasonKey: AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue])
        XCTAssertEqual(model.sit.status, .paused)
        // Paused by hand, it stays paused when a call ends.
        post(AVAudioSession.interruptionNotification, [kind: AVAudioSession.InterruptionType.began.rawValue])
        post(AVAudioSession.interruptionNotification, [kind: AVAudioSession.InterruptionType.ended.rawValue, option: AVAudioSession.InterruptionOptions.shouldResume.rawValue])
        XCTAssertEqual(model.sit.status, .paused)
        model.sit.reset()
        XCTAssertNil(MPNowPlayingInfoCenter.default().nowPlayingInfo)
    }

    /// The layout asks the same questions as src/bed/layout.ts, so it has to answer the same.
    func testLayout() {
        let phone = Layout(CGSize(width: 390, height: 844))
        XCTAssertEqual(phone.word.width, 31.5 * (390.0 - 40) / 31.5, accuracy: 0.01)
        XCTAssertEqual(phone.shape, .tall)
        let pad = Layout(CGSize(width: 1366, height: 1024))
        XCTAssertTrue(pad.side)
        XCTAssertEqual(pad.word.width, 860.58, accuracy: 0.01)
        XCTAssertTrue(Layout(CGSize(width: 951, height: 669)).side)
        XCTAssertFalse(Layout(CGSize(width: 669, height: 951)).side)
        // The clock column of an iPhone Duo narrows the top and nothing else; in Arabic the word starts beside it.
        let clock = EdgeInsets(top: 0, leading: 0, bottom: 34, trailing: 84), duo = Layout(CGSize(width: 951, height: 669), safe: clock)
        XCTAssertEqual(duo.pad, 56)
        XCTAssertEqual(duo.end, 84)
        XCTAssertGreaterThan(duo.word.height, 200)
        XCTAssertEqual(Layout(CGSize(width: 466, height: 678), safe: EdgeInsets(top: 0, leading: 84, bottom: 34, trailing: 0), mirrored: true).word.maxX, 466 - 84)
        XCTAssertTrue(Layout(CGSize(width: 956, height: 440)).low)
        let mirrored = Layout(CGSize(width: 1366, height: 1024), mirrored: true)
        XCTAssertEqual(mirrored.word.maxX, 1366 - 56, accuracy: 0.01)
    }
}
