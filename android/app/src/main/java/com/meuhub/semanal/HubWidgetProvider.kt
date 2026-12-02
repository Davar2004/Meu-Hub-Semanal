package com.meuhub.semanal

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

class HubWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(
        context: Context,
        appWidgetManager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val pendingResult = goAsync()
        executor.execute {
            try {
                updateWidgetsNow(context, appWidgetManager, appWidgetIds)
            } finally {
                pendingResult.finish()
            }
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        if (intent.action == ACTION_REFRESH) {
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, HubWidgetProvider::class.java))
            if (ids.isNotEmpty()) {
                val pendingResult = goAsync()
                executor.execute {
                    try {
                        updateWidgetsNow(context, mgr, ids)
                    } finally {
                        pendingResult.finish()
                    }
                }
            }
        }
    }

    private fun updateWidgetsNow(
        context: Context,
        manager: AppWidgetManager,
        appWidgetIds: IntArray
    ) {
        val token = HubConfig.getToken(context)
        val views = RemoteViews(context.packageName, R.layout.widget_hub)

        // Clique no corpo do widget abre o Hub
        val openHubIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val openHubPi = PendingIntent.getActivity(
            context,
            100,
            openHubIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widget_root, openHubPi)

        // Clique no ícone ⚙ abre tela de configuração do token
        val configIntent = Intent(context, MainActivity::class.java).apply {
            putExtra("open_config", true)
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }
        val configPi = PendingIntent.getActivity(
            context,
            101,
            configIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widget_btn_config, configPi)

        // Clique no ícone ↻ força atualização imediata
        val refreshIntent = Intent(context, HubWidgetProvider::class.java).apply {
            action = ACTION_REFRESH
        }
        val refreshPi = PendingIntent.getBroadcast(
            context,
            102,
            refreshIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        views.setOnClickPendingIntent(R.id.widget_btn_refresh, refreshPi)

        if (token.isEmpty()) {
            views.setTextViewText(R.id.widget_date, "Sem token")
            views.setTextViewText(R.id.widget_workout, "🏋️ Configure o Widget")
            views.setTextViewText(R.id.widget_workouts_week, "")
            views.setTextViewText(R.id.widget_habits, "")
            views.setTextViewText(R.id.widget_tasks_header, "CONFIGURAÇÃO")
            views.setTextViewText(
                R.id.widget_tasks,
                "Toque em ⚙ acima e cole o link que aparece na aba Ajustes do seu Meu Hub Semanal."
            )
            views.setTextViewText(R.id.widget_focus, "Aguardando conexão")
        } else {
            try {
                val json = fetchSummary(token)
                bindData(views, json)
            } catch (e: Exception) {
                views.setTextViewText(R.id.widget_date, "Sem conexão")
                views.setTextViewText(R.id.widget_tasks_header, "ERRO AO ATUALIZAR")
                views.setTextViewText(
                    R.id.widget_tasks,
                    "Verifique a internet ou o token em ⚙ e toque em ↻."
                )
            }
        }

        for (id in appWidgetIds) {
            manager.updateAppWidget(id, views)
        }
    }

    private fun fetchSummary(token: String): JSONObject {
        val url = URL(HubConfig.SUPABASE_RPC_URL)
        val conn = (url.openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 12000
            readTimeout = 12000
            doOutput = true
            setRequestProperty("apikey", HubConfig.SUPABASE_ANON_KEY)
            setRequestProperty("Authorization", "Bearer ${HubConfig.SUPABASE_ANON_KEY}")
            setRequestProperty("Content-Type", "application/json")
        }

        val payload = JSONObject().put("p_token", token).toString()
        OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(payload) }

        val code = conn.responseCode
        val stream = if (code in 200..299) conn.inputStream else conn.errorStream
        val body = stream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        conn.disconnect()

        if (code !in 200..299) {
            throw RuntimeException("HTTP $code: $body")
        }
        return JSONObject(body)
    }

    private fun bindData(views: RemoteViews, data: JSONObject) {
        val rawDate = data.optString("date", "")
        val formattedDate = if (rawDate.length == 10) {
            "${rawDate.substring(8, 10)}/${rawDate.substring(5, 7)}/${rawDate.substring(0, 4)}"
        } else {
            rawDate
        }
        views.setTextViewText(R.id.widget_date, formattedDate)

        val workout = data.optJSONObject("today_workout")
        val wCode = workout?.optString("code", "Descanso") ?: "Descanso"
        val wName = workout?.optString("name", "Dia de descanso") ?: "Dia de descanso"
        val workoutLabel = if (wCode.equals("Descanso", ignoreCase = true)) {
            "🧘 $wName"
        } else {
            "🏋️ Treino $wCode — $wName"
        }
        views.setTextViewText(R.id.widget_workout, workoutLabel)

        val stats = data.optJSONObject("week_stats")
        val workoutsDone = stats?.optInt("workouts_done", 0) ?: 0
        val focusMins = stats?.optInt("focus_minutes", 0) ?: 0
        views.setTextViewText(R.id.widget_workouts_week, "$workoutsDone/sem")
        views.setTextViewText(R.id.widget_focus, "Foco: ${formatMinutes(focusMins)}")

        val habitsArr = data.optJSONArray("habits_today")
        val habitsBuilder = StringBuilder()
        if (habitsArr != null) {
            for (i in 0 until habitsArr.length()) {
                val h = habitsArr.optJSONObject(i) ?: continue
                val icon = h.optString("icon", "•")
                val name = h.optString("name", "")
                val done = h.optBoolean("completed", false)
                if (i > 0) habitsBuilder.append("   ")
                habitsBuilder.append(if (done) "✓ " else "○ ")
                habitsBuilder.append(icon).append(" ").append(name)
            }
        }
        views.setTextViewText(R.id.widget_habits, habitsBuilder.toString())

        val tasksArr = data.optJSONArray("pending_tasks")
        val taskCount = tasksArr?.length() ?: 0
        views.setTextViewText(R.id.widget_tasks_header, "PENDÊNCIAS ($taskCount)")

        if (taskCount == 0) {
            views.setTextViewText(R.id.widget_tasks, "✅ Tudo em dia por hoje!")
        } else {
            val sb = StringBuilder()
            for (i in 0 until minOf(taskCount, 6)) {
                val t = tasksArr!!.optJSONObject(i) ?: continue
                val title = t.optString("title", "")
                val priority = t.optString("priority", "media")
                val bullet = if (priority == "alta") "🔴 " else "• "
                if (i > 0) sb.appendLine()
             sb.append(bullet)
             sb.append(title)
            }
            views.setTextViewText(R.id.widget_tasks, sb.toString())
        }
    }

    private fun formatMinutes(total: Int): String {
        val h = total / 60
        val m = total % 60
        return when {
            h == 0 -> "${m}min"
            m == 0 -> "${h}h"
            else -> "${h}h ${m}min"
        }
    }

    companion object {
        const val ACTION_REFRESH = "com.meuhub.semanal.ACTION_REFRESH"
        private val executor = Executors.newSingleThreadExecutor()

        fun triggerUpdateAll(context: Context) {
            val intent = Intent(context, HubWidgetProvider::class.java).apply {
                action = ACTION_REFRESH
            }
            context.sendBroadcast(intent)
        }
    }
}
