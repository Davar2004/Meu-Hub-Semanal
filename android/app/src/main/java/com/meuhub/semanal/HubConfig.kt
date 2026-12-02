package com.meuhub.semanal

import android.content.Context
import android.graphics.Color
import android.net.Uri
import androidx.browser.customtabs.CustomTabColorSchemeParams
import androidx.browser.customtabs.CustomTabsIntent

object HubConfig {
    const val WEB_APP_URL = "https://meuhubsemana-virid.vercel.app"
    const val SUPABASE_RPC_URL = "https://mhgjpamsazrqivzotutq.supabase.co/rest/v1/rpc/get_widget_summary"
    const val SUPABASE_ANON_KEY = "sb_publishable_gCXizeVEeksFJEPyzhSjSw_jNsYlfNl"

    private const val PREFS_NAME = "meu_hub_prefs"
    private const val KEY_WIDGET_TOKEN = "widget_token"

    fun saveToken(context: Context, rawInput: String): String {
        val cleaned = extractToken(rawInput)
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_WIDGET_TOKEN, cleaned)
            .apply()
        return cleaned
    }

    fun getToken(context: Context): String {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            .getString(KEY_WIDGET_TOKEN, "") ?: ""
    }

    fun extractToken(raw: String): String {
        val trimmed = raw.trim()
        val marker = "token="
        val idx = trimmed.indexOf(marker)
        if (idx >= 0) {
            val after = trimmed.substring(idx + marker.length)
            val amp = after.indexOf('&')
            return (if (amp >= 0) after.substring(0, amp) else after).trim()
        }
        return trimmed
    }

    fun openHubInCustomTab(context: Context) {
        val darkColors = CustomTabColorSchemeParams.Builder()
            .setToolbarColor(Color.parseColor("#020617"))
            .setNavigationBarColor(Color.parseColor("#020617"))
            .build()

        val intent = CustomTabsIntent.Builder()
            .setDefaultColorSchemeParams(darkColors)
            .setShowTitle(false)
            .setUrlBarHidingEnabled(true)
            .build()

        intent.launchUrl(context, Uri.parse(WEB_APP_URL))
    }
}
