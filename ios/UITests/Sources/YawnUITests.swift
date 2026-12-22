import XCTest

final class YawnUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "com.borodutch.yawn")

    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
    }

    private func button(beginningWith prefix: String) -> XCUIElement {
        app.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", prefix)).firstMatch
    }

    private func timeLabels() -> [String] {
        let predicate = NSPredicate(format: "label MATCHES %@", "^[0-9]+:[0-9][0-9]$")
        return app.staticTexts.matching(predicate).allElementsBoundByIndex.map { $0.label }
    }

    private func seconds(_ label: String) -> Int {
        let parts = label.split(separator: ":").compactMap { Int($0) }
        return parts.count == 2 ? parts[0] * 60 + parts[1] : 0
    }

    /// Hands off for a few seconds and the player hides its controls. The first tap only brings them back.
    private func wakePlayer() {
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.3, dy: 0.1)).tap()
        usleep(600_000)
    }

    func test01NavigationAndTimer() throws {
        XCTAssertTrue(button(beginningWith: "Play 10-Minute Reset, ").waitForExistence(timeout: 20))
        XCTAssertTrue(app.buttons["Send feedback…"].firstMatch.exists)
        for (section, names) in [
            ("Meditation", ["3-Minute Reset", "Mindfulness of the Breath"]),
            ("Hypnosis", ["Clear Focus", "2-Minute Reset", "Softening Stress", "Nightfall", "Hypnosis for Stress"]),
            ("NSDR", ["20-Minute Deep Rest", "Yoga Nidra"]),
        ] {
            app.links[section].firstMatch.tap()
            for name in names {
                XCTAssertTrue(button(beginningWith: "Play \(name)").waitForExistence(timeout: 5), "\(name) is not under \(section)")
            }
        }
        XCTAssertTrue(app.buttons["Play 10-Minute Reset, 10 minutes, read by Serena, an AI voice"].exists)

        app.links["Timer"].firstMatch.tap()
        // A previous run may have left a timer running or paused on the device.
        if app.buttons["End timer"].firstMatch.waitForExistence(timeout: 3) {
            app.buttons["End timer"].firstMatch.tap()
            sleep(1)
        }
        XCTAssertTrue(app.buttons["Begin 10-minute sit"].waitForExistence(timeout: 10))
        app.buttons["Begin 10-minute sit"].tap()
        let countdown = app.staticTexts.matching(NSPredicate(format: "label MATCHES '^9:5[0-9]$'")).firstMatch
        XCTAssertTrue(countdown.waitForExistence(timeout: 5), "timer countdown did not start")
        app.buttons["Add 5 minutes"].tap()
        let longer = app.staticTexts.matching(NSPredicate(format: "label MATCHES '^14:[0-9][0-9]$'")).firstMatch
        XCTAssertTrue(longer.waitForExistence(timeout: 5), "5 more minutes were not added")
        wakePlayer()
        app.buttons["End timer"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Begin 10-minute sit"].waitForExistence(timeout: 5))

        app.links["You"].firstMatch.tap()
        XCTAssertTrue(app.staticTexts["Settings"].waitForExistence(timeout: 10))
        app.buttons["Switch to dark theme"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Switch to light theme"].firstMatch.waitForExistence(timeout: 5))

        app.links["NSDR"].firstMatch.tap()
        XCTAssertTrue(button(beginningWith: "Play 10-Minute Reset, ").waitForExistence(timeout: 10))
        app.buttons["Switch to light theme"].firstMatch.tap()
    }

    func test02PlaybackSurvivesBackground() throws {
        let reset = button(beginningWith: "Play 10-Minute Reset, ")
        XCTAssertTrue(reset.waitForExistence(timeout: 20))
        reset.tap()
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForExistence(timeout: 15))

        let deadline = Date().addingTimeInterval(12)
        var advanced = false
        while Date() < deadline {
            sleep(1)
            if let first = timeLabels().first, seconds(first) >= 2 {
                advanced = true
                print("PLAYING_AT \(first)")
                break
            }
        }
        XCTAssertTrue(advanced, "audio did not start playing: \(timeLabels())")

        // Background the app and make sure the audio clock keeps running.
        let before = seconds(timeLabels().first ?? "0:00")
        XCUIDevice.shared.press(.home)
        sleep(4)
        app.activate()
        XCTAssertTrue(app.buttons["Pause"].firstMatch.waitForExistence(timeout: 10))
        let after = seconds(timeLabels().first ?? "0:00")
        print("BACKGROUND_TEST before=\(before) after=\(after)")
        XCTAssertGreaterThanOrEqual(after - before, 3, "audio did not keep playing in the background")

        // Pause, confirm the clock holds, resume, then close and use the mini player.
        wakePlayer()
        app.buttons["Pause"].firstMatch.tap()
        sleep(1)
        let pausedA = seconds(timeLabels().first ?? "0:00")
        sleep(2)
        let pausedB = seconds(timeLabels().first ?? "0:00")
        XCTAssertEqual(pausedA, pausedB, "clock moved while paused")

        app.buttons["Play"].firstMatch.tap()
        sleep(2)
        let resumed = seconds(timeLabels().first ?? "0:00")
        XCTAssertGreaterThanOrEqual(resumed, pausedB, "audio did not resume")

        wakePlayer()
        app.buttons["Close player"].firstMatch.tap()
        XCTAssertTrue(button(beginningWith: "Open player: 10-Minute Reset").waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Pause"].firstMatch.exists)
        app.buttons["Pause"].firstMatch.tap()
        XCTAssertTrue(app.buttons["Play"].firstMatch.waitForExistence(timeout: 5))
        // Now the mini player offers Play and Close; close it.
        app.buttons["Close player"].firstMatch.tap()
        XCTAssertTrue(button(beginningWith: "Play 10-Minute Reset").waitForExistence(timeout: 5))
        XCTAssertFalse(button(beginningWith: "Open player: ").exists)
    }
}
