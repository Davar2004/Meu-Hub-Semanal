package com.meuhub.semanal

import android.app.Activity
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import android.widget.Toast

class MainActivity : Activity() {

    private var autoLaunched = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        autoLaunched = savedInstanceState?.getBoolean("autoLaunched", false) ?: false

        val btnOpen = findViewById<Button>(R.id.btn_open_hub)
        val editToken = findViewById<EditText>(R.id.edit_widget_token)
        val btnSave = findViewById<Button>(R.id.btn_save_token)
        val txtStatus = findViewById<TextView>(R.id.txt_status)

        val currentToken = HubConfig.getToken(this)
        if (currentToken.isNotEmpty()) {
            editToken.setText(currentToken)
            txtStatus.text = "Token configurado. Você já pode adicionar o widget na tela inicial."
        }

        btnOpen.setOnClickListener {
            HubConfig.openHubInCustomTab(this)
        }

        btnSave.setOnClickListener {
            val saved = HubConfig.saveToken(this, editToken.text.toString())
            if (saved.isEmpty()) {
                Toast.makeText(this, "Cole o link ou token da aba Ajustes.", Toast.LENGTH_SHORT).show()
            } else {
                editToken.setText(saved)
                txtStatus.text = "Token salvo! Atualizando widget..."
                HubWidgetProvider.triggerUpdateAll(this)
                Toast.makeText(this, "Widget atualizado!", Toast.LENGTH_SHORT).show()
            }
        }

        val openConfigOnly = intent?.getBooleanExtra("open_config", false) ?: false
        if (!openConfigOnly && !autoLaunched) {
            autoLaunched = true
            HubConfig.openHubInCustomTab(this)
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putBoolean("autoLaunched", autoLaunched)
    }
}
