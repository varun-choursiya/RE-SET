package com.reset.lifeos;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.reset.lifeos.health.HealthConnectPlugin;
import com.reset.lifeos.widgets.ResetWidgetStore;
import com.reset.lifeos.widgets.WidgetBridgePlugin;
import com.reset.lifeos.widgets.WidgetThemeKt;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(HealthConnectPlugin.class);
        registerPlugin(WidgetBridgePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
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
