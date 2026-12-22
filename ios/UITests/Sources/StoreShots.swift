import XCTest

/// Captures App Store screenshots at native simulator resolution. Run on a fresh
/// install with the status bar overridden (see scripts/ios-store-shots.sh).
final class StoreShots: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.borodutch.yawn")

    private func save(_ name: String) {
        let shot = XCUIScreen.main.screenshot()
        let dir = ProcessInfo.processInfo.environment["SHOTS_DIR"] ?? "/tmp/yawn-shots"
        let url = URL(fileURLWithPath: dir).appendingPathComponent(name)
        try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        do {
            try shot.pngRepresentation.write(to: url)
        } catch {
            XCTFail("could not write \(url.path): \(error)")
        }
        let attachment = XCTAttachment(screenshot: shot)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    /// The recordings of a section are listed further down its page.
    private func row(_ name: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", "Play \(name), ")).firstMatch
    }

    func testStoreShots() throws {
        continueAfterFailure = false
        app.launch()
        XCTAssertTrue(row("10-Minute Reset").waitForExistence(timeout: 25))
        sleep(3)
        save("01-today.png")

        app.links["Meditation"].firstMatch.tap()
        sleep(2)
        save("02-meditation.png")

        app.links["NSDR"].firstMatch.tap()
        row("10-Minute Reset").tap()
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForExistence(timeout: 15))
        sleep(2)
        save("03-player.png")
        app.buttons["Pause"].firstMatch.tap()
        sleep(1)
        app.buttons["Close player"].firstMatch.tap()
        if app.buttons["Close player"].firstMatch.waitForExistence(timeout: 2) {
            app.buttons["Close player"].firstMatch.tap()
        }

        app.links["Hypnosis"].firstMatch.tap()
        sleep(2)
        save("04-hypnosis.png")

        app.links["Timer"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Begin 10-minute sit"].waitForExistence(timeout: 10))
        sleep(2)
        save("05-timer.png")
    }
}
