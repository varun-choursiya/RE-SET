package com.reset.lifeos.widgets

import android.content.Context
import android.content.Intent
import androidx.compose.ui.graphics.Color
import androidx.glance.action.Action
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.unit.ColorProvider
import com.reset.lifeos.MainActivity

/** RE:SET dark-first color tokens shared by all Jetpack Glance widgets. */
object WidgetColors {
    val bg = ColorProvider(Color(0xFF151513))
    val cardInner = ColorProvider(Color(0xFF1F1F1C))
    val track = ColorProvider(Color(0xFF2C2C27))
    val beige = ColorProvider(Color(0xFFD6CBB9))
    val olive = ColorProvider(Color(0xFF7E8B6B))
    val greenDone = ColorProvider(Color(0xFF6EA85C))
    val checkDark = ColorProvider(Color(0xFF0F0F0E))
    val uncheckedBg = ColorProvider(Color(0xFF2A2A26))
    val muted = ColorProvider(Color(0xFF918C81))
    val subtle = ColorProvider(Color(0xFF6B675E))
}

fun openResetRouteAction(context: Context, route: String): Action {
    val intent = Intent(context, MainActivity::class.java).apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
        putExtra(EXTRA_RESET_ROUTE, route)
    }
    return actionStartActivity(intent)
}

const val EXTRA_RESET_ROUTE = "reset_route"
