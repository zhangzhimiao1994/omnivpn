import Foundation

/// 纯 Swift iOS sing-box 配置预处理与日志清洗工具（无 UIKit 依赖，可在 macOS CI 直接用 swiftc 编译单测）
enum IosConfigSanitizer {
    /// 剥离 ANSI 终端颜色转义码
    static func stripAnsi(_ text: String) -> String {
        text.replacingOccurrences(
            of: "\u{001B}\\[[0-9;]*[a-zA-Z]",
            with: "",
            options: .regularExpression
        )
    }

    /// 针对 iOS NetworkExtension 50MB 内存硬上限与只读沙盒路径做安全预处理
    static func prepare(_ rawJson: String, workingPath: String, rulesDir: URL?) -> String {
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
}
