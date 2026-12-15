import SwiftUI

@main
struct OmniVPNApp: App {
    var body: some Scene {
        WindowGroup {
            WebBridgeView()
                .ignoresSafeArea()
        }
    }
}
