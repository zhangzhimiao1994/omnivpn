package com.omnivpn.app.vpn

import android.content.Intent
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import com.omnivpn.app.MainActivity
import com.omnivpn.app.core.AndroidCoreEngine

/**
 * Android 下拉控制中心快捷开关磁贴
 */
class OmniTileService : TileService() {
    override fun onStartListening() {
        super.onStartListening()
        refreshTile()
    }

    override fun onClick() {
        super.onClick()
        if (AndroidCoreEngine.isRunning) {
            val stopIntent = Intent(this, OmniVpnService::class.java).apply {
                action = OmniVpnService.ACTION_STOP
            }
            startService(stopIntent)
            refreshTile(false)
        } else {
            val openIntent = Intent(this, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                val pi = android.app.PendingIntent.getActivity(
                    this,
                    2,
                    openIntent,
                    android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE,
                )
                startActivityAndCollapse(pi)
            } else {
                @Suppress("DEPRECATION")
                startActivityAndCollapse(openIntent)
            }
        }
    }

    private fun refreshTile(running: Boolean = AndroidCoreEngine.isRunning) {
        val tile = qsTile ?: return
        tile.label = "OmniVPN"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = if (running) AndroidCoreEngine.activeNodeName else "未连接"
        }
        tile.state = if (running) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.updateTile()
    }
}
