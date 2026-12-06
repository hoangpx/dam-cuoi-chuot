import WebKit
import UniformTypeIdentifiers

/// Serves the game from the app bundle (folder `www`) at dcc://localhost/.
/// The page therefore runs from a stable origin, offline, and no code is ever downloaded after install.
final class BundleSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "dcc"
    private let root: URL = Bundle.main.resourceURL!.appendingPathComponent("www", isDirectory: true).standardizedFileURL

    private static let mime: [String: String] = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8", "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json",
        "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif", "webp": "image/webp", "svg": "image/svg+xml",
        "mp3": "audio/mpeg", "m4a": "audio/mp4", "ogg": "audio/ogg", "wav": "audio/wav", "mp4": "video/mp4",
        "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "otf": "font/otf", "txt": "text/plain; charset=utf-8",
        "wasm": "application/wasm", "xml": "application/xml"
    ]

    // WebKit calls start/stop on the main thread and everything here answers synchronously, so a task is never used after stop.
    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else { urlSchemeTask.didFailWithError(URLError(.badURL)); return }
        var rel = url.path.removingPercentEncoding ?? url.path
        if rel.isEmpty || rel.hasSuffix("/") { rel += "index.html" }
        let file = root.appendingPathComponent(String(rel.drop(while: { $0 == "/" }))).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"),
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            respond(urlSchemeTask, url: url, status: 404, type: "text/plain", body: Data("Not found".utf8))
            return
        }
        let type = Self.mime[file.pathExtension.lowercased()] ?? "application/octet-stream"

        // <audio>/<video> ask for byte ranges.
        if let range = urlSchemeTask.request.value(forHTTPHeaderField: "Range"), range.hasPrefix("bytes=") {
            let parts = range.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
            let size = data.count
            var start = Int(parts.first ?? "") ?? 0
            var end = parts.count > 1 ? (Int(parts[1]) ?? size - 1) : size - 1
            if parts.first == "" , parts.count > 1, let n = Int(parts[1]) { start = max(0, size - n); end = size - 1 }   // bytes=-N
            end = min(end, size - 1)
            guard start <= end, start < size else {
                respond(urlSchemeTask, url: url, status: 416, type: type, body: Data(), extra: ["Content-Range": "bytes */\(size)"])
                return
            }
            respond(urlSchemeTask, url: url, status: 206, type: type, body: data.subdata(in: start..<(end + 1)),
                    extra: ["Content-Range": "bytes \(start)-\(end)/\(size)", "Accept-Ranges": "bytes"])
            return
        }
        respond(urlSchemeTask, url: url, status: 200, type: type, body: data, extra: ["Accept-Ranges": "bytes"])
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}

    private func respond(_ task: WKURLSchemeTask, url: URL, status: Int, type: String, body: Data, extra: [String: String] = [:]) {
        var headers = ["Content-Type": type, "Content-Length": String(body.count), "Cache-Control": "no-cache"]
        extra.forEach { headers[$0.key] = $0.value }
        let response = HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
        task.didReceive(response)
        task.didReceive(body)
        task.didFinish()
    }
}
