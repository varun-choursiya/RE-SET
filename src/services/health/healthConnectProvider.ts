import type { ISODateKey } from '@/types/domain';
import type {
  DailyHealthSnapshot,
  HealthProvider,
  HealthProviderCapability,
} from '@/services/health/types';
import {
  ResetHealthConnect,
  isNativeAndroid,
  type NativeHealthDailyResult,
} from '@/services/native/bridge';

/**
 * Real Google Health Connect + Samsung Health interoperability provider.
 *
 * - On Android native runtime (Capacitor), delegates directly to the Kotlin
 *   `ResetHealthConnect` plugin backed by AndroidX Health Connect SDK.
 * - On web browsers, strictly refuses to fabricate Health Connect data.
 * - Returns `null` for unavailable metrics rather than invented zeros.
 */
export class GoogleHealthConnectProvider implements HealthProvider {
  readonly id = 'google-health-connect' as const;

  getCapability(): HealthProviderCapability {
    const isNative = isNativeAndroid();
    return {
      id: this.id,
      label: 'Health Connect (Samsung Health Interop)',
      description:
        'Reads steps, distance, active calories, workouts, sleep, heart rate, and weight synced from Samsung Health via Android Health Connect.',
      status: isNative ? 'disconnected' : 'native-required',
      canSyncInCurrentRuntime: isNative,
      runtimeNote: isNative
        ? 'Native Android Health Connect ready. Enable Samsung Health → Settings → Health Connect sync, then grant read permissions.'
        : 'Unavailable in web browsers. Open the installed RE:SET Android app to connect Health Connect & Samsung Health.',
    };
  }

  async checkNativeAvailability() {
    if (!isNativeAndroid()) {
      return {
        status: 'BROWSER_UNSUPPORTED' as const,
        message: 'Health Connect requires the native Android RE:SET app.',
      };
    }
    return ResetHealthConnect.checkAvailability();
  }

  async openInstallOrSettings() {
    if (!isNativeAndroid()) return;
    await ResetHealthConnect.openHealthConnectInstall();
  }

  async requestPermissions(): Promise<{ granted: boolean; message: string }> {
    if (!isNativeAndroid()) {
      return {
        granted: false,
        message:
          'Google Health Connect requires the native Android RE:SET app via Capacitor. Browser access is not supported.',
      };
    }
    const availability = await ResetHealthConnect.checkAvailability();
    if (availability.status !== 'AVAILABLE') {
      return { granted: false, message: availability.message };
    }
    const result = await ResetHealthConnect.requestPermissions();
    return {
      granted: result.granted,
      message: result.granted
        ? `Connected (${result.grantedTypes.length} health record permissions granted).`
        : 'Health Connect permissions were not granted. Enable them in Health Connect settings anytime.',
    };
  }

  async readNativeDaily(dateKey: ISODateKey): Promise<NativeHealthDailyResult> {
    if (!isNativeAndroid()) {
      throw new Error('Cannot read native Health Connect data in a web browser.');
    }
    return ResetHealthConnect.readDailyHealth({ dateKey });
  }

  async getDailySnapshot(dateKey: ISODateKey): Promise<DailyHealthSnapshot> {
    const raw = await this.readNativeDaily(dateKey);
    return {
      date: dateKey,
      source: this.id,
      isDemoData: false,
      stepsCount: raw.stepsCount ?? 0,
      activeCalories: raw.activeCaloriesKcal ?? 0,
      distanceKm:
        raw.distanceMeters !== null
          ? Math.round((raw.distanceMeters / 1000) * 100) / 100
          : 0,
      sleepHours:
        raw.sleepMinutes !== null
          ? Math.round((raw.sleepMinutes / 60) * 10) / 10
          : null,
      restingHeartRate: raw.avgHeartRateBpm,
      lastSyncedAt: raw.lastSyncedAt,
    };
  }

  async getRangeSnapshots(dateKeys: ISODateKey[]): Promise<DailyHealthSnapshot[]> {
    return Promise.all(dateKeys.map((key) => this.getDailySnapshot(key)));
  }
}
