package com.reset.lifeos.widgets

import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Capacitor bridge pushing sanitized, credential-free daily snapshots into
 * RE:SET's Jetpack Glance widgets and reading pending widget interactions.
 */
@CapacitorPlugin(name = "ResetWidgets")
class WidgetBridgePlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun load() {
        super.load()
        ResetWidgetRefreshWorker.schedulePeriodic(context)
        RoutinePeriodAlarmReceiver.scheduleNextBoundary(context)
    }

    override fun handleOnDestroy() {
        scope.cancel()
        super.handleOnDestroy()
    }

    @PluginMethod
    fun updateSnapshot(call: PluginCall) {
        if (ResetWidgetStore.hasPendingToggles(context)) {
            call.resolve(JSObject().put("updated", false))
            return
        }
        val data = call.data
        ResetWidgetStore.saveSnapshotJson(context, data.toString())
        RoutinePeriodAlarmReceiver.scheduleNextBoundary(context)
        scope.launch {
            ResetWidgetRefreshWorker.refreshAllResetWidgets(context)
            call.resolve(JSObject().put("updated", true))
        }
    }

    @PluginMethod
    fun refreshWidgets(call: PluginCall) {
        RoutinePeriodAlarmReceiver.scheduleNextBoundary(context)
        scope.launch {
            ResetWidgetRefreshWorker.refreshAllResetWidgets(context)
            call.resolve(JSObject().put("refreshed", true))
        }
    }

    @PluginMethod
    fun clearSnapshot(call: PluginCall) {
        ResetWidgetStore.clearSnapshot(context)
        scope.launch {
            ResetWidgetRefreshWorker.refreshAllResetWidgets(context)
            call.resolve(JSObject().put("cleared", true))
        }
    }

    @PluginMethod
    fun getPendingDeepLink(call: PluginCall) {
        val route = ResetWidgetStore.consumePendingRoute(context)
        val res = JSObject()
        if (route != null) {
            res.put("route", route)
        } else {
            res.put("route", JSObject.NULL)
        }
        call.resolve(res)
    }

    @PluginMethod
    fun consumePendingTaskToggles(call: PluginCall) {
        val pending = ResetWidgetStore.consumePendingToggles(context)
        val arr = JSArray()
        pending.forEach { item ->
            arr.put(JSObject().apply {
                put("taskId", item.taskId)
                put("kind", item.kind)
                put("dateKey", item.dateKey)
            })
        }
        call.resolve(JSObject().put("items", arr))
    }
}
