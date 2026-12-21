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
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle

/** Widget 3: Wellness — water intake, steps, workout status, sleep summary. */
class WellnessWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        val snap = ResetWidgetStore.readSnapshot(context)
        provideContent {
            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(WidgetColors.bg)
                    .cornerRadius(18.dp)
                    .padding(14.dp)
                    .clickable(openResetRouteAction(context, "/fitness")),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(modifier = GlanceModifier.fillMaxWidth()) {
                    Text(
                        text = "WELLNESS",
                        style = TextStyle(
                            color = WidgetColors.olive,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(modifier = GlanceModifier.defaultWeight())
                    Text(
                        text = "RE:SET",
                        style = TextStyle(color = WidgetColors.subtle, fontSize = 10.sp)
                    )
                }

                Spacer(modifier = GlanceModifier.height(10.dp))

                if (snap == null) {
                    Text(
                        text = "Open RE:SET to sync wellness data.",
                        style = TextStyle(color = WidgetColors.muted, fontSize = 12.sp)
                    )
                } else {
                    Row(modifier = GlanceModifier.fillMaxWidth()) {
                        Column(
                            modifier = GlanceModifier
                                .defaultWeight()
                                .background(WidgetColors.cardInner)
                                .cornerRadius(10.dp)
                                .padding(8.dp)
                        ) {
                            Text(
                                text = "WATER",
                                style = TextStyle(color = WidgetColors.subtle, fontSize = 9.sp)
                            )
                            Text(
                                text = "${snap.waterMl} ml",
                                style = TextStyle(
                                    color = WidgetColors.beige,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            )
                        }
                        Spacer(modifier = GlanceModifier.width(8.dp))
                        Column(
                            modifier = GlanceModifier
                                .defaultWeight()
                                .background(WidgetColors.cardInner)
                                .cornerRadius(10.dp)
                                .padding(8.dp)
                        ) {
                            Text(
                                text = "STEPS",
                                style = TextStyle(color = WidgetColors.subtle, fontSize = 9.sp)
                            )
                            Text(
                                text = snap.stepsCount?.let { "%,d".format(it) } ?: "—",
                                style = TextStyle(
                                    color = WidgetColors.beige,
                                    fontSize = 13.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            )
                        }
                    }
                    Spacer(modifier = GlanceModifier.height(8.dp))
                    Row(modifier = GlanceModifier.fillMaxWidth()) {
                        Column(
                            modifier = GlanceModifier
                                .defaultWeight()
                                .background(WidgetColors.cardInner)
                                .cornerRadius(10.dp)
                                .padding(8.dp)
                        ) {
                            Text(
                                text = "WORKOUT",
                                style = TextStyle(color = WidgetColors.subtle, fontSize = 9.sp)
                            )
                            Text(
                                text = snap.workoutLabel,
                                maxLines = 1,
                                style = TextStyle(
                                    color = if (snap.workoutCompleted) WidgetColors.olive else WidgetColors.beige,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            )
                        }
                        Spacer(modifier = GlanceModifier.width(8.dp))
                        Column(
                            modifier = GlanceModifier
                                .defaultWeight()
                                .background(WidgetColors.cardInner)
                                .cornerRadius(10.dp)
                                .padding(8.dp)
                        ) {
                            Text(
                                text = "SLEEP",
                                style = TextStyle(color = WidgetColors.subtle, fontSize = 9.sp)
                            )
                            Text(
                                text = snap.sleepLabel ?: "—",
                                maxLines = 1,
                                style = TextStyle(
                                    color = WidgetColors.beige,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium
                                )
                            )
                        }
                    }
                }
            }
        }
    }
}

class WellnessWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = WellnessWidget()
}
