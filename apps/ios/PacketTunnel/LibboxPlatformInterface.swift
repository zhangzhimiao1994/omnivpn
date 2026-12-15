import Foundation
import NetworkExtension

#if canImport(Libbox)
import Libbox

/// iOS Libbox.xcframework 平台回调桥接实现
/// 将 NEPacketTunnelProvider 的 TUN 网卡、DNS 与日志能力暴露给 sing-box Go 核心
final class LibboxPlatformBridge: NSObject, LibboxPlatformInterfaceProtocol {
    private weak var tunnelProvider: NEPacketTunnelProvider?
    private let onLog: (String) -> Void

    init(tunnelProvider: NEPacketTunnelProvider, onLog: @escaping (String) -> Void) {
        self.tunnelProvider = tunnelProvider
        self.onLog = onLog
    }

    func usePlatformAutoDetectInterfaceControl() -> Bool { true }
    func autoDetectInterfaceControl(_ fd: Int32) throws {}

    func openTun(_ options: LibboxTunOptionsProtocol?, ret0_: UnsafeMutablePointer<Int32>?) throws {
        guard let provider = tunnelProvider else {
            throw NSError(domain: "OmniVPN", code: -1, userInfo: [NSLocalizedDescriptionKey: "TunnelProvider unavailable"])
        }
        let settings = NEPacketTunnelNetworkSettings(tunnelRemoteAddress: "127.0.0.1")
        let ipv4 = NEIPv4Settings(addresses: ["172.19.0.1"], subnetMasks: ["255.255.255.252"])
        ipv4.includedRoutes = [NEIPv4Route.default()]
        settings.ipv4Settings = ipv4
        settings.mtu = NSNumber(value: options?.getMTU() ?? 8500)
        settings.dnsSettings = NEDNSSettings(servers: ["1.1.1.1", "8.8.8.8"])

        let sem = DispatchSemaphore(value: 0)
        var setupErr: Error?
        provider.setTunnelNetworkSettings(settings) { err in
            setupErr = err
            sem.signal()
        }
        sem.wait()
        if let err = setupErr { throw err }

        // 从 packetFlow 获取系统分配的 utun 文件描述符
        if let tunFd = provider.packetFlow.value(forKeyPath: "socket.fileDescriptor") as? Int32 {
            ret0_?.pointee = tunFd
        }
    }

    func useProcFS() -> Bool { false }
    func findConnectionOwner(_ ipProtocol: Int32, sourceAddress: String?, sourcePort: Int32, destinationAddress: String?, destinationPort: Int32) throws -> Int32 { 0 }
    func packageName(byUid uid: Int32) throws -> String { "" }
    func uid(byPackageName packageName: String?) throws -> Int32 { 0 }
    func underNetworkExtension() -> Bool { true }
    func includeAllNetworks() -> Bool { false }
    func writeLog(_ message: String?) {
        if let msg = message { onLog(msg) }
    }
}
#endif
