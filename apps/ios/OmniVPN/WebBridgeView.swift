import SwiftUI
import UIKit
import WebKit

/// 加载六端共享 @omnivpn/ui 并通过 WKScriptMessageHandler 桥接 NetworkExtension / URLSession / 系统剪贴板
struct WebBridgeView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let controller = WKUserContentController()
        controller.add(context.coordinator, name: "omniIosBridge")
        let config = WKWebViewConfiguration()
        config.userContentController = controller
        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 2/255, green: 6/255, blue: 23/255, alpha: 1)
        context.coordinator.webView = webView

        if let indexUrl = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "web") {
            webView.loadFileURL(indexUrl, allowingReadAccessTo: indexUrl.deletingLastPathComponent())
        }
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler {
        weak var webView: WKWebView?

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any],
                  let method = body["method"] as? String else { return }
            let payload = body["payload"] as? [String: Any] ?? [:]

            switch method {
            case "startVpn":
                let core = payload["core"] as? String ?? "sing-box"
                let cfg = payload["config"] as? String ?? "{}"
                TunnelManager.shared.startTunnel(core: core, configContent: cfg)
            case "stopVpn":
                TunnelManager.shared.stopTunnel()
            case "writeClipboard":
                if let text = payload["text"] as? String {
                    UIPasteboard.general.string = text
                }
            case "httpFetch":
                guard let urlStr = payload["url"] as? String,
                      let url = URL(string: urlStr),
                      let callbackId = payload["callbackId"] as? String else { return }
                var req = URLRequest(url: url, timeoutInterval: 15)
                req.setValue(payload["userAgent"] as? String ?? "clash-verge/v2.2.3", forHTTPHeaderField: "User-Agent")
                URLSession.shared.dataTask(with: req) { [weak self] data, resp, err in
                    let status = (resp as? HTTPURLResponse)?.statusCode ?? 0
                    let text = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
                    let result: [String: Any] = [
                        "ok": err == nil && (200...299).contains(status),
                        "status": status,
                        "body": text,
                        "error": err?.localizedDescription ?? "",
                    ]
                    if let jsonData = try? JSONSerialization.data(withJSONObject: result),
                       let jsonStr = String(data: jsonData, encoding: .utf8) {
                        DispatchQueue.main.async {
                            self?.webView?.evaluateJavaScript(
                                "window.dispatchEvent(new CustomEvent('omni-ios-resp-\(callbackId)', { detail: \(jsonStr) }));"
                            )
                        }
                    }
                }.resume()
            default:
                break
            }
        }
    }
}
