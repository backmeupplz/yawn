import XCTest

/// Walks through the whole app on whatever device it runs on, at the usual and at the largest text size, and checks on every
/// screen that nothing is cut off, off the screen, or lies on anything else. ios/walk.sh runs it on every kind of screen.
///   TEST_RUNNER_BASE   server with the catalogue and the recordings (ios/serve.mjs), default http://localhost:8123
///   TEST_RUNNER_OUT    folder for a screenshot of each step
///   TEST_RUNNER_NAME   what to call this device in their names
///   TEST_RUNNER_SIDE   1 turns the device on its side
///   TEST_RUNNER_WIDTH  makes the window of an iPad this wide
///   TEST_RUNNER_LANG_CODE   another language than English; the names of buttons are never asked for
@MainActor final class Walk: XCTestCase {
    private let env = ProcessInfo.processInfo.environment
    private lazy var app = XCUIApplication()
    private var shotName = ""

    func testUsualText() throws { try walk("UICTContentSizeCategoryL", "usual") }
    func testLargestText() throws { try walk("UICTContentSizeCategoryAccessibilityXXXL", "largest") }

    private func start(_ text: String, _ more: [String]) {
        app.terminate()
        if env["WIDTH"]?.isEmpty == false { sleep(3) } // until iPadOS has noted the size of the window
        app.launchArguments = ["-UIPreferredContentSizeCategoryName", text, "-base", env["BASE"] ?? "http://localhost:8123", "-nomail", "1", "-dark", env["DARK"] ?? "0"] + more
        if let lang = env["LANG_CODE"] { app.launchArguments += ["-AppleLanguages", "(\(lang))", "-AppleLocale", lang] }
        app.launch()
        XCTAssertTrue(app.wait(for: .runningForeground, timeout: 60))
        if let width = env["WIDTH"].flatMap(Double.init) {
            XCTAssertTrue(app.windows.firstMatch.waitForExistence(timeout: 20))
            app.resize(to: width)
        }
    }

    private func walk(_ text: String, _ name: String) throws {
        continueAfterFailure = true
        skipAnimationIdleWait()
        let side = env["SIDE"] == "1"
        XCUIDevice.shared.orientation = side ? .landscapeLeft : .portrait
        addTeardownBlock { @MainActor in XCUIDevice.shared.orientation = .portrait }
        shotName = "\(env["NAME"] ?? "device")\(side ? "-side" : "")-\(name)"
        let long = "open-hypnosis-for-stress" // the longest title with the longest name of a reader

        // Home and its list.
        start(text, ["-fresh", "1", "-page", "nsdr", "-minutes", "10", "-loved", "\(long),yawn-ten-minute-reset-10"])
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 30))
        sleep(3)
        check("1-home")
        app.windows.firstMatch.swipeUp(velocity: .slow)
        sleep(1)
        check("2-about")
        let last = app.buttons.matching(identifier: "session").allElementsBoundByIndex.last
        for _ in 0..<30 where last?.isHittable == false { app.windows.firstMatch.swipeUp(velocity: .fast) }
        XCTAssertTrue(last?.isHittable == true, "the last recording of the list cannot be reached")
        sleep(1)
        check("3-list")

        // The player, playing and paused, then the end of the session.
        start(text, ["-play", long])
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 20))
        sleep(2)
        wake()
        check("4-player", fixed: true)
        start(text, ["-play", "yawn-ten-minute-reset-10", "-at", "300"])
        XCTAssertTrue(app.buttons["play"].waitForExistence(timeout: 20))
        sleep(3)
        wake()
        app.buttons["play"].tap()
        sleep(1)
        check("5-paused", fixed: true)
        start(text, ["-play", "yawn-ten-minute-reset-10", "-at", "597"])
        XCTAssertTrue(app.buttons["done"].waitForExistence(timeout: 40), "the session did not end")
        sleep(3)
        check("6-end", fixed: true)
        app.buttons["feel.great"].tap()
        sleep(1)
        XCTAssertTrue(app.buttons["feel.great"].isSelected)
        check("7-said", fixed: true)
        app.buttons["done"].tap()
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 10))

        // The timer: its page, running with and without an end, and the small player.
        start(text, ["-page", "timer", "-minutes", "20", "-bell", "15", "-ambience", "hum"])
        XCTAssertTrue(app.buttons["start"].waitForExistence(timeout: 20))
        sleep(2)
        check("8-timer")
        reach(app.buttons["custom"]).tap()
        XCTAssertTrue(app.buttons["set"].waitForExistence(timeout: 10))
        sleep(1)
        shot("9-length")
        app.buttons["set"].tap()
        sleep(1)
        reach(app.buttons["start"]).tap()
        XCTAssertTrue(app.buttons["end"].waitForExistence(timeout: 10))
        sleep(2)
        wake()
        check("10-timer-running", fixed: true)
        wake()
        app.buttons["close"].tap()
        XCTAssertTrue(app.buttons["mini"].waitForExistence(timeout: 10))
        sleep(2)
        check("11-mini")
        start(text, ["-page", "timer", "-sit", "open"])
        XCTAssertTrue(app.buttons["end"].waitForExistence(timeout: 10))
        sleep(2)
        wake()
        check("12-timer-open", fixed: true)

        // You, empty and full.
        start(text, ["-fresh", "1", "-page", "you"])
        sleep(3)
        check("13-you-empty")
        XCTAssertTrue(reach(app.switches["health"]).isHittable, "the Apple Health switch cannot be reached")
        sleep(1)
        check("13-you-settings")
        start(text, ["-fresh", "1", "-page", "you", "-week", "1", "-loved", "\(long),yawn-ten-minute-reset-10,yawn-one-minute-pause", "-get", "yawn-one-minute-pause,yawn-two-minute-reset"])
        sleep(5)
        check("14-you")
        for i in 15...19 {
            app.windows.firstMatch.swipeUp(velocity: .slow)
            sleep(1)
            check("\(i)-you")
        }
        start(text, ["-page", "credits"])
        sleep(2)
        check("20-credits")
    }

    /// A tap on the empty sheet, which brings the controls back and presses nothing.
    private func wake() {
        app.windows.firstMatch.coordinate(withNormalizedOffset: CGVector(dx: 0.97, dy: 0.3)).tap()
        usleep(900_000)
    }
    private func reach(_ element: XCUIElement) -> XCUIElement {
        for _ in 0..<6 where !element.isHittable { app.windows.firstMatch.swipeUp(velocity: .slow) }
        return element
    }

    private func shot(_ name: String) {
        guard let out = env["OUT"] else { return }
        try? FileManager.default.createDirectory(atPath: out, withIntermediateDirectories: true)
        try? litScreen().write(to: URL(filePath: "\(out)/\(shotName)-\(name).png"))
    }

    private struct Seen { var name: String, frame: CGRect, scrolls: Bool, path: [Int] }

    /// `fixed`: everything is on the screen at once, unless the largest text made it a list that scrolls.
    private func check(_ name: String, fixed: Bool = false) {
        shot(name)
        let onScreen = app.windows.firstMatch.frame, window = CGRect(origin: .zero, size: onScreen.size)
        guard let root = try? app.windows.firstMatch.snapshot() else { return XCTFail("\(name): no snapshot") }
        var seen: [Seen] = []
        func look(_ e: any XCUIElementSnapshot, _ scrolls: Bool, _ path: [Int]) {
            let kinds: Set<XCUIElement.ElementType> = [.button, .staticText, .slider, .switch, .popUpButton, .menuButton, .link]
            if kinds.contains(e.elementType) {
                let label = e.identifier.isEmpty ? e.label : "\(e.identifier) “\(e.label.prefix(28))”"
                if !e.label.isEmpty || !e.identifier.isEmpty { seen.append(Seen(name: label, frame: e.frame, scrolls: scrolls, path: path)) }
                return // what is in a button is the button
            }
            for (i, child) in e.children.enumerated() { look(child, scrolls || e.elementType == .scrollView, path + [i]) }
        }
        look(root, false, [])
        XCTAssertFalse(seen.isEmpty, "\(shotName)-\(name): nothing to see")
        var bad: [String] = []
        for s in seen where s.frame.width > 0 && s.frame.height > 0 {
            if s.frame.minX < window.minX - 1 || s.frame.maxX > window.maxX + 1 { bad.append("\(s.name) reaches past the side: \(s.frame)") }
            if fixed, !s.scrolls, s.frame.minY < window.minY - 1 || s.frame.maxY > window.maxY + 1 { bad.append("\(s.name) is off the screen: \(s.frame)") }
        }
        for (i, a) in seen.enumerated() {
            for b in seen[(i + 1)...] {
                // What floats over the page (the small player, a toast) lies on what scrolls by.
                guard a.scrolls == b.scrolls || fixed else { continue }
                let both = a.frame.intersection(b.frame)
                if !both.isNull, both.width > 3, both.height > 3 { bad.append("\(a.name) \(a.frame) lies on \(b.name) \(b.frame)") }
            }
        }
        if !bad.isEmpty { print(app.debugDescription) }
        XCTAssertTrue(bad.isEmpty, "\(shotName)-\(name):\n" + bad.prefix(12).joined(separator: "\n"))
        #if !targetEnvironment(macCatalyst)
        do {
            try app.performAccessibilityAudit(for: [.textClipped]) { issue in
                // The wheel's far rows, and what lies under the edge of the screen, are meant to be cut.
                guard let element = issue.element, element.exists else { return true }
                return !onScreen.insetBy(dx: 0, dy: 4).contains(element.frame)
            }
        } catch { XCTFail("\(shotName)-\(name): \(error.localizedDescription)") }
        #endif
    }
}

extension XCTestCase {
    /// Of the two displays of an iPhone Duo only the one in use is lit; the other one is black and the smaller picture.
    @MainActor func litScreen() -> Data { XCUIScreen.screens.map { $0.screenshot().pngRepresentation }.max { $0.count < $1.count }! }

    /// UIKit sometimes reports the start of one of its own animations and never the stop, and XCTest then waits 60 s before every
    /// action (seen in Spinwell, #1160). This skips only that wait. A private method; nothing happens if a later Xcode drops it.
    @MainActor func skipAnimationIdleWait() {
        guard let c = NSClassFromString("XCUIApplicationProcess"),
              let m = class_getInstanceMethod(c, NSSelectorFromString("_supportsAnimationsIdleNotifications")) else { return }
        let no: @convention(block) (AnyObject) -> Bool = { _ in false }
        method_setImplementation(m, imp_implementationWithBlock(no))
    }
}
