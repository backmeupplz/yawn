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

    func testStoreShots() throws {
        continueAfterFailure = false
        app.launch()
        XCTAssertTrue(app.staticTexts["Today"].waitForExistence(timeout: 25))
        sleep(2)
        save("01-today.png")

        app.buttons["NSDR"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Play 10-Minute Reset"].waitForExistence(timeout: 10))
        sleep(1)
        save("02-nsdr.png")

        app.buttons["Play 10-Minute Reset"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForExistence(timeout: 15))
        sleep(3)
        save("03-player.png")
        app.buttons["Pause"].firstMatch.tap()
        sleep(1)
        app.buttons["Close player"].firstMatch.tap()
        if app.buttons["Close player"].firstMatch.waitForExistence(timeout: 2) {
            app.buttons["Close player"].firstMatch.tap()
        }

        app.buttons["Hypnosis"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Clear Focus"].waitForExistence(timeout: 10))
        sleep(1)
        save("04-hypnosis.png")

        app.buttons["Meditate"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Timer"].firstMatch.waitForExistence(timeout: 10))
        app.buttons["Timer"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Begin 10-minute sit"].waitForExistence(timeout: 10))
        sleep(1)
        save("05-timer.png")
    }
}
