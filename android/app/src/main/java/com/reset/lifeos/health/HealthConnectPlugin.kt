package com.reset.lifeos.health

import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.activity.result.ActivityResultLauncher
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.aggregate.AggregateMetric
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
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
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/**
 * Native AndroidX Health Connect plugin exposed to RE:SET via Capacitor.
 *
 * Interoperates with Samsung Health whenever the user enables
 * Samsung Health -> Settings -> Health Connect sync and grants read permissions.
 * Never fabricates missing metrics: unavailable records return JSON null.
 */
@CapacitorPlugin(name = "ResetHealthConnect")
class HealthConnectPlugin : Plugin() {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var permissionLauncher: ActivityResultLauncher<Set<String>>? = null
    private var pendingPermissionCall: PluginCall? = null

    private val requiredPermissions: Set<String> = setOf(
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(ExerciseSessionRecord::class),
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(WeightRecord::class),
    )

    override fun load() {
        super.load()
        val contract = PermissionController.createRequestPermissionResultContract()
        permissionLauncher = activity.activityResultRegistry.register(
            "reset_health_connect_permissions",
            contract
        ) { granted ->
            val call = pendingPermissionCall
            pendingPermissionCall = null
            if (call != null) {
                val res = JSObject()
                val grantedArr = JSArray()
                granted.forEach { grantedArr.put(it) }
                res.put("granted", granted.isNotEmpty())
                res.put("grantedTypes", grantedArr)
                call.resolve(res)
            }
        }
    }

    override fun handleOnDestroy() {
        permissionLauncher?.unregister()
        permissionLauncher = null
        pendingPermissionCall = null
        scope.cancel()
        super.handleOnDestroy()
    }

    private fun sdkStatus(): Int = HealthConnectClient.getSdkStatus(context)

    @PluginMethod
    fun checkAvailability(call: PluginCall) {
        val status = sdkStatus()
        val res = JSObject()
        when (status) {
            HealthConnectClient.SDK_AVAILABLE -> {
                res.put("status", "AVAILABLE")
                res.put(
                    "message",
                    "Health Connect is ready. Enable Samsung Health sync in Health Connect to import your wellness data."
                )
            }
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {
                res.put("status", "UPDATE_REQUIRED")
                res.put(
                    "message",
                    "Health Connect needs an update from Google Play before syncing."
                )
            }
            else -> {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                    res.put("status", "NOT_SUPPORTED")
                    res.put(
                        "message",
                        "Android 8.0 or newer is required for Health Connect."
                    )
                } else {
                    res.put("status", "NOT_INSTALLED")
                    res.put(
                        "message",
                        "Health Connect is not installed on this device. Install it from Google Play to connect Samsung Health."
                    )
                }
            }
        }
        call.resolve(res)
    }

    @PluginMethod
    fun openHealthConnectInstall(call: PluginCall) {
        try {
            val status = sdkStatus()
            val intent = if (status == HealthConnectClient.SDK_AVAILABLE) {
                Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
            } else {
                Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("market://details?id=$HEALTH_CONNECT_PACKAGE")
                ).apply {
                    setPackage("com.android.vending")
                    putExtra("overlay", true)
                }
            }
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            call.resolve()
        } catch (e: Exception) {
            try {
                val fallback = Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=$HEALTH_CONNECT_PACKAGE")
                ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
                context.startActivity(fallback)
                call.resolve()
            } catch (err: Exception) {
                call.reject("Could not open Health Connect settings or Google Play.", err)
            }
        }
    }

    @PluginMethod
    fun openSamsungHealthGuidance(call: PluginCall) {
        try {
            val launch = context.packageManager.getLaunchIntentForPackage(SAMSUNG_HEALTH_PACKAGE)
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(launch)
            } else {
                val hcSettings = Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(hcSettings)
            }
            call.resolve()
        } catch (e: Exception) {
            call.reject("Could not open Samsung Health or Health Connect settings.", e)
        }
    }

    @PluginMethod
    override fun checkPermissions(call: PluginCall) {
        if (sdkStatus() != HealthConnectClient.SDK_AVAILABLE) {
            val res = JSObject()
            res.put("granted", JSArray())
            val missing = JSArray()
            requiredPermissions.forEach { missing.put(it) }
            res.put("missing", missing)
            call.resolve(res)
            return
        }

        val client = HealthConnectClient.getOrCreate(context)
        scope.launch {
            try {
                val grantedSet = client.permissionController.getGrantedPermissions()
                val granted = JSArray()
                val missing = JSArray()
                requiredPermissions.forEach { perm ->
                    if (grantedSet.contains(perm)) granted.put(perm) else missing.put(perm)
                }
                val res = JSObject()
                res.put("granted", granted)
                res.put("missing", missing)
                call.resolve(res)
            } catch (e: Exception) {
                call.reject("Failed to check Health Connect permissions.", e)
            }
        }
    }

    @PluginMethod
    override fun requestPermissions(call: PluginCall) {
        if (sdkStatus() != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available on this device.")
            return
        }
        val launcher = permissionLauncher
        if (launcher == null) {
            call.reject("Permission launcher is not initialized yet.")
            return
        }
        if (pendingPermissionCall != null) {
            call.reject("A permission request is already in progress.")
            return
        }
        pendingPermissionCall = call
        activity.runOnUiThread {
            try {
                launcher.launch(requiredPermissions)
            } catch (e: Exception) {
                pendingPermissionCall = null
                call.reject("Could not launch Health Connect permission dialog.", e)
            }
        }
    }

    @PluginMethod
    fun readDailyHealth(call: PluginCall) {
        val dateKey = call.getString("dateKey")
        if (dateKey.isNullOrBlank()) {
            call.reject("dateKey is required (YYYY-MM-DD).")
            return
        }
        if (sdkStatus() != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available on this device.")
            return
        }

        val zone = ZoneId.systemDefault()
        val localDate = try {
            LocalDate.parse(dateKey)
        } catch (e: Exception) {
            call.reject("Invalid dateKey format. Expected YYYY-MM-DD.", e)
            return
        }

        val startOfDay = localDate.atStartOfDay(zone).toInstant()
        val endOfDay = localDate.plusDays(1).atStartOfDay(zone).toInstant()
        // For sleep, include overnight sessions ending on dateKey (previous evening 18:00 -> endOfDay).
        val sleepStart = localDate.minusDays(1).atTime(18, 0).atZone(zone).toInstant()
        // For weight, look back 30 days for the latest recorded measurement.
        val weightStart = localDate.minusDays(30).atStartOfDay(zone).toInstant()

        val client = HealthConnectClient.getOrCreate(context)
        scope.launch {
            try {
                val granted = client.permissionController.getGrantedPermissions()
                val sources = linkedSetOf<String>()
                val res = JSObject()
                res.put("date", dateKey)

                // Deduplicated daily aggregate metrics (avoids double-counting Samsung Health + other apps)
                val dailyMetrics = mutableSetOf<AggregateMetric<*>>()
                val stepsPerm = HealthPermission.getReadPermission(StepsRecord::class)
                val distancePerm = HealthPermission.getReadPermission(DistanceRecord::class)
                val calPerm = HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class)
                val hrPerm = HealthPermission.getReadPermission(HeartRateRecord::class)

                if (granted.contains(stepsPerm)) dailyMetrics.add(StepsRecord.COUNT_TOTAL)
                if (granted.contains(distancePerm)) dailyMetrics.add(DistanceRecord.DISTANCE_TOTAL)
                if (granted.contains(calPerm)) dailyMetrics.add(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL)
                if (granted.contains(hrPerm)) dailyMetrics.add(HeartRateRecord.BPM_AVG)

                if (dailyMetrics.isNotEmpty()) {
                    val agg = client.aggregate(
                        AggregateRequest(
                            metrics = dailyMetrics,
                            timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                        )
                    )
                    agg.dataOrigins.forEach { sources.add(it.packageName) }

                    val steps = if (granted.contains(stepsPerm)) {
                        agg[StepsRecord.COUNT_TOTAL] ?: run {
                            val recs = client.readRecords(
                                ReadRecordsRequest(
                                    StepsRecord::class,
                                    timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                                )
                            ).records
                            if (recs.isNotEmpty()) {
                                recs.forEach { sources.add(it.metadata.dataOrigin.packageName) }
                                recs.sumOf { it.count }
                            } else null
                        }
                    } else null
                    res.put("stepsCount", steps ?: JSObject.NULL)

                    val distance = if (granted.contains(distancePerm)) {
                        agg[DistanceRecord.DISTANCE_TOTAL]?.let { Math.round(it.inMeters) } ?: run {
                            val recs = client.readRecords(
                                ReadRecordsRequest(
                                    DistanceRecord::class,
                                    timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                                )
                            ).records
                            if (recs.isNotEmpty()) {
                                recs.forEach { sources.add(it.metadata.dataOrigin.packageName) }
                                Math.round(recs.sumOf { it.distance.inMeters })
                            } else null
                        }
                    } else null
                    res.put("distanceMeters", distance ?: JSObject.NULL)

                    val calories = if (granted.contains(calPerm)) {
                        agg[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.let { Math.round(it.inKilocalories) } ?: run {
                            val recs = client.readRecords(
                                ReadRecordsRequest(
                                    ActiveCaloriesBurnedRecord::class,
                                    timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                                )
                            ).records
                            if (recs.isNotEmpty()) {
                                recs.forEach { sources.add(it.metadata.dataOrigin.packageName) }
                                Math.round(recs.sumOf { it.energy.inKilocalories })
                            } else null
                        }
                    } else null
                    res.put("activeCaloriesKcal", calories ?: JSObject.NULL)

                    val avgHr = if (granted.contains(hrPerm)) {
                        agg[HeartRateRecord.BPM_AVG] ?: run {
                            val recs = client.readRecords(
                                ReadRecordsRequest(
                                    HeartRateRecord::class,
                                    timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                                )
                            ).records
                            val samples = recs.flatMap { rec ->
                                sources.add(rec.metadata.dataOrigin.packageName)
                                rec.samples.map { it.beatsPerMinute }
                            }
                            if (samples.isNotEmpty()) Math.round(samples.average()) else null
                        }
                    } else null
                    res.put("avgHeartRateBpm", avgHr ?: JSObject.NULL)
                } else {
                    res.put("stepsCount", JSObject.NULL)
                    res.put("distanceMeters", JSObject.NULL)
                    res.put("activeCaloriesKcal", JSObject.NULL)
                    res.put("avgHeartRateBpm", JSObject.NULL)
                }

                // Exercise sessions & workout duration
                val exercisePerm = HealthPermission.getReadPermission(ExerciseSessionRecord::class)
                if (granted.contains(exercisePerm)) {
                    val records = client.readRecords(
                        ReadRecordsRequest(
                            ExerciseSessionRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(startOfDay, endOfDay)
                        )
                    ).records
                    if (records.isNotEmpty()) {
                        records.forEach { sources.add(it.metadata.dataOrigin.packageName) }
                        val totalMinutes = records.sumOf {
                            Duration.between(it.startTime, it.endTime).toMinutes().coerceAtLeast(0L)
                        }
                        res.put("exerciseMinutes", totalMinutes)
                        res.put("exerciseSessionsCount", records.size)
                    } else {
                        res.put("exerciseMinutes", JSObject.NULL)
                        res.put("exerciseSessionsCount", JSObject.NULL)
                    }
                } else {
                    res.put("exerciseMinutes", JSObject.NULL)
                    res.put("exerciseSessionsCount", JSObject.NULL)
                }

                // Sleep sessions overlapping dateKey morning (deduplicated aggregate)
                val sleepPerm = HealthPermission.getReadPermission(SleepSessionRecord::class)
                if (granted.contains(sleepPerm)) {
                    val sleepAgg = client.aggregate(
                        AggregateRequest(
                            metrics = setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL),
                            timeRangeFilter = TimeRangeFilter.between(sleepStart, endOfDay)
                        )
                    )
                    sleepAgg.dataOrigins.forEach { sources.add(it.packageName) }
                    val sleepDuration = sleepAgg[SleepSessionRecord.SLEEP_DURATION_TOTAL]
                    if (sleepDuration != null && sleepDuration.toMinutes() > 0L) {
                        res.put("sleepMinutes", sleepDuration.toMinutes().coerceAtLeast(0L))
                    } else {
                        val sleepRecs = client.readRecords(
                            ReadRecordsRequest(
                                SleepSessionRecord::class,
                                timeRangeFilter = TimeRangeFilter.between(sleepStart, endOfDay)
                            )
                        ).records.filter { it.endTime.isAfter(startOfDay) }
                        if (sleepRecs.isNotEmpty()) {
                            sleepRecs.forEach { sources.add(it.metadata.dataOrigin.packageName) }
                            val mins = sleepRecs.sumOf {
                                Duration.between(it.startTime, it.endTime).toMinutes().coerceAtLeast(0L)
                            }
                            res.put("sleepMinutes", if (mins > 0L) mins else JSObject.NULL)
                        } else {
                            res.put("sleepMinutes", JSObject.NULL)
                        }
                    }
                } else {
                    res.put("sleepMinutes", JSObject.NULL)
                }

                // Latest weight within last 30 days
                val weightPerm = HealthPermission.getReadPermission(WeightRecord::class)
                if (granted.contains(weightPerm)) {
                    val records = client.readRecords(
                        ReadRecordsRequest(
                            WeightRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(weightStart, endOfDay)
                        )
                    ).records
                    val latest = records.maxByOrNull { it.time }
                    if (latest != null) {
                        sources.add(latest.metadata.dataOrigin.packageName)
                        val kg = Math.round(latest.weight.inKilograms * 10.0) / 10.0
                        res.put("latestWeightKg", kg)
                    } else {
                        res.put("latestWeightKg", JSObject.NULL)
                    }
                } else {
                    res.put("latestWeightKg", JSObject.NULL)
                }

                val sourcesArray = JSArray()
                sources.forEach { sourcesArray.put(it) }
                res.put("sources", sourcesArray)
                res.put("lastSyncedAt", Instant.now().toString())

                call.resolve(res)
            } catch (e: Exception) {
                call.reject("Failed to read Health Connect records.", e)
            }
        }
    }

    companion object {
        const val HEALTH_CONNECT_PACKAGE = "com.google.android.apps.healthdata"
        const val SAMSUNG_HEALTH_PACKAGE = "com.sec.android.app.shealth"
    }
}
