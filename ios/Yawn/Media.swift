import AVFoundation
import CryptoKit
import Network
import UniformTypeIdentifiers

/// Whether there is a way out, and whether it costs money.
@Observable final class Net {
    private(set) var online = true
    private(set) var mobile = false
    @ObservationIgnored private let monitor = NWPathMonitor()
    @ObservationIgnored var onChange: () -> Void = {}

    init() {
        #if DEBUG
        if UserDefaults.standard.bool(forKey: "offline") { online = false; return }
        if UserDefaults.standard.bool(forKey: "mobile") { mobile = true; return }
        #endif
        monitor.pathUpdateHandler = { [weak self] path in
            let (online, mobile) = (path.status == .satisfied, path.isExpensive)
            Task { @MainActor in self?.set(online, mobile) }
        }
        monitor.start(queue: .global(qos: .utility))
    }
    private func set(_ online: Bool, _ mobile: Bool) {
        guard (online, mobile) != (self.online, self.mobile) else { return }
        (self.online, self.mobile) = (online, mobile)
        onChange()
    }
}

/// Which bytes of a recording are here, as sorted ranges that do not touch.
nonisolated struct Pieces: Codable, Equatable, Sendable {
    private(set) var ranges: [Range<Int64>] = []

    mutating func add(_ new: Range<Int64>) {
        guard !new.isEmpty else { return }
        var joined = new
        ranges.removeAll { old in
            guard old.lowerBound <= joined.upperBound, joined.lowerBound <= old.upperBound else { return false }
            joined = min(old.lowerBound, joined.lowerBound)..<max(old.upperBound, joined.upperBound)
            return true
        }
        ranges.insert(joined, at: ranges.firstIndex { $0.lowerBound > joined.lowerBound } ?? ranges.count)
    }
    /// Up to where there are bytes without a gap from here.
    func end(from start: Int64) -> Int64? { ranges.first { $0.contains(start) }?.upperBound }
    /// Where the next bytes begin that are here already.
    func next(after start: Int64) -> Int64? { ranges.first { $0.lowerBound > start }?.lowerBound }
    func isWhole(_ bytes: Int64) -> Bool { end(from: 0).map { $0 >= bytes } ?? false }
}

/// Plays a recording from the network and keeps every byte that came, so nothing is fetched twice: AVPlayer asks here for
/// ranges, and each is answered from the file or, where that has a gap, with a range request.
/// Everything happens on `queue`.
nonisolated final class Stream: NSObject, AVAssetResourceLoaderDelegate, URLSessionDataDelegate, @unchecked Sendable {
    static let folder: URL = {
        let url = URL.cachesDirectory.appending(path: "media", directoryHint: .isDirectory)
        try? FileManager.default.createDirectory(at: url, withIntermediateDirectories: true)
        return url
    }()
    static func file(_ audio: Session.Audio) -> URL { folder.appending(path: audio.file) }
    private static func map(_ audio: Session.Audio) -> URL { folder.appending(path: audio.file + ".map") }

    /// The whole recording, if all of it was streamed before.
    static func whole(_ audio: Session.Audio) -> URL? {
        guard let data = try? Data(contentsOf: map(audio)), let pieces = try? JSONDecoder().decode(Pieces.self, from: data), pieces.isWhole(audio.bytes) else { return nil }
        let url = file(audio)
        return FileManager.default.fileExists(atPath: url.path) ? url : nil
    }

    /// Keeps the cache under `limit` bytes: what was heard longest ago goes first.
    static func tidy(limit: Int64 = 400_000_000) {
        let keys: Set<URLResourceKey> = [.contentModificationDateKey, .totalFileAllocatedSizeKey]
        let files = ((try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: Array(keys))) ?? []).compactMap { url -> (URL, Date, Int64)? in
            guard url.pathExtension != "map", let v = try? url.resourceValues(forKeys: keys) else { return nil }
            return (url, v.contentModificationDate ?? .distantPast, Int64(v.totalFileAllocatedSize ?? 0))
        }
        var kept: Int64 = 0
        for (url, _, size) in files.sorted(by: { $0.1 > $1.1 }) {
            kept += size
            if kept > limit {
                try? FileManager.default.removeItem(at: url)
                try? FileManager.default.removeItem(at: url.appendingPathExtension("map"))
            }
        }
    }

    private final class Asked: @unchecked Sendable {
        let request: AVAssetResourceLoadingRequest
        var task: URLSessionDataTask?
        var at: Int64
        let end: Int64
        var tries = 0
        init(_ request: AVAssetResourceLoadingRequest, _ at: Int64, _ end: Int64) { (self.request, self.at, self.end) = (request, at, end) }
    }

    private let audio: Session.Audio
    private let queue = DispatchQueue(label: "yawn.stream")
    private let handle: FileHandle
    private var pieces: Pieces
    private var asked: [Asked] = []
    private var saved = Date.distantPast
    private var session: URLSession!

    init?(_ audio: Session.Audio) {
        self.audio = audio
        let url = Self.file(audio)
        let there = FileManager.default.fileExists(atPath: url.path)
        pieces = there ? (try? Data(contentsOf: Self.map(audio))).flatMap { try? JSONDecoder().decode(Pieces.self, from: $0) } ?? Pieces() : Pieces()
        if !there { FileManager.default.createFile(atPath: url.path, contents: nil, attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication]) }
        guard let handle = try? FileHandle(forUpdating: url) else { return nil }
        self.handle = handle
        super.init()
        let configuration = URLSessionConfiguration.default
        configuration.urlCache = nil
        configuration.timeoutIntervalForRequest = 20
        let operations = OperationQueue()
        operations.underlyingQueue = queue
        operations.maxConcurrentOperationCount = 1
        session = URLSession(configuration: configuration, delegate: self, delegateQueue: operations)
    }
    deinit {
        try? handle.close()
    }

    /// The asset to play. It keeps the loader weakly, so whoever plays holds on to this.
    func asset() -> AVURLAsset {
        var address = URLComponents(url: audio.url, resolvingAgainstBaseURL: false)!
        address.scheme = "yawn"
        let asset = AVURLAsset(url: address.url!)
        asset.resourceLoader.setDelegate(self, queue: queue)
        return asset
    }
    func close() {
        queue.async { [self] in
            save()
            session.invalidateAndCancel()
            asked = []
        }
    }

    func resourceLoader(_ loader: AVAssetResourceLoader, shouldWaitForLoadingOfRequestedResource request: AVAssetResourceLoadingRequest) -> Bool {
        if let info = request.contentInformationRequest {
            info.contentType = UTType(filenameExtension: audio.url.pathExtension)?.identifier ?? UTType.mpeg4Audio.identifier
            info.contentLength = audio.bytes
            info.isByteRangeAccessSupported = true
        }
        guard let data = request.dataRequest else {
            request.finishLoading()
            return true
        }
        let end = data.requestsAllDataToEndOfResource ? audio.bytes : min(data.requestedOffset + Int64(data.requestedLength), audio.bytes)
        let next = Asked(request, data.requestedOffset, end)
        asked.append(next)
        go(next)
        return true
    }
    func resourceLoader(_ loader: AVAssetResourceLoader, didCancel request: AVAssetResourceLoadingRequest) {
        for old in asked where old.request === request { old.task?.cancel() }
        asked.removeAll { $0.request === request }
    }

    /// Answers from the file as far as that goes, then asks the network for the gap.
    private func go(_ a: Asked) {
        while a.at < a.end, let here = pieces.end(from: a.at) {
            let upTo = min(here, a.end, a.at + 262_144)
            guard (try? handle.seek(toOffset: UInt64(a.at))) != nil, let data = try? handle.read(upToCount: Int(upTo - a.at)), !data.isEmpty else {
                pieces = Pieces() // the file is not what the map says: start over
                break
            }
            a.request.dataRequest?.respond(with: data)
            a.at += Int64(data.count)
        }
        guard a.at < a.end else { return finish(a, nil) }
        var request = URLRequest(url: Shelf.address(audio.url))
        request.setValue("bytes=\(a.at)-\(min(pieces.next(after: a.at) ?? a.end, a.end) - 1)", forHTTPHeaderField: "Range")
        let task = session.dataTask(with: request)
        a.task = task
        task.resume()
    }
    private func finish(_ a: Asked, _ error: Error?) {
        asked.removeAll { $0 === a }
        if let error { a.request.finishLoading(with: error) } else { a.request.finishLoading() }
        save()
    }
    private func save() {
        saved = .now
        try? JSONEncoder().encode(pieces).write(to: Self.map(audio), options: .atomic)
    }

    func urlSession(_ session: URLSession, dataTask task: URLSessionDataTask, didReceive response: URLResponse, completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) {
        guard let a = asked.first(where: { $0.task === task }), let http = response as? HTTPURLResponse else { return completionHandler(.cancel) }
        // A server that ignores the range starts from the beginning, which is only right at the beginning.
        let fits = http.statusCode == 206 || http.statusCode == 200 && a.at == 0
        if !fits { finish(a, URLError(.badServerResponse)) }
        completionHandler(fits ? .allow : .cancel)
    }
    func urlSession(_ session: URLSession, dataTask task: URLSessionDataTask, didReceive data: Data) {
        guard let a = asked.first(where: { $0.task === task }) else { return }
        let part = data.prefix(Int(max(0, a.end - a.at)))
        guard (try? handle.seek(toOffset: UInt64(a.at))) != nil, (try? handle.write(contentsOf: part)) != nil else {
            // No room on the device: play on, and keep nothing.
            a.request.dataRequest?.respond(with: part)
            a.at += Int64(part.count)
            return
        }
        pieces.add(a.at..<a.at + Int64(part.count))
        a.request.dataRequest?.respond(with: part)
        a.at += Int64(part.count)
        a.tries = 0
        if saved.timeIntervalSinceNow < -2 { save() }
        guard a.at >= a.end else { return }
        a.task?.cancel()
        finish(a, nil)
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let a = asked.first(where: { $0.task === task }) else { return }
        a.task = nil
        guard let error else { return go(a) }
        if (error as? URLError)?.code == .cancelled { return }
        // A lift, a tunnel, another Wi-Fi: keep asking for a while, there is sound left in the buffer.
        a.tries += 1
        guard a.tries < 8 else { return finish(a, error) }
        queue.asyncAfter(deadline: .now() + Double(min(a.tries, 5))) { [weak self] in
            guard let self, asked.contains(where: { $0 === a }), a.task == nil else { return }
            go(a)
        }
    }
}

nonisolated func sha256(of url: URL) -> String? {
    guard let handle = try? FileHandle(forReadingFrom: url) else { return nil }
    defer { try? handle.close() }
    var hash = SHA256()
    while let data = try? handle.read(upToCount: 1 << 20), !data.isEmpty { hash.update(data: data) }
    return hash.finalize().map { String(format: "%02x", $0) }.joined()
}
