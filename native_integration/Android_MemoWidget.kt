package com.mydiary.app.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.mydiary.app.R
import com.mydiary.app.MemoPopupActivity

/**
 * [Android Widget Integraton Code]
 * 
 * This file demonstrates how to create a Home Screen Widget that connects to the Web App.
 * 
 * 1. Add this provider to AndroidManifest.xml:
 *    <receiver android:name=".widget.MemoWidgetProvider" >
 *        <intent-filter>
 *            <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
 *        </intent-filter>
 *        <meta-data android:name="android.appwidget.provider" android:resource="@xml/memo_widget_info" />
 *    </receiver>
 *
 * 2. Create the layout (res/layout/widget_memo.xml) with a button ID @id/btn_write_memo
 * 
 * 3. Requires a companion Activity (MemoPopupActivity) to handle the WebView input.
 */

class MemoWidgetProvider : AppWidgetProvider() {

    override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
        // Perform this loop for every App Widget that belongs to this provider
        for (appWidgetId in appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId)
        }
    }

    companion object {
        fun updateAppWidget(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int) {
            // Construct the RemoteViews object
            val views = RemoteViews(context.packageName, R.layout.widget_memo)

            // DATA COLLECTION:
            // Standard Widgets cannot read Chrome LocalStorage. 
            // To display data, you must use a SharedPreference or Room Database that is synced 
            // with the Web App content (via JavascriptInterface in the main Activity).
            
            // ACTION: Open "Quick Write" Interface
            // We use a PendingIntent to launch a transparent Activity covering the screen
            // effectively simulating a "widget input".
            
            val intent = Intent(context, MemoPopupActivity::class.java)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            
            val pendingIntent = PendingIntent.getActivity(
                context, 
                0, 
                intent, 
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            // Attach an on-click listener to the button
            views.setOnClickPendingIntent(R.id.btn_write_memo, pendingIntent)

            // Instruct the widget manager to update the widget
            appWidgetManager.updateAppWidget(appWidgetId, views)
        }
    }
}

/* 
 * --- Helper Activity (MemoPopupActivity.kt) ---
 * Should be declared in AndroidManifest with android:theme="@style/Theme.AppCompat.Dialog"
 */
/*
class MemoPopupActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_memo_popup)

        val webView = findViewById<WebView>(R.id.webview)
        webView.settings.javaScriptEnabled = true
        webView.settings.domStorageEnabled = true // Vital for LocalStorage
        
        // Load the specific lightweight widget HTML
        // For a packaged app (Capacitor/Cordova), use: file:///android_asset/public/widget_memo.html
        // For a hosted PWA, use: https://your-diary-url.com/widget_memo.html
        webView.loadUrl("file:///android_asset/widget_memo.html") 
    }
}
*/
