import XCTest

/// iPhone Duo: folds and unfolds for real while a recording plays, and checks that the page, the place on it, the open player and
/// the sound survive. Needs the folded "iPhone Duo" simulator and the hinge bridge of github.com/tosbaha/duo-fold-control on the
/// Mac (ios/walk.sh starts it when DUO is set); skipped without them.
@MainActor final class Fold: XCTestCase {
    private lazy var app = XCUIApplication()
    private let env = ProcessInfo.processInfo.environment

    private func hinge(_ state: String, line: UInt = #line) {
        let url = URL(string: "http://127.0.0.1:8765/hinge?state=\(state)&udid=\(env["SIMULATOR_UDID"] ?? "booted")")!
        let done = expectation(description: "hinge")
        URLSession.shared.dataTask(with: url) { _, _, _ in done.fulfill() }.resume()
        wait(for: [done], timeout: 40)
        sleep(4) // the move between the displays is animated
        let w = app.windows.firstMatch.frame.width
        XCTAssert(state == "closed" ? w < 600 : w > 600, "the window is \(w) pt wide after \(state)", line: line)
    }
    private func shot(_ name: String) {
        guard let out = env["OUT"] else { return }
        try? litScreen().write(to: URL(filePath: "\(out)/fold-\(name).png"))
    }
    private var passed: Int {
        let parts = app.staticTexts["passed"].label.split(separator: ":").compactMap { Int($0) }
        return parts.reduce(0) { $0 * 60 + $1 }
    }

    func testFoldingKeepsEverything() throws {
        continueAfterFailure = true
        var bridge = false
        let ping = expectation(description: "ping")
        URLSession.shared.dataTask(with: URL(string: "http://127.0.0.1:8765/ping")!) { @Sendable _, r, _ in if r != nil { ping.fulfill() } }.resume()
        bridge = XCTWaiter().wait(for: [ping], timeout: 5) == .completed
        try XCTSkipUnless(bridge, "the hinge bridge is not running")
        skipAnimationIdleWait()
        app.launchArguments = ["-fresh", "1", "-base", env["BASE"] ?? "http://localhost:8123", "-dark", "0", "-page", "meditation", "-play", "yawn-ten-minute-reset-10", "-at", "200", "-lie", "0"]
        app.launch()
        try XCTSkipUnless(app.windows.firstMatch.frame.width < 600, "not a folded iPhone Duo")
        XCTAssertTrue(app.buttons["mini"].waitForExistence(timeout: 30))

        // The page and the place on it.
        let row = app.buttons.matching(identifier: "session").element(boundBy: 4)
        for _ in 0..<10 where !row.isHittable { app.swipeUp(velocity: .slow) }
        XCTAssertTrue(row.isHittable)
        shot("1-list-closed")
        hinge("flat")
        XCTAssertTrue(app.buttons["mini"].exists, "unfolding put the small player away")
        XCTAssertTrue(app.windows.firstMatch.frame.insetBy(dx: 0, dy: -200).intersects(row.frame), "unfolding lost the place on the page: \(row.frame)")
        shot("2-list-flat")
        hinge("closed")
        XCTAssertTrue(app.windows.firstMatch.frame.insetBy(dx: 0, dy: -200).intersects(row.frame), "folding lost the place on the page: \(row.frame)")

        // The player and the sound.
        app.buttons["mini"].tap()
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 10))
        let title = app.staticTexts["title"].label
        var before = passed
        XCTAssertGreaterThan(before, 199)
        for state in ["flat", "half", "closed"] {
            hinge(state)
            app.coordinate(withNormalizedOffset: CGVector(dx: 0.97, dy: 0.3)).tap()
            sleep(1)
            XCTAssertTrue(app.buttons["play"].exists, "\(state) closed the player")
            XCTAssertEqual(app.staticTexts["title"].label, title)
            XCTAssertEqual(app.buttons["play"].label, "Pause", "\(state) stopped the sound")
            XCTAssertGreaterThan(passed, before, "\(state) stopped the clock")
            before = passed
            shot("3-player-\(state)")
        }
    }
}
