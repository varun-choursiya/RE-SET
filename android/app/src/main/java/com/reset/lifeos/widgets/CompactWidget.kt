package com.reset.lifeos.widgets

import android.content.Context
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/** Widget 4: Compact Widget — daily progress, completed vs remaining, quick open RE:SET. */
class CompactWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = ResetWidgetStore.readSnapshot(context)
        provideContent {
            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(WidgetColors.bg)
                    .cornerRadius(16.dp)
                    .padding(12.dp)
                    .clickable(openResetRouteAction(context, "/")),
                verticalAlignment = Alignment.CenterVertically,
                horizontalAlignment = Alignment.Start
            ) {
                Text(
                    text = "RE:SET",
                    style = TextStyle(
                        color = WidgetColors.olive,
                        fontSize = 10.sp,
                        fontWeight = FontWeight.Bold
                    )
                )
                if (snap == null) {
                    Text(
                        text = "Open app",
                        style = TextStyle(color = WidgetColors.beige, fontSize = 13.sp)
                    )
                } else {
                    Text(
                        text = "${snap.percentage}%",
                        style = TextStyle(
                            color = WidgetColors.beige,
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Medium
                        )
                    )
                    Text(
                        text = "${snap.completedCount}/${snap.totalCount} · ${snap.remainingCount} left",
                        maxLines = 1,
                        style = TextStyle(color = WidgetColors.muted, fontSize = 10.sp)
                    )
                }
            }
        }
    }
}

class CompactWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = CompactWidget()
}
