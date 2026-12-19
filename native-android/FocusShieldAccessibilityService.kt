package com.purrdesk.app

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Handler
import android.os.Looper
import android.view.accessibility.AccessibilityEvent
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject

/**
 * PurrDesk native Kotlin Focus Shield.
 *
 * Privacy-first: canRetrieveWindowContent is false — it ONLY checks the foreground
 * app's package name when a window switches while the Focus/Stopwatch timer is running.
 * It NEVER reads screen text, messages, passwords, or keystrokes.
 */
class FocusShieldAccessibilityService : AccessibilityService() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var lastBlockedPkg: String = ""
    private var lastBlockedAt: Long = 0L

    private val protectedPackages = setOf(
        "com.android.systemui",
        "com.android.settings",
        "com.android.permissioncontroller",
        "com.google.android.packageinstaller",
        "com.android.packageinstaller",
        "com.android.phone",
        "com.android.server.telecom"
    )

    private val aliasToPackages = mapOf(
        "instagram" to listOf("com.instagram.android", "com.instagram.lite"),
        "youtube" to listOf("com.google.android.youtube", "app.revanced.android.youtube"),
        "tiktok" to listOf("com.zhiliaoapp.musically", "com.ss.android.ugc.trill", "com.zhiliaoapp.musically.go"),
        "facebook" to listOf("com.facebook.katana", "com.facebook.lite", "com.facebook.orca"),
        "messenger" to listOf("com.facebook.orca"),
        "twitter" to listOf("com.twitter.android"),
        "x" to listOf("com.twitter.android"),
        "reddit" to listOf("com.reddit.frontpage"),
        "discord" to listOf("com.discord"),
        "netflix" to listOf("com.netflix.mediaclient"),
        "whatsapp" to listOf("com.whatsapp", "com.whatsapp.w4b"),
        "spotify" to listOf("com.spotify.music"),
        "roblox" to listOf("com.roblox.client"),
        "snapchat" to listOf("com.snapchat.android"),
        "twitch" to listOf("tv.twitch.android.app"),
        "telegram" to listOf("org.telegram.messenger"),
        "chrome" to listOf("com.android.chrome")
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        if (event == null || event.eventType != AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) return
        val pkgName = event.packageName?.toString()?.lowercase()?.trim() ?: return
        if (pkgName.isEmpty()) return

        // Never block PurrDesk itself, Settings, SystemUI, or user's Home launcher
        if (pkgName == packageName || protectedPackages.contains(pkgName) || isLauncherPackage(pkgName)) {
            return
        }

        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val active = prefs.getBoolean(KEY_ACTIVE, false)
        if (!active) return

        val rawBlocked = prefs.getStringSet(KEY_BLOCKED_APPS, emptySet()) ?: emptySet()
        if (rawBlocked.isEmpty()) return

        val matchedLabel = findBlockedMatch(pkgName, rawBlocked) ?: return

        val now = System.currentTimeMillis()
        if (pkgName == lastBlockedPkg && now - lastBlockedAt < 1800L) {
            return
        }
        lastBlockedPkg = pkgName
        lastBlockedAt = now

        // Record swat so PurrDesk JS UI can sync count & log on resume
        recordPendingSwat(prefs, matchedLabel, now)

        // Swat user safely back to the Home screen
        performGlobalAction(GLOBAL_ACTION_HOME)

        mainHandler.post {
            Toast.makeText(
                applicationContext,
                "Bap! PurrDesk closed $matchedLabel — stay focused!",
                Toast.LENGTH_SHORT
            ).show()
        }
    }

    override fun onInterrupt() {
        // Nothing to release
    }

    private fun findBlockedMatch(pkgName: String, blockedSet: Set<String>): String? {
        for (entry in blockedSet) {
            val clean = entry.trim().lowercase().removeSuffix(".exe")
            if (clean.isEmpty()) continue
            if (pkgName == clean) return clean
            val mapped = aliasToPackages[clean]
            if (mapped != null && mapped.contains(pkgName)) {
                return clean.replaceFirstChar { it.uppercase() }
            }
            // Also match reverse-domain fragments for custom app entries (e.g. "pubg" -> "com.tencent.ig")
            if (clean.length >= 4 && pkgName.contains(".$clean")) {
                return clean.replaceFirstChar { it.uppercase() }
            }
        }
        return null
    }

    private fun isLauncherPackage(pkg: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
            }
            val resolveInfo = packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            resolveInfo?.activityInfo?.packageName?.equals(pkg, ignoreCase = true) == true
        } catch (_: Exception) {
            false
        }
    }

    private fun recordPendingSwat(prefs: android.content.SharedPreferences, target: String, at: Long) {
        try {
            val existingRaw = prefs.getString(KEY_PENDING_SWATS, "[]") ?: "[]"
            val arr = JSONArray(existingRaw)
            val item = JSONObject().apply {
                put("target", target)
                put("kind", "app")
                put("at", at)
            }
            arr.put(item)
            // Keep max 30 pending entries
            val trimmed = JSONArray()
            val start = maxOf(0, arr.length() - 30)
            for (i in start until arr.length()) {
                trimmed.put(arr.get(i))
            }
            prefs.edit().putString(KEY_PENDING_SWATS, trimmed.toString()).apply()
        } catch (_: Exception) {
            // Ignore malformed JSON gracefully
        }
    }

    companion object {
        const val PREFS_NAME = "purrdesk_focus_shield"
        const val KEY_ACTIVE = "active"
        const val KEY_BLOCKED_APPS = "blocked_apps"
        const val KEY_PENDING_SWATS = "pending_swats"
    }
}
