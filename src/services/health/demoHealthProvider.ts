import type { ISODateKey } from '@/types/domain';
import type {
  DailyHealthSnapshot,
  HealthProvider,
  HealthProviderCapability,
} from '@/services/health/types';

function hashDate(dateKey: ISODateKey): number {
  let acc = 0;
  for (let i = 0; i < dateKey.length; i += 1) {
    acc = (acc * 31 + dateKey.charCodeAt(i)) % 10000;
  }
  return acc;
}

/**
 * Clearly labeled demo health provider used in web browser mode.
 * Never claims to read real device or Google Health Connect telemetry.
 */
export class DemoHealthProvider implements HealthProvider {
  readonly id = 'demo' as const;

  getCapability(): HealthProviderCapability {
    return {
      id: this.id,
      label: 'Demo Health Preview',
      description: 'Simulated step, distance, and recovery values for browser preview.',
      status: 'demo',
      canSyncInCurrentRuntime: true,
      runtimeNote:
        'Web browsers cannot read Google Health Connect directly. Showing clearly labeled demo data until native Android packaging with Capacitor is enabled.',
    };
  }

  async requestPermissions(): Promise<{ granted: boolean; message: string }> {
    return {
      granted: true,
      message: 'Demo preview active — no real device health permissions requested.',
    };
  }

  async getDailySnapshot(dateKey: ISODateKey): Promise<DailyHealthSnapshot> {
    const seed = hashDate(dateKey);
    const stepsCount = 5200 + (seed % 5600);
    const distanceKm = Math.round((stepsCount * 0.00076) * 10) / 10;
    const activeCalories = Math.round(240 + stepsCount * 0.038);
    const sleepHours = Math.round((6.6 + ((seed % 18) / 10)) * 10) / 10;
    const restingHeartRate = 56 + (seed % 11);

    return {
      date: dateKey,
      source: this.id,
      isDemoData: true,
      stepsCount,
      activeCalories,
      distanceKm,
      sleepHours,
      restingHeartRate,
      lastSyncedAt: new Date().toISOString(),
    };
  }

  async getRangeSnapshots(dateKeys: ISODateKey[]): Promise<DailyHealthSnapshot[]> {
    return Promise.all(dateKeys.map((key) => this.getDailySnapshot(key)));
  }
}
