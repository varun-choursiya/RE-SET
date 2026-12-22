package com.reset.lifeos.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.util.Calendar

/**
 * Automatically refreshes the Routine home-screen widget exactly when the local
 * time period rolls over (07:00, 12:00, 17:00, 21:00), after device reboot, or
 * when the user changes device time/timezone.
 */
class RoutinePeriodAlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        CoroutineScope(Dispatchers.IO).launch {
            try {
                scheduleNextBoundary(context)
                ResetWidgetRefreshWorker.schedulePeriodic(context)
                ResetWidgetRefreshWorker.refreshAllResetWidgets(context)
            } finally {
                pendingResult.finish()
            }
        }
    }

    companion object {
        const val ACTION_REFRESH_ROUTINE = "com.reset.lifeos.ACTION_REFRESH_ROUTINE_WIDGET"
        private const val REQUEST_CODE = 4401

        fun scheduleNextBoundary(context: Context) {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val intent = Intent(context, RoutinePeriodAlarmReceiver::class.java).apply {
                action = ACTION_REFRESH_ROUTINE
            }
            val pendingIntent = PendingIntent.getBroadcast(
                context,
                REQUEST_CODE,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val now = Calendar.getInstance()
            val next = Calendar.getInstance().apply {
                set(Calendar.SECOND, 2)
                set(Calendar.MILLISECOND, 0)
            }
            val hour = now.get(Calendar.HOUR_OF_DAY)
            when {
                hour < 7 -> next.set(Calendar.HOUR_OF_DAY, 7)
                hour < 12 -> next.set(Calendar.HOUR_OF_DAY, 12)
                hour < 17 -> next.set(Calendar.HOUR_OF_DAY, 17)
                hour < 21 -> next.set(Calendar.HOUR_OF_DAY, 21)
                else -> {
                    next.add(Calendar.DAY_OF_YEAR, 1)
                    next.set(Calendar.HOUR_OF_DAY, 7)
                }
            }
            next.set(Calendar.MINUTE, 0)

            // setAndAllowWhileIdle wakes safely in Doze without risking SecurityException
            alarmManager.setAndAllowWhileIdle(
                AlarmManager.RTC_WAKEUP,
                next.timeInMillis,
                pendingIntent
            )
        }
    }
}
