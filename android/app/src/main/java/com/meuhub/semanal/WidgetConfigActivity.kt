package com.meuhub.semanal

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.Toast

class WidgetConfigActivity : Activity() {

    private var appWidgetId = AppWidgetManager.INVALID_APPWIDGET_ID

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setResult(RESULT_CANCELED)
        setContentView(R.layout.activity_widget_config)

        appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID,
            AppWidgetManager.INVALID_APPWIDGET_ID
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID

        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }

        val editToken = findViewById<EditText>(R.id.config_edit_token)
        val btnConfirm = findViewById<Button>(R.id.config_btn_confirm)

        val existing = HubConfig.getToken(this)
        if (existing.isNotEmpty()) {
            editToken.setText(existing)
        }

        btnConfirm.setOnClickListener {
            val saved = HubConfig.saveToken(this, editToken.text.toString())
            if (saved.isEmpty()) {
                Toast.makeText(this, "Cole o link do widget que está na aba Ajustes.", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            HubWidgetProvider.triggerUpdateAll(this)

            val resultValue = Intent().apply {
                putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)
            }
            setResult(RESULT_OK, resultValue)
            finish()
        }
    }
}
