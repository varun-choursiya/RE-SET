package com.reset.lifeos.widgets

import android.content.Context
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.LinearProgressIndicator
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/** Widget 1: Daily Progress — %, completed, remaining, progress bar, RE:SET branding. */
class DailyProgressWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = ResetWidgetStore.readSnapshot(context)
        provideContent {
            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(WidgetColors.bg)
                    .cornerRadius(18.dp)
                    .padding(14.dp)
                    .clickable(openResetRouteAction(context, "/")),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = GlanceModifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "RE:SET",
                        style = TextStyle(
                            color = WidgetColors.olive,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(modifier = GlanceModifier.defaultWeight())
                    Text(
                        text = snap?.dateKey ?: "Signed out",
                        style = TextStyle(
                            color = WidgetColors.subtle,
                            fontSize = 10.sp
                        )
                    )
                }

                Spacer(modifier = GlanceModifier.height(8.dp))

                if (snap == null) {
                    Text(
                        text = "Sign in to RE:SET",
                        style = TextStyle(
                            color = WidgetColors.beige,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Medium
                        )
                    )
                    Spacer(modifier = GlanceModifier.height(4.dp))
                    Text(
                        text = "Your real daily rhythm appears here.",
                        style = TextStyle(color = WidgetColors.muted, fontSize = 11.sp)
                    )
                } else {
                    Text(
                        text = "${snap.percentage}%",
                        style = TextStyle(
                            color = WidgetColors.beige,
                            fontSize = 30.sp,
                            fontWeight = FontWeight.Medium
                        )
                    )
                    Spacer(modifier = GlanceModifier.height(6.dp))
                    LinearProgressIndicator(
                        progress = (snap.percentage.coerceIn(0, 100) / 100f),
                        modifier = GlanceModifier.fillMaxWidth().height(6.dp),
                        color = WidgetColors.olive,
                        backgroundColor = WidgetColors.track
                    )
                    Spacer(modifier = GlanceModifier.height(8.dp))
                    Row(modifier = GlanceModifier.fillMaxWidth()) {
                        Text(
                            text = "${snap.completedCount} done",
                            style = TextStyle(color = WidgetColors.beige, fontSize = 11.sp)
                        )
                        Spacer(modifier = GlanceModifier.defaultWeight())
                        Text(
                            text = "${snap.remainingCount} remaining",
                            style = TextStyle(color = WidgetColors.muted, fontSize = 11.sp)
                        )
                    }
                }
            }
        }
    }
}

class DailyProgressWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = DailyProgressWidget()
}
