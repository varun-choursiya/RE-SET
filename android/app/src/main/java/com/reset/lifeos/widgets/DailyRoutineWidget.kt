package com.reset.lifeos.widgets

import android.content.Context
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceId
import androidx.glance.GlanceModifier
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.GlanceAppWidget
import androidx.glance.appwidget.GlanceAppWidgetReceiver
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.cornerRadius
import androidx.glance.appwidget.provideContent
import androidx.glance.background
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.Spacer
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.height
import androidx.glance.layout.padding
import androidx.glance.layout.size
import androidx.glance.layout.width
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextDecoration
import androidx.glance.text.TextStyle

private val TASK_ID_KEY = ActionParameters.Key<String>("task_id")
private val TASK_KIND_KEY = ActionParameters.Key<String>("task_kind")

class ToggleRoutineTaskAction : ActionCallback {
    override suspend fun onAction(
        context: Context,
        glanceId: GlanceId,
        parameters: ActionParameters
    ) {
        val taskId = parameters[TASK_ID_KEY] ?: return
        val taskKind = parameters[TASK_KIND_KEY] ?: "step"
        ResetWidgetStore.toggleTaskLocallyAndQueue(context, taskId, taskKind)
        DailyRoutineWidget().update(context, glanceId)
        ResetWidgetRefreshWorker.refreshAllResetWidgets(context)
    }
}

/**
 * Widget 2: Time-Aware Daily Routine
 * Dynamically displays ONLY the user's saved routine activities matching the
 * device's current local time window:
 * - 7:00 AM – 11:59 AM  -> MORNING ROUTINE
 * - 12:00 PM – 4:59 PM  -> AFTERNOON ROUTINE
 * - 5:00 PM – 8:59 PM   -> EVENING ROUTINE
 * - 9:00 PM – 6:59 AM   -> NIGHT ROUTINE
 */
class DailyRoutineWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        // Always ensure the next boundary alarm is scheduled when the widget updates
        RoutinePeriodAlarmReceiver.scheduleNextBoundary(context)

        val window = RoutineTimeWindow.current()
        val snap = ResetWidgetStore.readSnapshot(context)
        val periodTasks = snap?.todayTasks
            ?.filter { it.period == window.key }
            ?.sortedBy { it.timeLabel ?: "99:99" }
            ?: emptyList()
        val doneCount = periodTasks.count { it.completed }
        val totalCount = periodTasks.size

        provideContent {
            Column(
                modifier = GlanceModifier
                    .fillMaxSize()
                    .background(WidgetColors.bg)
                    .cornerRadius(18.dp)
                    .padding(14.dp)
            ) {
                Row(
                    modifier = GlanceModifier
                        .fillMaxWidth()
                        .clickable(openResetRouteAction(context, "/routine")),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = window.title,
                        style = TextStyle(
                            color = WidgetColors.olive,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(modifier = GlanceModifier.defaultWeight())
                    if (snap != null && totalCount > 0) {
                        Text(
                            text = "$doneCount/$totalCount",
                            style = TextStyle(
                                color = WidgetColors.greenDone,
                                fontSize = 11.sp,
                                fontWeight = FontWeight.Medium
                            )
                        )
                        Spacer(modifier = GlanceModifier.width(8.dp))
                    }
                    Text(
                        text = "Open →",
                        style = TextStyle(color = WidgetColors.beige, fontSize = 11.sp)
                    )
                }

                Spacer(modifier = GlanceModifier.height(8.dp))

                if (snap == null) {
                    Text(
                        text = "Sign in to sync your routine.",
                        style = TextStyle(color = WidgetColors.muted, fontSize = 12.sp),
                        modifier = GlanceModifier.clickable(openResetRouteAction(context, "/"))
                    )
                } else if (periodTasks.isEmpty()) {
                    Text(
                        text = window.emptyLabel,
                        style = TextStyle(color = WidgetColors.muted, fontSize = 12.sp),
                        modifier = GlanceModifier.clickable(openResetRouteAction(context, "/routine"))
                    )
                } else {
                    periodTasks.take(5).forEach { task ->
                        Row(
                            modifier = GlanceModifier
                                .fillMaxWidth()
                                .padding(vertical = 4.dp)
                                .clickable(
                                    actionRunCallback<ToggleRoutineTaskAction>(
                                        actionParametersOf(
                                            TASK_ID_KEY to task.id,
                                            TASK_KIND_KEY to task.kind
                                        )
                                    )
                                ),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Box(
                                modifier = GlanceModifier
                                    .size(20.dp)
                                    .cornerRadius(10.dp)
                                    .background(
                                        if (task.completed) WidgetColors.greenDone else WidgetColors.uncheckedBg
                                    ),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = if (task.completed) "✓" else "",
                                    style = TextStyle(
                                        color = WidgetColors.checkDark,
                                        fontSize = 12.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                )
                            }
                            Spacer(modifier = GlanceModifier.width(10.dp))
                            Text(
                                text = task.title,
                                maxLines = 1,
                                modifier = GlanceModifier.defaultWeight(),
                                style = TextStyle(
                                    color = if (task.completed) WidgetColors.muted else WidgetColors.beige,
                                    fontSize = 12.5.sp,
                                    textDecoration = if (task.completed) {
                                        TextDecoration.LineThrough
                                    } else {
                                        TextDecoration.None
                                    }
                                )
                            )
                            if (!task.timeLabel.isNullOrBlank()) {
                                Spacer(modifier = GlanceModifier.width(6.dp))
                                Text(
                                    text = task.timeLabel,
                                    style = TextStyle(color = WidgetColors.subtle, fontSize = 10.sp)
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

class DailyRoutineWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = DailyRoutineWidget()
}
