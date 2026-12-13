import AVFoundation
import SwiftUI
import WebKit

private let jarvisURL = URL(string: "https://w-site-ten.vercel.app")!

@main
struct JarvisApp: App {
    var body: some Scene {
        WindowGroup {
            JarvisWebView(url: jarvisURL)
                .ignoresSafeArea()
                .background(Color(red: 0.012, green: 0.024, blue: 0.047))
                .preferredColorScheme(.dark)
                .onAppear { AVAudioSession.sharedInstance().requestRecordPermission { _ in } }
        }
    }
}

struct JarvisWebView: UIViewRepresentable {
    let url: URL

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        let web = WKWebView(frame: .zero, configuration: config)
        web.uiDelegate = context.coordinator
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.load(URLRequest(url: url))
        return web
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKUIDelegate {
        // Lets the page use the mic without asking twice, but only on the Jarvis site.
        func webView(
            _ webView: WKWebView,
            requestMediaCapturePermissionFor origin: WKSecurityOrigin,
            initiatedByFrame frame: WKFrameInfo,
            type: WKMediaCaptureType,
            decisionHandler: @escaping (WKPermissionDecision) -> Void
        ) {
            decisionHandler(origin.host == jarvisURL.host ? .grant : .deny)
        }
    }
}
