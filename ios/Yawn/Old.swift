import Foundation
import WebKit

/// What Yawn 1.x kept: `yawn.v1.*` in the localStorage of its web view.
nonisolated struct Old: Equatable, Sendable {
    var history: [Entry] = []
    var positions: [String: Double] = [:]
    var settings: Settings?

    /// `stored` is the whole localStorage: each value is JSON of its own.
    init(_ stored: [String: String]) {
        func value(_ key: String) -> Any? {
            stored["yawn.v1.\(key)"].flatMap { try? JSONSerialization.jsonObject(with: Data($0.utf8), options: .fragmentsAllowed) }
        }
        // One entry that cannot be read does not cost the others.
        history = (value("history") as? [Any] ?? []).compactMap { any in
            (try? JSONSerialization.data(withJSONObject: any)).flatMap { try? JSONDecoder().decode(Entry.self, from: $0) }
        }
        positions = (value("positions") as? [String: Any] ?? [:]).compactMapValues { $0 as? Double }.filter { $0.value > 0 && $0.value.isFinite }

        var next = Settings()
        if let pillar = (value("pillar") as? String).flatMap(Pillar.init) { next.pillar = pillar }
        if let theme = value("theme") as? String { next.dark = theme == "dark" }
        if let timer = (value("timer") as? [String: Any])?["settings"] as? [String: Any] {
            if let minutes = timer["minutes"] as? Double, minutes.isFinite { next.minutes = min(max(Int(minutes), 1), Ruler.longest) }
            if let ambience = (timer["ambient"] as? String).flatMap(Ambience.init) { next.ambience = ambience }
            if timer["intervalBell"] as? Bool == true, let every = timer["intervalMinutes"] as? Double, (1...60).contains(every) { next.bellEvery = Int(every) }
            if let closing = timer["endBell"] as? Bool { next.closingBell = closing }
        }
        if next != Settings() { settings = next }
    }
}

/// Reads the web view of 1.x once, through a hidden web view on the same origin (capacitor://localhost).
final class OldStorage: NSObject, WKURLSchemeHandler, WKNavigationDelegate {
    private var loaded: CheckedContinuation<Bool, Never>?

    /// True when an earlier version left something to bring over. A new install never starts a web view.
    static var isThere: Bool {
        FileManager.default.fileExists(atPath: URL.libraryDirectory.appending(path: "WebKit/WebsiteData").path)
            || FileManager.default.fileExists(atPath: URL.libraryDirectory.appending(path: "WebKit/\(Bundle.main.bundleIdentifier ?? "")/WebsiteData").path)
    }

    /// Everything in localStorage, or nil if it could not be read this time.
    func read() async -> [String: String]? {
        let view = await open()
        guard let view, let text = try? await view.evaluateJavaScript("JSON.stringify(Object.assign({}, localStorage))") as? String else { return nil }
        return try? JSONDecoder().decode([String: String].self, from: Data(text.utf8))
    }

    private func open() async -> WKWebView? {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(self, forURLScheme: "capacitor")
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = self
        let ok = await withCheckedContinuation { next in
            loaded = next
            view.load(URLRequest(url: URL(string: "capacitor://localhost/")!))
        }
        return ok ? view : nil
    }

    /// After the move the old copy goes, so that clearing the history leaves none behind.
    static func remove() async {
        await WKWebsiteDataStore.default().removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast)
        for name in ["GPU", "Networking"] { try? FileManager.default.removeItem(at: .cachesDirectory.appending(path: "com.apple.WebKit.\(name)")) }
    }

    private func done(_ ok: Bool) {
        loaded?.resume(returning: ok)
        loaded = nil
    }
    func webView(_ view: WKWebView, didFinish navigation: WKNavigation!) { done(true) }
    func webView(_ view: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { done(false) }
    func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { done(false) }
    func webViewWebContentProcessDidTerminate(_ view: WKWebView) { done(false) }

    func webView(_ view: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let page = Data("<!doctype html><title>Yawn</title>".utf8)
        task.didReceive(URLResponse(url: url, mimeType: "text/html", expectedContentLength: page.count, textEncodingName: "utf-8"))
        task.didReceive(page)
        task.didFinish()
    }
    func webView(_ view: WKWebView, stop task: any WKURLSchemeTask) {}
}
