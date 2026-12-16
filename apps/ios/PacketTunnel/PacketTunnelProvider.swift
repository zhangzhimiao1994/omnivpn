import Foundation
import NetworkExtension
#if canImport(Libbox)
import Libbox
#endif

/// iOS NetworkExtension Packet Tunnel Provider
/// 驱动 sing-box 1.14.x Libbox.xcframework，内置 50MB 扩展内存保护、离线 .srs 规则重写与热重载能力
final class PacketTunnelProvider: NEPacketTunnelProvider {
    private let logLock = NSLock()

    #if canImport(Libbox)
    private var commandServer: LibboxCommandServer?
    private lazy var platformBridge = LibboxPlatformBridge(self)
    #endif

    private var appGroupId: String {
        (Bundle.main.object(forInfoDictionaryKey: "OmniAppGroupId") as? String)?
            .trimmingCharacters(in: .whitespacesAndNewlines)
            .isEmpty == false
            ? (Bundle.main.object(forInfoDictionaryKey: "OmniAppGroupId") as! String)
            : "group.com.omnivpn.shared"
    }

    private var sharedDirectory: URL {
        if let url = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) {
            return url
        }
        return FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
    }

    override func startTunnel(options: [String: NSObject]?, completionHandler: @escaping (Error?) -> Void) {
        let baseDir = sharedDirectory
        let workingDir = baseDir.appendingPathComponent("working", isDirectory: true)
        let tempDir = baseDir.appendingPathComponent("temp", isDirectory: true)
        try? FileManager.default.createDirectory(at: workingDir, withIntermediateDirectories: true)
        try? FileManager.default.createDirectory(at: tempDir, withIntermediateDirectories: true)

        let rawConfig = (options?["configContent"] as? String) ?? loadSharedConfig()
        let preparedConfig = prepareIosConfig(rawConfig, workingPath: workingDir.path)

        #if canImport(Libbox)
        do {
            let setupOptions = LibboxSetupOptions()
            setupOptions.basePath = baseDir.path
            setupOptions.workingPath = workingDir.path
            setupOptions.tempPath = tempDir.path
            setupOptions.logMaxLines = 500
            setupOptions.crashReportSource = "NetworkExtension"
            // 开启 sing-box 1.14 内置 iOS 50MB 内存保护与激进 GC
            setupOptions.oomKillerEnabled = true

            var setupErr: NSError?
            LibboxSetup(setupOptions, &setupErr)
            if let setupErr {
                recordError("LibboxSetup 失败: \(setupErr.localizedDescription)")
                completionHandler(setupErr)
                return
            }

            var serverErr: NSError?
            guard let server = LibboxNewCommandServer(platformBridge, platformBridge, &serverErr) else {
                let err = serverErr ?? NSError(domain: "OmniVPN", code: -10, userInfo: [NSLocalizedDescriptionKey: "创建 CommandServer 失败"])
                recordError(err.localizedDescription)
                completionHandler(err)
                return
            }
            if let serverErr {
                recordError("创建 CommandServer 失败: \(serverErr.localizedDescription)")
                completionHandler(serverErr)
                return
            }
            try server.start()
            self.commandServer = server

            appendLog("OmniVPN iOS 隧道核心已启动 (sing-box \(LibboxVersion()))")
            try server.startOrReloadService(preparedConfig, options: LibboxOverrideOptions())
            clearError()
            completionHandler(nil)
        } catch {
            recordError("启动 sing-box 内核失败: \(error.localizedDescription)")
            completionHandler(error)
        }
        #else
        recordError("当前构建未链接 Libbox.xcframework，仅建立占位隧道")
        let settings = NEPacketTunnelNetworkSettings(tunnelRemoteAddress: "127.0.0.1")
        let ipv4 = NEIPv4Settings(addresses: ["172.19.0.1"], subnetMasks: ["255.255.255.252"])
        ipv4.includedRoutes = [NEIPv4Route.default()]
        settings.ipv4Settings = ipv4
        settings.mtu = 4064
        settings.dnsSettings = NEDNSSettings(servers: ["1.1.1.1", "8.8.8.8"])
        setTunnelNetworkSettings(settings) { error in
            _ = preparedConfig
            completionHandler(error)
        }
        #endif
    }

    override func stopTunnel(with reason: NEProviderStopReason, completionHandler: @escaping () -> Void) {
        appendLog("正在停止 iOS 隧道 (reason=\(reason.rawValue))")
        stopCoreOnly()
        #if canImport(Libbox)
        commandServer?.close()
        commandServer = nil
        #endif
        completionHandler()
    }

    override func handleAppMessage(_ messageData: Data, completionHandler: ((Data?) -> Void)?) {
        let cmd = String(data: messageData, encoding: .utf8) ?? ""
        if cmd == "reload" {
            do {
                try reloadFromSharedConfig()
                completionHandler?(nil)
            } catch {
                recordError("热重载失败: \(error.localizedDescription)")
                completionHandler?(error.localizedDescription.data(using: .utf8))
            }
            return
        }
        completionHandler?(nil)
    }

    override func sleep(completionHandler: @escaping () -> Void) {
        #if canImport(Libbox)
        commandServer?.pause()
        #endif
        completionHandler()
    }

    override func wake() {
        #if canImport(Libbox)
        commandServer?.wake()
        #endif
    }

    func stopCoreOnly() {
        #if canImport(Libbox)
        try? commandServer?.closeService()
        platformBridge.reset()
        #endif
    }

    func reloadFromSharedConfig() throws {
        #if canImport(Libbox)
        let workingDir = sharedDirectory.appendingPathComponent("working", isDirectory: true)
        let prepared = prepareIosConfig(loadSharedConfig(), workingPath: workingDir.path)
        appendLog("正在热重载 sing-box 配置...")
        try commandServer?.startOrReloadService(prepared, options: LibboxOverrideOptions())
        clearError()
        #endif
    }

    /// 针对 iOS NetworkExtension 50MB 内存硬上限与只读沙盒路径做安全预处理
    private func prepareIosConfig(_ rawJson: String, workingPath: String) -> String {
        guard let data = rawJson.data(using: .utf8),
              var root = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
            return rawJson
        }

        // 1. 确保包含标准 tun-in 入站，并清理仅 Android 支持的包名过滤与固定网卡名
        var inbounds = (root["inbounds"] as? [[String: Any]]) ?? []
        var hasTun = false
        for i in 0..<inbounds.count {
            if (inbounds[i]["type"] as? String) == "tun" {
                hasTun = true
                inbounds[i].removeValue(forKey: "interface_name")
                inbounds[i].removeValue(forKey: "include_package")
                inbounds[i].removeValue(forKey: "exclude_package")
                inbounds[i]["auto_route"] = true
                inbounds[i]["strict_route"] = false
                if (inbounds[i]["mtu"] as? Int ?? 9000) > 4064 {
                    inbounds[i]["mtu"] = 4064
                }
            }
        }
        if !hasTun {
            inbounds.append([
                "type": "tun",
                "tag": "tun-in",
                "address": ["172.19.0.1/30"],
                "mtu": 4064,
                "auto_route": true,
                "strict_route": false,
                "stack": "mixed",
            ])
        }
        root["inbounds"] = inbounds

        // 2. 重写规则集为离线随包 .srs，并剔除易触发 iOS 50MB OOM 的超大广告规则集
        let rulesDir = Bundle.main.resourceURL?.appendingPathComponent("Rules", isDirectory: true)
        if var route = root["route"] as? [String: Any] {
            if let ruleSets = route["rule_set"] as? [[String: Any]] {
                var filtered: [[String: Any]] = []
                for var rs in ruleSets {
                    let tag = (rs["tag"] as? String) ?? ""
                    if tag == "geosite-category-ads-all" {
                        continue
                    }
                    if let rulesDir, !tag.isEmpty {
                        let localSrs = rulesDir.appendingPathComponent("\(tag).srs")
                        if FileManager.default.fileExists(atPath: localSrs.path) {
                            rs = [
                                "tag": tag,
                                "type": "local",
                                "format": "binary",
                                "path": localSrs.path,
                            ]
                        }
                    }
                    filtered.append(rs)
                }
                route["rule_set"] = filtered
            }
            if let rules = route["rules"] as? [[String: Any]] {
                route["rules"] = rules.filter { rule in
                    if let refs = rule["rule_set"] as? [String], refs.contains("geosite-category-ads-all") {
                        return false
                    }
                    return true
                }
            }
            root["route"] = route
        }

        // 3. 若配置显式开启了 cache_file，将其重定向到可写 App Group 目录（默认关闭以防覆盖用户选中节点）
        if var experimental = root["experimental"] as? [String: Any],
           var cacheFile = experimental["cache_file"] as? [String: Any],
           (cacheFile["enabled"] as? Bool) == true {
            cacheFile["path"] = "\(workingPath)/cache.db"
            experimental["cache_file"] = cacheFile
            root["experimental"] = experimental
        }

        guard let outData = try? JSONSerialization.data(withJSONObject: root, options: [.prettyPrinted]),
              let outStr = String(data: outData, encoding: .utf8) else {
            return rawJson
        }
        return outStr
    }

    private func loadSharedConfig() -> String {
        let cfgUrl = sharedDirectory.appendingPathComponent("active-config.json")
        return (try? String(contentsOf: cfgUrl, encoding: .utf8)) ?? "{}"
    }

    func appendLog(_ message: String) {
        logLock.lock()
        defer { logLock.unlock() }
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm:ss"
        let line = "[\(formatter.string(from: Date()))] [sing-box] \(message)"
        let logUrl = sharedDirectory.appendingPathComponent("tunnel.log")
        var lines = (try? String(contentsOf: logUrl, encoding: .utf8))?
            .split(separator: "\n", omittingEmptySubsequences: true)
            .map(String.init) ?? []
        lines.append(line)
        if lines.count > 300 {
            lines = Array(lines.suffix(300))
        }
        try? (lines.joined(separator: "\n") + "\n").write(to: logUrl, atomically: true, encoding: .utf8)
    }

    private func recordError(_ message: String) {
        appendLog("ERROR: \(message)")
        let errUrl = sharedDirectory.appendingPathComponent("last-error.txt")
        try? message.write(to: errUrl, atomically: true, encoding: .utf8)
    }

    private func clearError() {
        let errUrl = sharedDirectory.appendingPathComponent("last-error.txt")
        try? FileManager.default.removeItem(at: errUrl)
    }
}
