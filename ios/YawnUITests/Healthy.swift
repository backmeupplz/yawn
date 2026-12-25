import XCTest

/// The Apple Health switch against the real question iOS asks. It asks once per install, so the app is removed before each run:
///   xcrun simctl uninstall <udid> com.borodutch.yawn
///   TEST_RUNNER_HEALTH=allow (or deny) xcodebuild … -only-testing:YawnUITests/Healthy test-without-building
/// Allowed, it leaves one timer and one recording in the Health app: Browse → Mental Wellbeing → Mindful Minutes.
@MainActor final class Healthy: XCTestCase {
    private lazy var app = XCUIApplication()
    private let answer = ProcessInfo.processInfo.environment["HEALTH"] ?? ""

    private func start(_ more: [String]) {
        app.terminate()
        app.launchArguments = ["-nomail", "1", "-dark", "0"] + more
        if let base = ProcessInfo.processInfo.environment["BASE"] { app.launchArguments += ["-base", base] }
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60))
    }
    /// The switch itself, scrolled to.
    private func toggle() -> XCUIElement {
        let toggle = app.switches["health"].firstMatch
        XCTAssertTrue(toggle.waitForExistence(timeout: 30))
        for _ in 0..<12 where !toggle.isHittable { app.windows.firstMatch.swipeUp(velocity: .slow) }
        sleep(1)
        return toggle
    }
    private func says(_ element: XCUIElement, _ value: String) -> Bool {
        XCTWaiter().wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", value), object: element)], timeout: 10) == .completed
    }

    func testSwitch() throws {
        try XCTSkipUnless(["allow", "deny"].contains(answer), "only when asked for")
        skipAnimationIdleWait()
        // Off: nothing is asked for, not even when a session ends.
        start(["-fresh", "1", "-sit", "60", "-sitleft", "2"])
        XCTAssertTrue(app.buttons["done"].waitForExistence(timeout: 30))
        let all = app.cells["UIA.Health.AuthSheet.AllCategoryButton"].firstMatch
        XCTAssertFalse(all.waitForExistence(timeout: 3))

        start(["-page", "you"])
        XCTAssertTrue(says(toggle(), "0"))
        toggle().coordinate(withNormalizedOffset: CGVector(dx: 0.94, dy: 0.5)).tap()
        XCTAssertTrue(all.waitForExistence(timeout: 20))
        if answer == "deny" {
            app.buttons["UIA.Health.DoNotAllow.Button"].firstMatch.tap()
            XCTAssertTrue(app.alerts.firstMatch.waitForExistence(timeout: 5))
            sleep(1)
            app.alerts.buttons.firstMatch.tap() // iOS says where to change it later
            XCTAssertTrue(app.buttons["toast"].waitForExistence(timeout: 10))
            XCTAssertTrue(says(toggle(), "0"))
        } else {
            all.tap()
            app.buttons["UIA.Health.Allow.Button"].firstMatch.tap()
            XCTAssertTrue(says(toggle(), "1"))
        }
        // It is remembered, and a session ends as it always did.
        start(["-sit", "120", "-sitleft", "2"])
        XCTAssertTrue(app.buttons["done"].waitForExistence(timeout: 30))
        start(["-play", "yawn-ten-minute-reset-10", "-at", "597"])
        XCTAssertTrue(app.buttons["done"].waitForExistence(timeout: 60))
        start(["-page", "you"])
        XCTAssertTrue(says(toggle(), answer == "allow" ? "1" : "0"))
    }
}
