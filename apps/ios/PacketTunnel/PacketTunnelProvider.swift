import NetworkExtension
#if canImport(Libbox)
import Libbox
#endif

/// iOS NetworkExtension Packet Tunnel Provider
/// 读取 App Group 共享目录中的编译配置，驱动 Libbox.xcframework (sing-box) 执行全协议流量转发
final class PacketTunnelProvider: NEPacketTunnelProvider {
    private let appGroupId = "group.com.omnivpn.shared"
    #if canImport(Libbox)
    private var boxService: LibboxBoxService?
    #endif

    override func startTunnel(options: [String: NSObject]?, completionHandler: @escaping (Error?) -> Void) {
        let configText = loadSharedConfig()
        #if canImport(Libbox)
        do {
            let bridge = LibboxPlatformBridge(tunnelProvider: self) { msg in
                NSLog("[OmniVPN-Libbox] %@", msg)
            }
            var err: NSError?
            let service = LibboxNewService(configText, bridge, &err)
            if let err = err {
                completionHandler(err)
                return
            }
            try service?.start()
            self.boxService = service
            completionHandler(nil)
            return
        } catch {
            completionHandler(error)
            return
        }
        #else
        let settings = NEPacketTunnelNetworkSettings(tunnelRemoteAddress: "127.0.0.1")
        let ipv4 = NEIPv4Settings(addresses: ["172.19.0.1"], subnetMasks: ["255.255.255.252"])
        ipv4.includedRoutes = [NEIPv4Route.default()]
        settings.ipv4Settings = ipv4
        settings.mtu = 8500
        settings.dnsSettings = NEDNSSettings(servers: ["1.1.1.1", "8.8.8.8"])

        setTunnelNetworkSettings(settings) { error in
            _ = configText
            completionHandler(error)
        }
        #endif
    }

    override func stopTunnel(with reason: NEProviderStopReason, completionHandler: @escaping () -> Void) {
        #if canImport(Libbox)
        try? boxService?.close()
        boxService = nil
        #endif
        completionHandler()
    }

    private func loadSharedConfig() -> String {
        guard let containerUrl = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) else {
            return "{}"
        }
        let cfgUrl = containerUrl.appendingPathComponent("active-config.json")
        return (try? String(contentsOf: cfgUrl, encoding: .utf8)) ?? "{}"
    }
}
