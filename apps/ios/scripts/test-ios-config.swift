import Foundation

/// iOS PacketTunnel 配置预处理与 50MB 防 OOM 单元测试（在 macOS CI 中由 swiftc 编译并执行）
@main
struct IosConfigSanitizerTests {
    static func fail(_ msg: String) -> Never {
        fputs("IOS_TEST_FAILED: \(msg)\n", stderr)
        exit(1)
    }

    static func assertTrue(_ cond: Bool, _ msg: String) {
        if !cond { fail(msg) }
    }

    static func main() throws {
        // 1. 验证 ANSI 清洗
        let ansiSample = "\u{001B}[31mFATAL\u{001B}[0m[0000] \u{001B}[36mINFO\u{001B}[0m test"
        let cleanedAnsi = IosConfigSanitizer.stripAnsi(ansiSample)
        assertTrue(!cleanedAnsi.contains("\u{001B}["), "stripAnsi 未清理转义符: \(cleanedAnsi)")
        assertTrue(cleanedAnsi == "FATAL[0000] INFO test", "stripAnsi 结果异常: \(cleanedAnsi)")

        // 2. 构造带 Android 字段、超大 MTU、超大广告规则集、cache_file 的原始 sing-box 1.14 配置
        let tmpDir = FileManager.default.temporaryDirectory.appendingPathComponent("omni-ios-test-\(UUID().uuidString)", isDirectory: true)
        try FileManager.default.createDirectory(at: tmpDir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: tmpDir) }

        let rulesDir = tmpDir.appendingPathComponent("Rules", isDirectory: true)
        try FileManager.default.createDirectory(at: rulesDir, withIntermediateDirectories: true)
        let dummySrs = rulesDir.appendingPathComponent("geosite-cn.srs")
        try Data([0x01, 0x02, 0x03]).write(to: dummySrs)

        let rawConfig: [String: Any] = [
            "log": ["level": "info"],
            "dns": [
                "servers": [
                    ["type": "udp", "tag": "local-dns", "server": "223.5.5.5"],
                    ["type": "udp", "tag": "remote-dns", "server": "8.8.8.8", "detour": "PROXY"],
                ],
                "final": "remote-dns",
            ],
            "inbounds": [
                [
                    "type": "tun",
                    "tag": "tun-in",
                    "interface_name": "omnivpn-tun0",
                    "include_package": ["com.example.app"],
                    "exclude_package": ["com.tencent.mm"],
                    "address": ["172.19.0.1/30"],
                    "mtu": 9000,
                    "auto_route": true,
                    "strict_route": true,
                    "stack": "mixed",
                ],
                [
                    "type": "mixed",
                    "tag": "mixed-in",
                    "listen": "127.0.0.1",
                    "listen_port": 7890,
                ],
            ],
            "outbounds": [
                ["type": "direct", "tag": "direct"],
                ["type": "selector", "tag": "PROXY", "outbounds": ["direct"], "default": "direct"],
            ],
            "route": [
                "default_domain_resolver": "local-dns",
                "final": "PROXY",
                "rules": [
                    ["action": "sniff"],
                    ["rule_set": ["geosite-category-ads-all"], "action": "reject"],
                    ["rule_set": ["geosite-cn"], "outbound": "direct"],
                ],
                "rule_set": [
                    ["tag": "geosite-category-ads-all", "type": "remote", "format": "binary", "url": "https://example.com/ads.srs"],
                    ["tag": "geosite-cn", "type": "remote", "format": "binary", "url": "https://example.com/cn.srs"],
                ],
            ],
            "experimental": [
                "cache_file": ["enabled": true, "path": "cache.db"],
                "clash_api": ["external_controller": "127.0.0.1:9090"],
            ],
        ]

        let rawData = try JSONSerialization.data(withJSONObject: rawConfig)
        let rawStr = String(data: rawData, encoding: .utf8)!

        let workingDir = tmpDir.appendingPathComponent("working", isDirectory: true)
        let sanitized = IosConfigSanitizer.prepare(rawStr, workingPath: workingDir.path, rulesDir: rulesDir)

        guard let outData = sanitized.data(using: .utf8),
              let outObj = try JSONSerialization.jsonObject(with: outData) as? [String: Any] else {
            fail("预处理输出不是合法 JSON")
        }

        // 3. 断言 TUN 入站安全属性
        let inbounds = (outObj["inbounds"] as? [[String: Any]]) ?? []
        guard let tun = inbounds.first(where: { ($0["type"] as? String) == "tun" }) else {
            fail("缺少 tun 入站")
        }
        assertTrue(tun["interface_name"] == nil, "iOS TUN 不应包含 interface_name")
        assertTrue(tun["include_package"] == nil, "iOS TUN 不应包含 include_package")
        assertTrue(tun["exclude_package"] == nil, "iOS TUN 不应包含 exclude_package")
        assertTrue((tun["mtu"] as? Int ?? 9999) <= 4064, "iOS TUN MTU 应 <= 4064")
        assertTrue((tun["strict_route"] as? Bool) == false, "iOS TUN strict_route 应为 false")

        // 4. 断言 50MB 防 OOM：剔除 geosite-category-ads-all，并把 geosite-cn 重写为本地路径
        let route = (outObj["route"] as? [String: Any]) ?? [:]
        let ruleSets = (route["rule_set"] as? [[String: Any]]) ?? []
        assertTrue(!ruleSets.contains(where: { ($0["tag"] as? String) == "geosite-category-ads-all" }), "未剔除 geosite-category-ads-all 规则集")
        let cnRs = ruleSets.first(where: { ($0["tag"] as? String) == "geosite-cn" })
        assertTrue((cnRs?["type"] as? String) == "local", "geosite-cn 未重写为本地 .srs")
        assertTrue((cnRs?["path"] as? String) == dummySrs.path, "geosite-cn 路径不正确")

        let rules = (route["rules"] as? [[String: Any]]) ?? []
        assertTrue(!rules.contains(where: { (($0["rule_set"] as? [String]) ?? []).contains("geosite-category-ads-all") }), "未剔除引用 geosite-category-ads-all 的路由规则")

        // 5. 断言 cache_file 路径重定向
        let exp = (outObj["experimental"] as? [String: Any]) ?? [:]
        let cacheFile = (exp["cache_file"] as? [String: Any]) ?? [:]
        assertTrue((cacheFile["path"] as? String) == "\(workingDir.path)/cache.db", "cache_file 路径未重定向至 App Group workingDir")

        // 可选：写出干净无占位 .srs 的标准配置供 sing-box check 校验
        if let outIdx = CommandLine.arguments.firstIndex(of: "--out"), outIdx + 1 < CommandLine.arguments.count {
            let outPath = CommandLine.arguments[outIdx + 1]
            var checkObj = outObj
            if var r = checkObj["route"] as? [String: Any] {
                r.removeValue(forKey: "rule_set")
                if let rl = r["rules"] as? [[String: Any]] {
                    r["rules"] = rl.filter { $0["rule_set"] == nil }
                }
                checkObj["route"] = r
            }
            let checkData = try JSONSerialization.data(withJSONObject: checkObj, options: [.prettyPrinted])
            try checkData.write(to: URL(fileURLWithPath: outPath))
        }

        print("IOS_CONFIG_SANITIZER_TESTS_PASSED")
    }
}
