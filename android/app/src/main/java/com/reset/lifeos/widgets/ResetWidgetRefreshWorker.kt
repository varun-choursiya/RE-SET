package com.reset.lifeos.widgets

import android.content.Context
import androidx.glance.appwidget.updateAll
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Periodically refreshes all four RE:SET Glance widgets from the local
 * credential-free snapshot cache (offline safe, battery friendly).
 */
class ResetWidgetRefreshWorker(
    appContext: Context,
    params: WorkerParameters
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        refreshAllResetWidgets(applicationContext)
        return Result.success()
    }

    companion object {
        private const val WORK_NAME = "reset_widget_periodic_refresh"

        fun schedulePeriodic(context: Context) {
            val request = PeriodicWorkRequestBuilder<ResetWidgetRefreshWorker>(
                30, TimeUnit.MINUTES
            ).build()
            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,
                request
            )
        }

        suspend fun refreshAllResetWidgets(context: Context) {
            DailyProgressWidget().updateAll(context)
            DailyRoutineWidget().updateAll(context)
            WellnessWidget().updateAll(context)
            CompactWidget().updateAll(context)
        }
    }
}
