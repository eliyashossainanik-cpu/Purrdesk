package com.purrdesk.app

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.text.TextUtils
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONArray

@CapacitorPlugin(name = "PurrDeskFocusShield")
class FocusShieldPlugin : Plugin() {

    @PluginMethod
    fun setGuardState(call: PluginCall) {
        val active = call.getBoolean("active", false) ?: false
        val appsArr: JSArray = call.getArray("apps") ?: JSArray()
        val appsSet = mutableSetOf<String>()
        for (i in 0 until appsArr.length()) {
            val raw = appsArr.optString(i, "").trim().lowercase()
            if (raw.isNotEmpty()) {
                appsSet.add(raw)
            }
        }

        val prefs = context.getSharedPreferences(
            FocusShieldAccessibilityService.PREFS_NAME,
            Context.MODE_PRIVATE
        )
        prefs.edit()
            .putBoolean(FocusShieldAccessibilityService.KEY_ACTIVE, active)
            .putStringSet(FocusShieldAccessibilityService.KEY_BLOCKED_APPS, appsSet)
            .apply()

        val ret = JSObject().apply {
            put("ok", true)
            put("active", active)
            put("count", appsSet.size)
        }
        call.resolve(ret)
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val ret = JSObject().apply {
            put("supported", true)
            put("accessibilityEnabled", isAccessibilityServiceEnabled())
        }
        call.resolve(ret)
    }

    @PluginMethod
    fun openAccessibilitySettings(call: PluginCall) {
        try {
            val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            call.resolve(JSObject().put("ok", true))
        } catch (e: Exception) {
            call.reject("Could not open Accessibility settings: ${e.message}")
        }
    }

    @PluginMethod
    fun consumePendingSwats(call: PluginCall) {
        val prefs = context.getSharedPreferences(
            FocusShieldAccessibilityService.PREFS_NAME,
            Context.MODE_PRIVATE
        )
        val raw = prefs.getString(FocusShieldAccessibilityService.KEY_PENDING_SWATS, "[]") ?: "[]"
        prefs.edit().putString(FocusShieldAccessibilityService.KEY_PENDING_SWATS, "[]").apply()

        val resultArr = JSArray()
        try {
            val parsed = JSONArray(raw)
            for (i in 0 until parsed.length()) {
                val obj = parsed.optJSONObject(i) ?: continue
                val entry = JSObject().apply {
                    put("target", obj.optString("target", "App"))
                    put("kind", obj.optString("kind", "app"))
                    put("at", obj.optLong("at", System.currentTimeMillis()))
                }
                resultArr.put(entry)
            }
        } catch (_: Exception) {
            // Ignore malformed queue
        }

        call.resolve(JSObject().put("swats", resultArr))
    }

    private fun isAccessibilityServiceEnabled(): Boolean {
        val expected = ComponentName(context, FocusShieldAccessibilityService::class.java)
            .flattenToString()
        val enabledServices = Settings.Secure.getString(
            context.contentResolver,
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false

        val splitter = TextUtils.SimpleStringSplitter(':')
        splitter.setString(enabledServices)
        while (splitter.hasNext()) {
            val component = splitter.next()
            if (component.equals(expected, ignoreCase = true)) {
                return true
            }
        }
        return false
    }
}
