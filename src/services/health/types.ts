import type { ISODateKey } from '@/types/domain';

export type HealthProviderId = 'demo' | 'google-health-connect';

export type HealthConnectionStatus =
  | 'demo'
  | 'native-required'
  | 'disconnected'
  | 'connected'
  | 'permission-denied';

export interface DailyHealthSnapshot {
  date: ISODateKey;
  source: HealthProviderId;
  isDemoData: boolean;
  stepsCount: number;
  activeCalories: number;
  distanceKm: number;
  sleepHours: number | null;
  restingHeartRate: number | null;
  lastSyncedAt: string;
}

export interface HealthProviderCapability {
  id: HealthProviderId;
  label: string;
  description: string;
  status: HealthConnectionStatus;
  canSyncInCurrentRuntime: boolean;
  runtimeNote: string;
}

export interface HealthProvider {
  readonly id: HealthProviderId;
  getCapability(): HealthProviderCapability;
  requestPermissions(): Promise<{ granted: boolean; message: string }>;
  getDailySnapshot(dateKey: ISODateKey): Promise<DailyHealthSnapshot>;
  getRangeSnapshots(dateKeys: ISODateKey[]): Promise<DailyHealthSnapshot[]>;
}
