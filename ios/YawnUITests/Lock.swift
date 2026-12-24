import XCTest

@MainActor final class Lock: XCTestCase {
    /// Locks the simulator, so that a timer can be watched for hours (README.md has the recipe).
    func testLock() throws {
        try XCTSkipUnless(ProcessInfo.processInfo.environment["LOCK"] == "1", "only when asked for")
        XCUIDevice.shared.press(.home)
        sleep(2)
        let lock = NSSelectorFromString("pressLockButton")
        try XCTSkipUnless(XCUIDevice.shared.responds(to: lock), "no lock button")
        XCUIDevice.shared.perform(lock)
        sleep(2)
    }

}

extension XCUIApplication {
    /// Makes the window of an iPad this wide, by its corner. "Windowed Apps" must be on in Multitasking & Gestures, as it is on a new iPad.
    @MainActor func resize(to width: Double) {
        let window = windows.firstMatch.frame
        guard abs(window.width - width) > 40 else { return }
        let corner = windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 1, dy: 1)).withOffset(CGVector(dx: -4, dy: -4))
        corner.press(forDuration: 0.3, thenDragTo: corner.withOffset(CGVector(dx: width - window.width, dy: -60)), withVelocity: .slow, thenHoldForDuration: 0.5)
        sleep(3)
        XCTAssertEqual(windows.firstMatch.frame.width, width, accuracy: 40)
    }
}
