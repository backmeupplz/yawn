import Foundation

/// Sessions kept on this device. Each has a file that never changes, checked against the catalogue's sha256. The system
/// fetches them in the background, also when the app is closed.
@Observable final class Downloads: NSObject {
    enum State: Equatable { case none, waiting, waitingForWifi, progress(Double), done, failed(String) }

    /// The copy on the device. It carries its session, so it still plays if the catalogue lets go of it.
    nonisolated struct Kept: Codable, Equatable, Sendable, Identifiable {
        var session: Session
        var added: Date
        var id: String { session.id }
    }
    /// What was asked for and is not here yet.
    private struct Wanted: Codable {
        var session: Session
        var mobile: Bool
        /// The key of a text that says why it stopped.
        var failed: String?
    }

    private(set) var kept: [Kept] = []
    private var wanted: [Wanted] = []
    private var progress: [String: Double] = [:]
    @ObservationIgnored private var tasks: [String: URLSessionDownloadTask] = [:]
    @ObservationIgnored private var link: URLSession!
    @ObservationIgnored private let net: Net
    @ObservationIgnored private let library: Library
    /// The system's own "you may sleep again" after it woke the app for finished downloads.
    @ObservationIgnored var whenDone: (() -> Void)?

    nonisolated static let folder: URL = {
        var url = Stored.folder.appending(path: "Downloads", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try? url.setResourceValues(values)
        return url
    }()
    nonisolated private static func file(_ audio: Session.Audio) -> URL { folder.appending(path: audio.file) }
    nonisolated private static func half(_ id: String, _ mobile: Bool) -> URL { folder.appending(path: "\(id).\(mobile ? "any" : "wifi").resume") }

    init(net: Net, library: Library) {
        (self.net, self.library) = (net, library)
        super.init()
        kept = (Stored.read([Kept].self, "downloads") ?? []).filter { FileManager.default.fileExists(atPath: Self.file($0.session.audio).path) }
        wanted = Stored.read([Wanted].self, "downloads-wanted") ?? []
        let configuration = URLSessionConfiguration.background(withIdentifier: "com.borodutch.yawn.downloads")
        configuration.sessionSendsLaunchEvents = true
        // Or the system keeps a second copy, which stays when the download is removed.
        configuration.urlCache = nil
        configuration.requestCachePolicy = .reloadIgnoringLocalCacheData
        configuration.httpMaximumConnectionsPerHost = 2
        link = URLSession(configuration: configuration, delegate: self, delegateQueue: .main)
        link.getAllTasks { [weak self] all in
            Task { @MainActor in self?.adopt(all) }
        }
    }

    /// Tasks that outlived the app are taken up again; what has none starts.
    private func adopt(_ all: [URLSessionTask]) {
        for case let task as URLSessionDownloadTask in all {
            if let id = task.taskDescription, wanted.contains(where: { $0.session.id == id && $0.session.audio.file == task.originalRequest?.url?.lastPathComponent }), tasks[id] == nil {
                tasks[id] = task
            } else if tasks[task.taskDescription ?? ""] !== task { task.cancel() }
        }
        resume()
    }

    // MARK: What there is

    func state(_ id: String) -> State {
        if let want = wanted.first(where: { $0.session.id == id }), !kept.contains(where: { $0.id == id }) {
            if let why = want.failed { return .failed(why) }
            if let done = progress[id], done > 0 { return .progress(done) }
            return library.settings.wifiOnly && !want.mobile && (net.mobile || !net.online) ? .waitingForWifi : .waiting
        }
        return kept.contains { $0.id == id } ? .done : .none
    }
    func url(_ id: String) -> URL? { kept.first { $0.id == id }.map { Self.file($0.session.audio) } }
    /// What the list shows: the ones here, and the ones on their way.
    var listed: [Session] { wanted.map(\.session).filter { s in !kept.contains { $0.id == s.id } } + kept.sorted { $0.added > $1.added }.map(\.session) }
    var bytes: Int64 { kept.reduce(0) { $0 + $1.session.audio.bytes } }
    /// A press now would use mobile data, which is off.
    var wouldWait: Bool { library.settings.wifiOnly && net.mobile }

    // MARK: What can be done

    func start(_ sessions: [Session], mobile: Bool = false) {
        for session in sessions where !kept.contains(where: { $0.session.audio == session.audio }) {
            let old = wanted.firstIndex { $0.session.id == session.id }
            if let old { wanted.remove(at: old) }
            wanted.append(Wanted(session: session, mobile: mobile))
            tasks.removeValue(forKey: session.id)?.cancel()
        }
        saveWanted()
        resume()
    }

    func cancel(_ id: String) {
        wanted.removeAll { $0.session.id == id }
        progress[id] = nil
        tasks.removeValue(forKey: id)?.cancel()
        forget(id)
        saveWanted()
        resume()
    }
    func remove(_ id: String) {
        cancel(id)
        guard let i = kept.firstIndex(where: { $0.id == id }) else { return }
        let old = kept.remove(at: i)
        Stored.write(kept, "downloads")
        try? FileManager.default.removeItem(at: Self.file(old.session.audio))
    }
    func removeAll() { for id in listed.map(\.id) { remove(id) } }

    /// The Wi-Fi switch, or the network, changed. A task keeps the rule it was made with, so it is made again.
    func rulesChanged() {
        for want in wanted {
            guard let task = tasks[want.session.id], task.originalRequest?.allowsCellularAccess != mayUseMobile(want) else { continue }
            tasks[want.session.id] = nil
            task.cancel()
        }
        resume()
    }

    /// A session that was recorded again: the old file plays on until the new one is here.
    func renew(_ shelf: Shelf) {
        for old in kept {
            guard let now = shelf[old.id] else { continue }
            if now.audio.file != old.session.audio.file {
                if !wanted.contains(where: { $0.session.audio == now.audio }) { start([now]) }
            } else if now != old.session, let i = kept.firstIndex(of: old) { // new words for the same file
                kept[i].session = now
                Stored.write(kept, "downloads")
            }
        }
    }

    private func mayUseMobile(_ want: Wanted) -> Bool { want.mobile || !library.settings.wifiOnly }
    private func forget(_ id: String) { for mobile in [true, false] { try? FileManager.default.removeItem(at: Self.half(id, mobile)) } }
    private func saveWanted() { Stored.write(wanted, "downloads-wanted") }
    private func fail(_ id: String, _ why: String) {
        guard let i = wanted.firstIndex(where: { $0.session.id == id }) else { return }
        // A newer recording that could not be had is not the listener's problem: the old one plays, and it is tried again later.
        if kept.contains(where: { $0.id == id }) { wanted.remove(at: i) } else { wanted[i].failed = why }
        progress[id] = nil
        saveWanted()
    }

    /// Three at a time: hands the next ones to the system.
    private func resume() {
        for want in wanted where want.failed == nil && tasks[want.session.id] == nil && tasks.count < 3 {
            let id = want.session.id, audio = want.session.audio
            // Streamed to the end before: it is here already.
            if let whole = Stream.whole(audio) {
                try? FileManager.default.removeItem(at: Self.file(audio))
                try? FileManager.default.copyItem(at: whole, to: Self.file(audio))
                check(want.session)
                continue
            }
            if let free = try? Self.folder.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]).volumeAvailableCapacityForImportantUsage, free > 0, free < audio.bytes + 50_000_000 {
                fail(id, "download.no_space")
                continue
            }
            var request = URLRequest(url: Shelf.address(audio.url))
            request.allowsCellularAccess = mayUseMobile(want)
            // What is left of an earlier try carries its own rule about mobile data, so it is only good under the same one.
            let half = Self.half(id, request.allowsCellularAccess), data = try? Data(contentsOf: half)
            let task = data.map { link.downloadTask(withResumeData: $0) } ?? link.downloadTask(with: request)
            forget(id)
            task.taskDescription = id
            task.countOfBytesClientExpectsToReceive = audio.bytes
            tasks[id] = task
            task.resume()
        }
    }

    /// The file is in its place: is it the right one?
    private func check(_ session: Session) {
        let file = Self.file(session.audio)
        Task {
            let hash = await Task.detached(priority: .utility) { sha256(of: file) }.value
            guard wanted.contains(where: { $0.session.audio == session.audio }) else {
                if !kept.contains(where: { $0.session.audio == session.audio }) { try? FileManager.default.removeItem(at: file) }
                return
            }
            guard hash == session.audio.sha256 else {
                try? FileManager.default.removeItem(at: file)
                fail(session.id, "download.failed")
                return resume()
            }
            let old = kept.first { $0.id == session.id }
            kept.removeAll { $0.id == session.id }
            kept.append(Kept(session: session, added: old?.added ?? .now))
            wanted.removeAll { $0.session.id == session.id }
            progress[session.id] = nil
            Stored.write(kept, "downloads")
            saveWanted()
            if let old, old.session.audio.file != session.audio.file { try? FileManager.default.removeItem(at: Self.file(old.session.audio)) }
            // The streamed copy is the same bytes again.
            try? FileManager.default.removeItem(at: Stream.file(session.audio))
            try? FileManager.default.removeItem(at: Stream.file(session.audio).appendingPathExtension("map"))
            resume()
        }
    }
}

/// The session calls these on the main queue.
extension Downloads: URLSessionDownloadDelegate {
    nonisolated func urlSession(_ session: URLSession, downloadTask task: URLSessionDownloadTask, didWriteData new: Int64, totalBytesWritten done: Int64, totalBytesExpectedToWrite all: Int64) {
        MainActor.assumeIsolated {
            guard let id = task.taskDescription, tasks[id] === task, let want = wanted.first(where: { $0.session.id == id }) else { return }
            let part = min(Double(done) / Double(want.session.audio.bytes), 1)
            if part - (progress[id] ?? 0) >= 0.01 || part == 1 { progress[id] = part }
        }
    }
    nonisolated func urlSession(_ session: URLSession, downloadTask task: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
        MainActor.assumeIsolated {
            guard let id = task.taskDescription, let want = wanted.first(where: { $0.session.id == id }) else { return }
            tasks[id] = nil
            guard (task.response as? HTTPURLResponse).map({ (200..<300).contains($0.statusCode) }) ?? false else { return fail(id, "download.failed") }
            let file = Self.file(want.session.audio)
            try? FileManager.default.removeItem(at: file) // the system's copy is gone when this returns
            do { try FileManager.default.moveItem(at: location, to: file) } catch { return fail(id, "download.no_space") }
            check(want.session)
        }
    }
    nonisolated func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let error = error as NSError? else { return }
        MainActor.assumeIsolated {
            guard let id = task.taskDescription, tasks[id] === task else { return }
            tasks[id] = nil
            if let data = error.userInfo[NSURLSessionDownloadTaskResumeData] as? Data { try? data.write(to: Self.half(id, task.originalRequest?.allowsCellularAccess ?? false)) }
            fail(id, error.code == NSURLErrorCannotWriteToFile ? "download.no_space" : "download.failed")
            resume()
        }
    }
    nonisolated func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        MainActor.assumeIsolated {
            whenDone?()
            whenDone = nil
        }
    }
}
