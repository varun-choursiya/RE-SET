package com.reset.lifeos;

import android.content.Intent;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.splashscreen.SplashScreen;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.reset.lifeos.health.HealthConnectPlugin;
import com.reset.lifeos.widgets.ResetWidgetStore;
import com.reset.lifeos.widgets.WidgetBridgePlugin;
import com.reset.lifeos.widgets.WidgetThemeKt;

public class MainActivity extends BridgeActivity {

    private static final int RESET_BG_COLOR = Color.parseColor("#0F0F0E");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(HealthConnectPlugin.class);
        registerPlugin(WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);

        // Guarantee pure charcoal background everywhere (never splash graphic).
        getWindow().setBackgroundDrawable(new ColorDrawable(RESET_BG_COLOR));

        // Apply ONLY static system-bar insets (status bar / nav bar).
        // Do NOT resize the WebView on keyboard open (windowSoftInputMode="adjustPan")
        // so typing feels calm and normal without shrinking or jumping the UI.
        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(RESET_BG_COLOR);
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                Insets sysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                v.setPadding(sysBars.left, sysBars.top, sysBars.right, sysBars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(rootView);
        }

        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(RESET_BG_COLOR);
        }

        captureWidgetRoute(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureWidgetRoute(intent);
    }

    private void captureWidgetRoute(Intent intent) {
        if (intent == null) return;
        String route = intent.getStringExtra(WidgetThemeKt.EXTRA_RESET_ROUTE);
        if (route != null && !route.isEmpty()) {
            ResetWidgetStore.INSTANCE.setPendingRoute(this, route);
            intent.removeExtra(WidgetThemeKt.EXTRA_RESET_ROUTE);
        }
    }
}
