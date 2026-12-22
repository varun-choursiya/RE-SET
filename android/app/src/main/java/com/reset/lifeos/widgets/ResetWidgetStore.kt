package com.reset.lifeos.widgets

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

enum class RoutineTimeWindow(val key: String, val title: String, val emptyLabel: String) {
    MORNING("morning", "MORNING ROUTINE", "No morning routine scheduled yet."),
    AFTERNOON("afternoon", "AFTERNOON ROUTINE", "No afternoon routine scheduled yet."),
    EVENING("evening", "EVENING ROUTINE", "No evening routine scheduled yet."),
    NIGHT("night", "NIGHT ROUTINE", "No night routine scheduled yet.");

    companion object {
        /**
         * Resolves the active RE:SET routine window from the device's local time:
         * - 07:00 – 11:59 -> MORNING
         * - 12:00 – 16:59 -> AFTERNOON
         * - 17:00 – 20:59 -> EVENING
         * - 21:00 – 06:59 -> NIGHT
         */
        fun current(calendar: Calendar = Calendar.getInstance()): RoutineTimeWindow {
            val hour = calendar.get(Calendar.HOUR_OF_DAY)
            return when {
                hour in 7..11 -> MORNING
                hour in 12..16 -> AFTERNOON
                hour in 17..20 -> EVENING
                else -> NIGHT
            }
        }

        fun fromKey(key: String): RoutineTimeWindow {
            return entries.firstOrNull { it.key == key } ?: MORNING
        }
    }
}

data class WidgetTaskItem(
    val id: String,
    val kind: String,
    val title: String,
    val completed: Boolean,
    val timeLabel: String?,
    val period: String
)

data class PendingWidgetToggle(
    val taskId: String,
    val kind: String,
    val dateKey: String
)

data class WidgetSnapshot(
    val userIdHash: String,
    val dateKey: String,
    val percentage: Int,
    val completedCount: Int,
    val remainingCount: Int,
    val totalCount: Int,
    val waterMl: Int,
    val waterGoalMl: Int,
    val stepsCount: Int?,
    val stepsGoal: Int,
    val sleepLabel: String?,
    val todayTasks: List<WidgetTaskItem>,
    val updatedAt: String
)

/**
 * Credential-free SharedPreferences cache shared strictly between RE:SET's
 * Capacitor bridge and its Jetpack Glance home-screen widgets.
 */
object ResetWidgetStore {
    private const val PREFS_NAME = "reset_widget_snapshot_v1"
    private const val KEY_SNAPSHOT_JSON = "snapshot_json"
    private const val KEY_PENDING_ROUTE = "pending_route"
    private const val KEY_PENDING_TOGGLES = "pending_task_toggles"

    fun hasPendingToggles(context: Context): Boolean {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_TOGGLES, null) ?: return false
        return try {
            JSONArray(raw).length() > 0
        } catch (_: Exception) {
            false
        }
    }

    fun saveSnapshotJson(context: Context, json: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_SNAPSHOT_JSON, json).commit()
    }

    fun clearSnapshot(context: Context) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit()
            .remove(KEY_SNAPSHOT_JSON)
            .remove(KEY_PENDING_TOGGLES)
            .commit()
    }

    fun readSnapshot(context: Context): WidgetSnapshot? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_SNAPSHOT_JSON, null) ?: return null
        return try {
            val obj = JSONObject(raw)
            val tasksArr = obj.optJSONArray("todayTasks") ?: JSONArray()
            val tasks = buildList {
                for (i in 0 until tasksArr.length()) {
                    val t = tasksArr.optJSONObject(i) ?: continue
                    val rawTime = t.optString("timeLabel").takeIf { it.isNotBlank() }
                    val rawPeriod = t.optString("period").takeIf { it.isNotBlank() }
                        ?: inferPeriodFromTime(rawTime)
                    add(
                        WidgetTaskItem(
                            id = t.optString("id"),
                            kind = t.optString("kind", "step").ifBlank { "step" },
                            title = t.optString("title"),
                            completed = t.optBoolean("completed", false),
                            timeLabel = rawTime,
                            period = rawPeriod
                        )
                    )
                }
            }
            WidgetSnapshot(
                userIdHash = obj.optString("userIdHash", ""),
                dateKey = obj.optString("dateKey", ""),
                percentage = obj.optInt("percentage", 0),
                completedCount = obj.optInt("completedCount", 0),
                remainingCount = obj.optInt("remainingCount", 0),
                totalCount = obj.optInt("totalCount", 0),
                waterMl = obj.optInt("waterMl", 0),
                waterGoalMl = obj.optInt("waterGoalMl", 2500),
                stepsCount = if (obj.isNull("stepsCount")) null else obj.optInt("stepsCount"),
                stepsGoal = obj.optInt("stepsGoal", 8000),
                sleepLabel = if (obj.isNull("sleepLabel")) null else obj.optString("sleepLabel").takeIf { it.isNotBlank() },
                todayTasks = tasks,
                updatedAt = obj.optString("updatedAt", "")
            )
        } catch (_: Exception) {
            null
        }
    }

    private fun inferPeriodFromTime(timeLabel: String?): String {
        if (timeLabel.isNullOrBlank()) return "morning"
        val hour = timeLabel.substringBefore(":").toIntOrNull() ?: return "morning"
        return when {
            hour in 7..11 -> "morning"
            hour in 12..16 -> "afternoon"
            hour in 17..20 -> "evening"
            else -> "night"
        }
    }

    /** Toggle a routine step optimistically in the widget snapshot & queue for app sync. */
    fun toggleTaskLocallyAndQueue(context: Context, taskId: String, kind: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_SNAPSHOT_JSON, null) ?: return
        try {
            val obj = JSONObject(raw)
            val dateKey = obj.optString("dateKey", "")
            val tasksArr = obj.optJSONArray("todayTasks") ?: return
            var changed = false
            var delta = 0
            var resolvedKind = kind.ifBlank { "step" }
            for (i in 0 until tasksArr.length()) {
                val t = tasksArr.optJSONObject(i) ?: continue
                if (t.optString("id") == taskId) {
                    val next = !t.optBoolean("completed", false)
                    t.put("completed", next)
                    delta = if (next) 1 else -1
                    resolvedKind = t.optString("kind", resolvedKind).ifBlank { resolvedKind }
                    changed = true
                    break
                }
            }
            if (!changed) return

            val total = obj.optInt("totalCount", 0)
            val completed = (obj.optInt("completedCount", 0) + delta).coerceIn(0, total.coerceAtLeast(0))
            val remaining = (total - completed).coerceAtLeast(0)
            val pct = if (total > 0) Math.round((completed.toFloat() / total.toFloat()) * 100f) else 0
            obj.put("completedCount", completed)
            obj.put("remainingCount", remaining)
            obj.put("percentage", pct)

            val queueRaw = prefs.getString(KEY_PENDING_TOGGLES, "[]") ?: "[]"
            val queue = JSONArray(queueRaw)
            queue.put(JSONObject().apply {
                put("taskId", taskId)
                put("kind", resolvedKind)
                put("dateKey", dateKey)
            })

            prefs.edit()
                .putString(KEY_SNAPSHOT_JSON, obj.toString())
                .putString(KEY_PENDING_TOGGLES, queue.toString())
                .commit()
        } catch (_: Exception) {
            // Leave snapshot untouched on malformed cache
        }
    }

    fun consumePendingToggles(context: Context): List<PendingWidgetToggle> {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_TOGGLES, null) ?: return emptyList()
        prefs.edit().remove(KEY_PENDING_TOGGLES).commit()
        return try {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val o = arr.optJSONObject(i) ?: continue
                    val id = o.optString("taskId")
                    val kind = o.optString("kind", "step").ifBlank { "step" }
                    val dateKey = o.optString("dateKey")
                    if (id.isNotBlank() && dateKey.isNotBlank()) {
                        add(PendingWidgetToggle(taskId = id, kind = kind, dateKey = dateKey))
                    }
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    fun setPendingRoute(context: Context, route: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_PENDING_ROUTE, route).commit()
    }

    fun consumePendingRoute(context: Context): String? {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val route = prefs.getString(KEY_PENDING_ROUTE, null)
        if (route != null) {
            prefs.edit().remove(KEY_PENDING_ROUTE).commit()
        }
        return route
    }
}
