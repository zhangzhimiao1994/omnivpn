import Foundation
import NetworkExtension

/// iOS 端 VPN 隧道管理器（通过 App Groups 与 PacketTunnelProvider 共享编译后的全协议配置）
final class TunnelManager {
    static let shared = TunnelManager()
    private let appGroupId = "group.com.omnivpn.shared"

    func startTunnel(core: String, configContent: String) {
        if let containerUrl = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) {
            let fileUrl = containerUrl.appendingPathComponent("active-config.json")
            try? configContent.write(to: fileUrl, atomically: true, encoding: .utf8)
        }

        NETunnelProviderManager.loadAllFromPreferences { managers, _ in
            let manager = managers?.first ?? NETunnelProviderManager()
            let proto = NETunnelProviderProtocol()
            proto.providerBundleIdentifier = "com.omnivpn.ios.PacketTunnel"
            proto.serverAddress = "OmniVPN (\(core))"
            proto.providerConfiguration = ["core": core]
            manager.protocolConfiguration = proto
            manager.localizedDescription = "OmniVPN 全维智联"
            manager.isEnabled = true

            manager.saveToPreferences { _ in
                manager.loadFromPreferences { _ in
                    try? manager.connection.startVPNTunnel()
                }
            }
        }
    }

    func stopTunnel() {
        NETunnelProviderManager.loadAllFromPreferences { managers, _ in
            managers?.first?.connection.stopVPNTunnel()
        }
    }
}
