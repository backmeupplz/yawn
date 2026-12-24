import XCTest

/// What hands do: pull the sheet, hold a recording, swipe the player away, and on an iPad, press keys.
@MainActor final class Hands: XCTestCase {
    private lazy var app = XCUIApplication()

    private func start(_ more: [String]) {
        app.terminate()
        app.launchArguments = ["-fresh", "1", "-base", ProcessInfo.processInfo.environment["BASE"] ?? "http://localhost:8123", "-nomail", "1", "-dark", "0"] + more
        app.launch()
        XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 30))
    }
    private func held(_ element: XCUIElement, _ value: String) -> Bool {
        XCTWaiter().wait(for: [XCTNSPredicateExpectation(predicate: NSPredicate(format: "value == %@", value), object: element)], timeout: 5) == .completed
    }

    func testPullHoldAndSwipe() {
        skipAnimationIdleWait()
        start(["-page", "nsdr", "-minutes", "10"])
        let grip = app.otherElements["grip"].firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 30))
        XCTAssertTrue(held(grip, "10 minutes"))
        // Up to the top of the ruler, which is where the longest recording is, and down to one minute.
        let hand = grip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45))
        hand.press(forDuration: 0.05, thenDragTo: hand.withOffset(CGVector(dx: 0, dy: -900)))
        XCTAssertTrue(held(grip, "30 minutes"), "pulled up: \(grip.value ?? "")")
        let again = grip.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45))
        again.press(forDuration: 0.05, thenDragTo: again.withOffset(CGVector(dx: 0, dy: 900)))
        XCTAssertTrue(held(grip, "1 minute"), "pulled down: \(grip.value ?? "")")

        // Held, a recording says what can be done with it.
        app.buttons.matching(identifier: "near").firstMatch.press(forDuration: 1)
        let love = app.buttons["Add to favorites"].firstMatch
        XCTAssertTrue(love.waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Download"].exists)
        love.tap()
        sleep(1)

        // Without a mail app, feedback goes to the clipboard and says so.
        app.buttons["feedback"].firstMatch.tap()
        XCTAssertTrue(app.buttons["toast"].waitForExistence(timeout: 5))

        // Swiped down, the player goes and the sound stays.
        app.buttons["start"].firstMatch.tap()
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 10))
        let sheet = app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35))
        sheet.press(forDuration: 0.05, thenDragTo: sheet.withOffset(CGVector(dx: 0, dy: 320)))
        XCTAssertTrue(app.buttons["mini"].waitForExistence(timeout: 5))
        XCTAssertEqual(app.buttons["mini-play"].label, "Pause")
        app.buttons["mini-close"].tap()
        XCTAssertTrue(app.buttons["mini"].waitForNonExistence(timeout: 5))
    }

    func testKeys() throws {
        try XCTSkipUnless(UIDevice.current.userInterfaceIdiom == .pad, "keys are for an iPad")
        skipAnimationIdleWait()
        start(["-page", "nsdr", "-minutes", "10"])
        let grip = app.otherElements["grip"].firstMatch
        XCTAssertTrue(grip.waitForExistence(timeout: 30))
        sleep(5)
        app.typeKey("3", modifierFlags: .command)
        app.typeKey("1", modifierFlags: .command)
        sleep(1)
        app.typeKey("+", modifierFlags: .command)
        XCTAssertTrue(held(grip, "15 minutes"), "Command-Plus: \(grip.value ?? "")")
        app.typeKey("4", modifierFlags: .command)
        XCTAssertTrue(app.buttons["custom"].waitForExistence(timeout: 5), "Command-4 did not open the timer")
        app.typeKey(" ", modifierFlags: [])
        XCTAssertTrue(app.buttons["end"].waitForExistence(timeout: 5), "Space did not start the timer")
        app.typeKey(" ", modifierFlags: [])
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 5))
        XCTAssertEqual(app.buttons["play"].label, "Play", "Space did not pause")
        app.typeKey(" ", modifierFlags: [])
        sleep(6) // the controls have gone by now
        app.typeKey(.escape, modifierFlags: [])
        // The simulator does not always hand Escape on; Command-Period is the same key to the system.
        if !app.buttons["mini"].waitForExistence(timeout: 5) { app.typeKey(".", modifierFlags: .command) }
        XCTAssertTrue(app.buttons["mini"].waitForExistence(timeout: 5), "Escape did not close the player")

        start(["-play", "yawn-ten-minute-reset-10", "-at", "200"])
        XCTAssertTrue(app.staticTexts["passed"].waitForExistence(timeout: 20))
        sleep(7)
        app.typeKey(.rightArrow, modifierFlags: [])
        app.typeKey(.rightArrow, modifierFlags: [])
        sleep(1)
        XCTAssertGreaterThan(app.staticTexts["passed"].label, "3:45", "the arrows did not skip")
    }
}
