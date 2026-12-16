import SwiftUI

@main
struct OmniVPNApp: App {
    var body: some Scene {
        WindowGroup {
            ZStack {
                Color(red: 2 / 255, green: 6 / 255, blue: 23 / 255)
                    .ignoresSafeArea()
                WebBridgeView()
            }
            .preferredColorScheme(.dark)
            .onOpenURL { url in
                DeepLinkRouter.shared.enqueue(url.absoluteString)
            }
        }
    }
}
