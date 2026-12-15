package com.omnivpn.app.bridge

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.net.Uri
import android.net.VpnService
import android.os.PowerManager
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.FileProvider
import com.omnivpn.app.core.AndroidCoreEngine
import com.omnivpn.app.vpn.FloatingSpeedService
import com.omnivpn.app.vpn.OmniVpnService
import org.json.JSONArray
import org.json.JSONObject
import java.io.BufferedReader
import java.io.File
import java.io.FileOutputStream
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.InetSocketAddress
import java.net.Proxy
import java.net.Socket
import java.net.URL
import java.util.concurrent.Executors

/**
 * Android WebView 原生桥接器
 * 提供：VpnService 启停、无 CORS 原生 HTTP 拉取订阅、系统剪贴板读写、真实 TCP 延迟探测与系统分享导入
 */
class OmniJsBridge(
    private val activity: Activity,
    private val onRequestVpnPermission: (Intent, () -> Unit) -> Unit,
    private val pendingImportProvider: () -> String?,
    private val onDispatchWebEvent: (String, String) -> Unit,
    private val onLaunchQrScan: () -> Unit,
    private val onRequestNotificationPermission: () -> Boolean,
) {
    private val ioExecutor = Executors.newCachedThreadPool()

    init {
        AndroidCoreEngine.setLogSink { line ->
            onDispatchWebEvent("omni-core-log", JSONObject.quote(line))
        }
        OmniVpnService.onStoppedListener = {
            onDispatchWebEvent("omni-vpn-stopped", "{}")
        }
        FloatingSpeedService.onStateChangedListener = { showing ->
            onDispatchWebEvent("omni-floating-changed", JSONObject().put("enabled", showing).toString())
        }
    }
    @JavascriptInterface
    fun invoke(method: String, payloadJson: String): String {
        val payload = runCatching { JSONObject(payloadJson) }.getOrDefault(JSONObject())
        return when (method) {
            "startVpn" -> {
                val core = payload.optString("core", "sing-box")
                val config = payload.optString("config", "{}")
                val mixedPort = payload.optInt("mixedPort", 7890)
                val nodeName = payload.optString("nodeName", core)
                val perAppMode = payload.optString("perAppMode", "off")
                val perAppList = arrayListOf<String>()
                val arr = payload.optJSONArray("perAppList")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val pkg = arr.optString(i, "").trim()
                        if (pkg.isNotEmpty()) perAppList.add(pkg)
                    }
                }
                val launch: () -> Unit = {
                    val intent = Intent(activity, OmniVpnService::class.java).apply {
                        action = OmniVpnService.ACTION_START
                        putExtra(OmniVpnService.EXTRA_CORE, core)
                        putExtra(OmniVpnService.EXTRA_CONFIG, config)
                        putExtra(OmniVpnService.EXTRA_MIXED_PORT, mixedPort)
                        putExtra(OmniVpnService.EXTRA_NODE_NAME, nodeName)
                        putExtra(OmniVpnService.EXTRA_PER_APP_MODE, perAppMode)
                        putStringArrayListExtra(OmniVpnService.EXTRA_PER_APP_LIST, perAppList)
                    }
                    activity.startForegroundService(intent)
                }
                val prep = VpnService.prepare(activity)
                if (prep != null) {
                    onRequestVpnPermission(prep, launch)
                } else {
                    launch()
                }
                """{"ok":true}"""
            }

            "stopVpn" -> {
                val intent = Intent(activity, OmniVpnService::class.java).apply {
                    action = OmniVpnService.ACTION_STOP
                }
                activity.startService(intent)
                """{"ok":true}"""
            }

            "httpFetch" -> {
                val urlStr = payload.optString("url", "")
                val ua = payload.optString("userAgent", "clash-verge/v2.2.3")
                val authToken = payload.optString("authToken", "")
                val connectTimeoutMs = payload.optInt("connectTimeoutMs", 6000)
                val useLocalProxy = payload.optBoolean("useLocalProxy", false)
                nativeHttpGet(urlStr, ua, authToken, connectTimeoutMs, useLocalProxy)
            }

            "httpFetchAsync" -> {
                val reqId = payload.optString("reqId", "")
                val urlStr = payload.optString("url", "")
                val ua = payload.optString("userAgent", "clash-verge/v2.2.3")
                val authToken = payload.optString("authToken", "")
                val connectTimeoutMs = payload.optInt("connectTimeoutMs", 6000)
                val useLocalProxy = payload.optBoolean("useLocalProxy", false)
                val proxyPort = payload.optInt("proxyPort", 0)
                ioExecutor.execute {
                    val resultJson = nativeHttpGet(urlStr, ua, authToken, connectTimeoutMs, useLocalProxy, proxyPort)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", runCatching { JSONObject(resultJson) }.getOrDefault(JSONObject()))
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "httpProbeAsync" -> {
                val reqId = payload.optString("reqId", "")
                val urlStr = payload.optString("url", "")
                val timeoutMs = payload.optInt("timeoutMs", 6000)
                ioExecutor.execute {
                    val resultJson = nativeHttpProbe(urlStr, timeoutMs)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", runCatching { JSONObject(resultJson) }.getOrDefault(JSONObject()))
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "httpRequestAsync" -> {
                val reqId = payload.optString("reqId", "")
                val urlStr = payload.optString("url", "")
                val methodName = payload.optString("method", "GET")
                val headersObj = payload.optJSONObject("headers")
                val bodyStr = if (payload.has("body") && !payload.isNull("body")) payload.optString("body", "") else null
                val connectTimeoutMs = payload.optInt("connectTimeoutMs", 10000)
                val useLocalProxy = payload.optBoolean("useLocalProxy", false)
                ioExecutor.execute {
                    val resultJson = nativeHttpRequest(urlStr, methodName, headersObj, bodyStr, connectTimeoutMs, useLocalProxy)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", runCatching { JSONObject(resultJson) }.getOrDefault(JSONObject()))
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "httpDownloadSpeedAsync" -> {
                val reqId = payload.optString("reqId", "")
                val urlStr = payload.optString("url", "https://speed.cloudflare.com/__down?bytes=1500000")
                val useLocalProxy = payload.optBoolean("useLocalProxy", true)
                val proxyPort = payload.optInt("proxyPort", 0)
                val timeoutMs = payload.optInt("timeoutMs", 10000)
                ioExecutor.execute {
                    val resultJson = nativeDownloadSpeed(urlStr, useLocalProxy, timeoutMs, proxyPort)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", runCatching { JSONObject(resultJson) }.getOrDefault(JSONObject()))
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "startProbeCoreAsync" -> {
                val reqId = payload.optString("reqId", "")
                val config = payload.optString("config", "{}")
                val mixedPort = payload.optInt("mixedPort", 17890)
                val apiPort = payload.optInt("apiPort", 19090)
                ioExecutor.execute {
                    val ok = AndroidCoreEngine.startProbeCore(activity.applicationContext, config, mixedPort, apiPort)
                    val data = JSONObject()
                        .put("ok", ok)
                        .put("mixedPort", mixedPort)
                        .put("apiPort", apiPort)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", data)
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "stopProbeCore" -> {
                AndroidCoreEngine.stopProbeCore()
                """{"ok":true}"""
            }

            "tcpPingAsync" -> {
                val reqId = payload.optString("reqId", "")
                val host = payload.optString("host", "")
                val port = payload.optInt("port", 443)
                val timeoutMs = payload.optInt("timeoutMs", 4000)
                ioExecutor.execute {
                    val ms = nativeTcpPing(host, port, timeoutMs)
                    val resultObj = JSONObject().put("ok", ms >= 0).put("latencyMs", ms)
                    val envelope = JSONObject()
                        .put("reqId", reqId)
                        .put("data", resultObj)
                        .toString()
                    onDispatchWebEvent("omni-native-resp", envelope)
                }
                """{"ok":true}"""
            }

            "getAppVersion" -> {
                val ver = runCatching {
                    activity.packageManager.getPackageInfo(activity.packageName, 0).versionName ?: "1.0.1"
                }.getOrDefault("1.0.1")
                JSONObject().put("ok", true).put("version", ver).toString()
            }

            "toggleFloatingWindow" -> {
                val enabled = payload.optBoolean("enabled", true)
                FloatingSpeedService.setEnabledPref(activity.applicationContext, enabled)
                if (enabled) {
                    if (!Settings.canDrawOverlays(activity)) {
                        val intent = Intent(
                            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                            Uri.parse("package:${activity.packageName}"),
                        ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                        activity.runOnUiThread { runCatching { activity.startActivity(intent) } }
                        JSONObject()
                            .put("ok", false)
                            .put("needPermission", true)
                            .put("enabled", false)
                            .put("message", "已记录开启偏好，授权悬浮窗权限后返回 App 将自动常驻显示")
                            .toString()
                    } else {
                        activity.startService(Intent(activity, FloatingSpeedService::class.java))
                        JSONObject().put("ok", true).put("enabled", true).put("message", "已开启实时网速悬浮窗（后续自动常驻）").toString()
                    }
                } else {
                    activity.stopService(Intent(activity, FloatingSpeedService::class.java))
                    JSONObject().put("ok", true).put("enabled", false).put("message", "已关闭网速悬浮窗").toString()
                }
            }

            "getFloatingWindowState" -> {
                val active = FloatingSpeedService.syncWithPreference(activity.applicationContext)
                JSONObject()
                    .put("ok", true)
                    .put("enabled", active)
                    .put("prefEnabled", FloatingSpeedService.isEnabledPref(activity.applicationContext))
                    .put("hasPermission", Settings.canDrawOverlays(activity))
                    .toString()
            }

            "requestBatteryOptimization" -> {
                val pm = activity.getSystemService(Context.POWER_SERVICE) as? PowerManager
                val ignoring = pm?.isIgnoringBatteryOptimizations(activity.packageName) ?: false
                if (!ignoring) {
                    val intent = Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:${activity.packageName}"),
                    ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                    activity.runOnUiThread { runCatching { activity.startActivity(intent) } }
                }
                JSONObject()
                    .put("ok", true)
                    .put("ignoring", ignoring)
                    .put("message", if (ignoring) "已处于后台保活白名单" else "已打开系统电池优化白名单授权页")
                    .toString()
            }

            "getBatteryOptimizationState" -> {
                val pm = activity.getSystemService(Context.POWER_SERVICE) as? PowerManager
                val ignoring = pm?.isIgnoringBatteryOptimizations(activity.packageName) ?: false
                JSONObject().put("ok", true).put("ignoring", ignoring).toString()
            }

            "getNotificationPermissionState" -> {
                val enabled = NotificationManagerCompat.from(activity).areNotificationsEnabled()
                JSONObject().put("ok", true).put("enabled", enabled).toString()
            }

            "requestNotificationPermission" -> {
                activity.runOnUiThread { onRequestNotificationPermission() }
                val enabled = NotificationManagerCompat.from(activity).areNotificationsEnabled()
                JSONObject()
                    .put("ok", true)
                    .put("enabled", enabled)
                    .put("message", if (enabled) "系统通知栏常驻管理卡片已开启" else "已弹出系统通知权限授权，允许后下拉通知栏即可常驻显示网速与管理按钮")
                    .toString()
            }

            "listInstalledApps" -> {
                val pm = activity.packageManager
                val apps = runCatching {
                    pm.getInstalledApplications(0)
                        .filter { it.packageName != activity.packageName }
                        .map { info ->
                            val isSys = (info.flags and ApplicationInfo.FLAG_SYSTEM) != 0
                            val label = runCatching { pm.getApplicationLabel(info).toString() }.getOrDefault(info.packageName)
                            Triple(info.packageName, label, isSys)
                        }
                        .sortedWith(compareBy<Triple<String, String, Boolean>> { it.third }.thenBy { it.second.lowercase() })
                }.getOrDefault(emptyList())
                val arr = JSONArray()
                for ((pkg, label, isSys) in apps) {
                    arr.put(
                        JSONObject()
                            .put("packageName", pkg)
                            .put("label", label)
                            .put("isSystem", isSys),
                    )
                }
                JSONObject().put("ok", true).put("apps", arr).toString()
            }

            "getTrafficStats" -> {
                AndroidCoreEngine.getTrafficStats().toString()
            }

            "getCoreStatus" -> {
                JSONObject()
                    .put("ok", true)
                    .put("running", AndroidCoreEngine.isRunning)
                    .put("alive", AndroidCoreEngine.isCoreAlive())
                    .put("lastError", AndroidCoreEngine.lastError ?: "")
                    .toString()
            }

            "getCoreLogs" -> {
                val arr = JSONArray()
                AndroidCoreEngine.getLogs().forEach { arr.put(it) }
                JSONObject().put("ok", true).put("logs", arr).toString()
            }

            "clearCoreLogs" -> {
                AndroidCoreEngine.clearLogs()
                """{"ok":true}"""
            }

            "httpProbe" -> {
                val urlStr = payload.optString("url", "")
                val timeoutMs = payload.optInt("timeoutMs", 6000)
                nativeHttpProbe(urlStr, timeoutMs)
            }

            "scanQrCode" -> {
                activity.runOnUiThread { onLaunchQrScan() }
                """{"ok":true}"""
            }

            "downloadAndInstallApk" -> {
                val urlStr = payload.optString("url", "")
                val fileName = payload.optString("fileName", "OmniVPN-update.apk")
                val authToken = payload.optString("authToken", "")
                if (urlStr.isBlank()) {
                    return JSONObject().put("ok", false).put("error", "下载地址为空").toString()
                }
                ioExecutor.execute {
                    downloadAndInstallApkAsync(urlStr, fileName, authToken)
                }
                JSONObject().put("ok", true).put("message", "已开始在应用内下载安装包").toString()
            }

            "readClipboard" -> {
                var text = ""
                val latch = java.util.concurrent.CountDownLatch(1)
                activity.runOnUiThread {
                    runCatching {
                        val cm = activity.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                        val clip = cm.primaryClip
                        if (clip != null && clip.itemCount > 0) {
                            text = clip.getItemAt(0).coerceToText(activity)?.toString() ?: ""
                        }
                    }
                    latch.countDown()
                }
                runCatching { latch.await(2, java.util.concurrent.TimeUnit.SECONDS) }
                JSONObject().put("ok", true).put("text", text).toString()
            }

            "writeClipboard" -> {
                val text = payload.optString("text", "")
                activity.runOnUiThread {
                    runCatching {
                        val cm = activity.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                        cm.setPrimaryClip(ClipData.newPlainText("OmniVPN", text))
                    }
                }
                """{"ok":true}"""
            }

            "tcpPing" -> {
                val host = payload.optString("host", "")
                val port = payload.optInt("port", 443)
                val timeoutMs = payload.optInt("timeoutMs", 4000)
                val ms = nativeTcpPing(host, port, timeoutMs)
                JSONObject().put("ok", ms >= 0).put("latencyMs", ms).toString()
            }

            "consumePendingImport" -> {
                val content = pendingImportProvider() ?: ""
                JSONObject().put("ok", true).put("text", content).toString()
            }

            else -> """{"ok":true}"""
        }
    }

    private fun openPossiblyProxiedConnection(urlStr: String, useLocalProxy: Boolean, proxyPortOverride: Int = 0): HttpURLConnection {
        val url = URL(urlStr)
        val isLocal = url.host == "127.0.0.1" || url.host == "localhost"
        if (!isLocal && proxyPortOverride > 0) {
            val proxy = Proxy(Proxy.Type.HTTP, InetSocketAddress("127.0.0.1", proxyPortOverride))
            return url.openConnection(proxy) as HttpURLConnection
        }
        return if (useLocalProxy && !isLocal && AndroidCoreEngine.isRunning) {
            val proxy = Proxy(Proxy.Type.HTTP, InetSocketAddress("127.0.0.1", AndroidCoreEngine.activeMixedPort))
            url.openConnection(proxy) as HttpURLConnection
        } else {
            url.openConnection() as HttpURLConnection
        }
    }

    /** 通用无 CORS 原生 HTTP 请求（支持 GET/POST/PUT，供 Android WebDAV / GitHub Gist / OmniSync 同步使用） */
    private fun nativeHttpRequest(
        urlStr: String,
        methodName: String,
        headersObj: JSONObject?,
        bodyStr: String?,
        connectTimeoutMs: Int = 10000,
        useLocalProxy: Boolean = false,
    ): String {
        val out = JSONObject()
        if (urlStr.isBlank()) return out.put("ok", false).put("status", 0).put("error", "URL为空").toString()
        var conn: HttpURLConnection? = null
        return try {
            conn = openPossiblyProxiedConnection(urlStr, useLocalProxy)
            conn.instanceFollowRedirects = true
            conn.connectTimeout = connectTimeoutMs.coerceIn(2000, 15000)
            conn.readTimeout = (connectTimeoutMs + 5000).coerceIn(4000, 20000)
            val upper = methodName.uppercase()
            conn.requestMethod = if (upper == "PATCH") "POST" else upper
            conn.setRequestProperty("User-Agent", "OmniVPN-Sync/1.0.1")
            if (headersObj != null) {
                val keys = headersObj.keys()
                while (keys.hasNext()) {
                    val k = keys.next()
                    conn.setRequestProperty(k, headersObj.optString(k, ""))
                }
            }
            if (bodyStr != null && (upper == "POST" || upper == "PUT" || upper == "PATCH")) {
                conn.doOutput = true
                conn.outputStream.use { it.write(bodyStr.toByteArray(Charsets.UTF_8)) }
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val text = stream?.let { BufferedReader(InputStreamReader(it, Charsets.UTF_8)).use { r -> r.readText() } } ?: ""
            out.put("ok", code in 200..299).put("status", code).put("text", text).toString()
        } catch (e: Exception) {
            out.put("ok", false).put("status", 0).put("text", "").put("error", e.message ?: e.toString()).toString()
        } finally {
            runCatching { conn?.disconnect() }
        }
    }

    private fun nativeHttpGet(
        urlStr: String,
        userAgent: String,
        authToken: String = "",
        connectTimeoutMs: Int = 6000,
        useLocalProxy: Boolean = false,
        proxyPortOverride: Int = 0,
    ): String {
        val out = JSONObject()
        if (urlStr.isBlank()) {
            return out.put("ok", false).put("error", "URL 为空").toString()
        }
        return try {
            var currentUrl = urlStr
            var redirects = 0
            var conn: HttpURLConnection
            while (true) {
                conn = openPossiblyProxiedConnection(currentUrl, useLocalProxy, proxyPortOverride)
                conn.instanceFollowRedirects = false
                conn.connectTimeout = connectTimeoutMs.coerceIn(1500, 15000)
                conn.readTimeout = (connectTimeoutMs + 4000).coerceIn(3000, 18000)
                conn.requestMethod = "GET"
                conn.setRequestProperty("User-Agent", userAgent)
                conn.setRequestProperty("Accept", "*/*")
                if (authToken.isNotBlank() && redirects == 0) {
                    conn.setRequestProperty("Authorization", "Bearer $authToken")
                }
                val code = conn.responseCode
                if (code in 301..308 && redirects < 5) {
                    val loc = conn.getHeaderField("Location")
                    conn.disconnect()
                    if (!loc.isNullOrBlank()) {
                        currentUrl = URL(URL(currentUrl), loc).toString()
                        redirects++
                        continue
                    }
                }
                break
            }
            val code = conn.responseCode
            val stream = if (code in 200..299) conn.inputStream else conn.errorStream
            val body = stream?.use { ins ->
                val maxBytes = 131072
                val baos = java.io.ByteArrayOutputStream()
                val buf = ByteArray(8192)
                var total = 0
                while (total < maxBytes) {
                    val r = ins.read(buf, 0, minOf(buf.size, maxBytes - total))
                    if (r <= 0) break
                    baos.write(buf, 0, r)
                    total += r
                }
                baos.toString("UTF-8")
            } ?: ""
            val userInfo = conn.getHeaderField("Subscription-Userinfo") ?: conn.getHeaderField("subscription-userinfo") ?: ""
            val disp = conn.getHeaderField("Content-Disposition") ?: ""
            val originatingUrl = conn.getHeaderField("X-Originating-URL") ?: conn.getHeaderField("x-originating-url") ?: ""
            conn.disconnect()
            out.put("ok", code in 200..299)
                .put("status", code)
                .put("body", body)
                .put("finalUrl", currentUrl)
                .put("originatingUrl", originatingUrl)
                .put("userInfo", userInfo)
                .put("contentDisposition", disp)
                .toString()
        } catch (e: Exception) {
            out.put("ok", false).put("status", 0).put("error", e.message ?: e.toString()).toString()
        }
    }

    /** 经本机代理隧道执行真实下行带宽测速（避免 Android WebView fetch 绕过 VPN） */
    private fun nativeDownloadSpeed(urlStr: String, useLocalProxy: Boolean, timeoutMs: Int = 10000, proxyPortOverride: Int = 0): String {
        val out = JSONObject()
        var conn: HttpURLConnection? = null
        val t0 = System.currentTimeMillis()
        return try {
            val viaProxy = proxyPortOverride > 0 || (useLocalProxy && AndroidCoreEngine.isRunning)
            conn = openPossiblyProxiedConnection(urlStr, viaProxy, proxyPortOverride)
            conn.instanceFollowRedirects = true
            conn.connectTimeout = timeoutMs.coerceIn(3000, 12000)
            conn.readTimeout = timeoutMs.coerceIn(4000, 15000)
            conn.requestMethod = "GET"
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36")
            val code = conn.responseCode
            if (code !in 200..399) {
                return out.put("ok", false).put("mbps", -1).put("status", code).put("viaProxy", viaProxy).toString()
            }
            var totalBytes = 0L
            conn.inputStream.use { ins ->
                val buf = ByteArray(16384)
                while (true) {
                    val r = ins.read(buf)
                    if (r <= 0) break
                    totalBytes += r
                }
            }
            val elapsedMs = (System.currentTimeMillis() - t0).coerceAtLeast(1L)
            val mbps = Math.round(((totalBytes * 8.0) / (elapsedMs / 1000.0) / 1_000_000.0) * 10.0) / 10.0
            out.put("ok", totalBytes > 0)
                .put("mbps", mbps)
                .put("bytes", totalBytes)
                .put("durationMs", elapsedMs)
                .put("viaProxy", viaProxy)
                .toString()
        } catch (e: Exception) {
            out.put("ok", false).put("mbps", -1).put("error", e.message ?: e.toString()).toString()
        } finally {
            runCatching { conn?.disconnect() }
        }
    }

    private fun downloadAndInstallApkAsync(urlStr: String, fileName: String, authToken: String) {
        try {
            var currentUrl = urlStr
            var redirects = 0
            var conn: HttpURLConnection
            while (true) {
                conn = URL(currentUrl).openConnection() as HttpURLConnection
                conn.instanceFollowRedirects = false
                conn.connectTimeout = 15000
                conn.readTimeout = 30000
                conn.requestMethod = "GET"
                conn.setRequestProperty("User-Agent", "OmniVPN-Updater")
                if (authToken.isNotBlank() && redirects == 0) {
                    conn.setRequestProperty("Authorization", "Bearer $authToken")
                }
                val code = conn.responseCode
                if (code in 301..308 && redirects < 6) {
                    val loc = conn.getHeaderField("Location")
                    conn.disconnect()
                    if (!loc.isNullOrBlank()) {
                        currentUrl = URL(URL(currentUrl), loc).toString()
                        redirects++
                        continue
                    }
                }
                break
            }

            if (conn.responseCode !in 200..299) {
                onDispatchWebEvent(
                    "omni-update-error",
                    JSONObject().put("message", "下载失败: HTTP ${conn.responseCode}").toString(),
                )
                conn.disconnect()
                return
            }

            val total = conn.contentLengthLong
            val updateDir = File(activity.cacheDir, "updates").apply { mkdirs() }
            val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_")
            val targetFile = File(updateDir, if (safeName.endsWith(".apk")) safeName else "$safeName.apk")

            conn.inputStream.use { input ->
                FileOutputStream(targetFile).use { output ->
                    val buf = ByteArray(16 * 1024)
                    var downloaded = 0L
                    var lastPct = -1
                    while (true) {
                        val read = input.read(buf)
                        if (read <= 0) break
                        output.write(buf, 0, read)
                        downloaded += read
                        val pct = if (total > 0) ((downloaded * 100) / total).toInt().coerceIn(0, 100) else 0
                        if (pct != lastPct) {
                            lastPct = pct
                            onDispatchWebEvent(
                                "omni-update-progress",
                                JSONObject()
                                    .put("percent", pct)
                                    .put("downloadedBytes", downloaded)
                                    .put("totalBytes", total)
                                    .toString(),
                            )
                        }
                    }
                }
            }
            conn.disconnect()

            onDispatchWebEvent(
                "omni-update-progress",
                JSONObject().put("percent", 100).put("downloadedBytes", targetFile.length()).put("totalBytes", targetFile.length()).toString(),
            )

            // 使用 FileProvider 直接在应用内拉起系统包安装器（不跳浏览器）
            val apkUri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", targetFile)
            val installIntent = Intent(Intent.ACTION_VIEW).apply {
                setDataAndType(apkUri, "application/vnd.android.package-archive")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            activity.runOnUiThread {
                runCatching { activity.startActivity(installIntent) }
            }
        } catch (e: Exception) {
            onDispatchWebEvent(
                "omni-update-error",
                JSONObject().put("message", e.message ?: e.toString()).toString(),
            )
        }
    }

    private fun nativeTcpPing(host: String, port: Int, timeoutMs: Int): Int {
        if (host.isBlank() || port <= 0) return -1
        return try {
            val start = System.currentTimeMillis()
            Socket().use { socket ->
                socket.connect(InetSocketAddress(host, port), timeoutMs)
            }
            maxOf(1, (System.currentTimeMillis() - start).toInt())
        } catch (_: Exception) {
            -1
        }
    }

    /** 原生 HTTP/HTTPS 端到端真测速（VPN 运行时显式经 127.0.0.1:<mixedPort> 代理，避免被自身防回环规则绕过） */
    private fun nativeHttpProbe(urlStr: String, timeoutMs: Int): String {
        val out = JSONObject()
        if (urlStr.isBlank()) return out.put("ok", false).put("status", 0).put("latencyMs", -1).put("error", "URL为空").toString()
        val start = System.currentTimeMillis()
        var conn: HttpURLConnection? = null
        return try {
            conn = openPossiblyProxiedConnection(urlStr, useLocalProxy = true)
            conn.instanceFollowRedirects = false
            conn.connectTimeout = timeoutMs
            conn.readTimeout = timeoutMs
            conn.requestMethod = "GET"
            conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) OmniVPN/1.0.0")
            val code = conn.responseCode
            val ms = maxOf(1, (System.currentTimeMillis() - start).toInt())
            out.put("ok", code in 200..399)
                .put("status", code)
                .put("latencyMs", ms)
                .toString()
        } catch (e: Exception) {
            out.put("ok", false)
                .put("status", 0)
                .put("latencyMs", -1)
                .put("error", e.message ?: e.javaClass.simpleName)
                .toString()
        } finally {
            runCatching { conn?.disconnect() }
        }
    }
}
