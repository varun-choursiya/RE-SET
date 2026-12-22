import { Capacitor, registerPlugin } from '@capacitor/core';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export type HealthConnectAvailability =
  | 'AVAILABLE'
  | 'NOT_INSTALLED'
  | 'NOT_SUPPORTED'
  | 'UPDATE_REQUIRED'
  | 'BROWSER_UNSUPPORTED';

export interface NativeHealthDailyResult {
  date: string;
  stepsCount: number | null;
  distanceMeters: number | null;
  activeCaloriesKcal: number | null;
  exerciseMinutes: number | null;
  exerciseSessionsCount: number | null;
  avgHeartRateBpm: number | null;
  sleepMinutes: number | null;
  latestWeightKg: number | null;
  sources: string[];
  lastSyncedAt: string;
}

export interface ResetHealthConnectPlugin {
  checkAvailability(): Promise<{
    status: HealthConnectAvailability;
    message: string;
  }>;
  openHealthConnectInstall(): Promise<void>;
  openSamsungHealthGuidance(): Promise<void>;
  checkPermissions(): Promise<{ granted: string[]; missing: string[] }>;
  requestPermissions(): Promise<{ granted: boolean; grantedTypes: string[] }>;
  readDailyHealth(options: { dateKey: string }): Promise<NativeHealthDailyResult>;
}

export type WidgetRoutinePeriod = 'morning' | 'afternoon' | 'evening' | 'night';

export interface WidgetSnapshotTask {
  id: string;
  kind?: 'task' | 'step';
  title: string;
  completed: boolean;
  timeLabel?: string;
  period: WidgetRoutinePeriod;
}

export interface WidgetSnapshotPayload {
  userIdHash: string; // non-sensitive short hash (no email, no token, no raw credentials)
  dateKey: string;
  percentage: number;
  completedCount: number;
  remainingCount: number;
  totalCount: number;
  waterMl: number;
  waterGoalMl: number;
  stepsCount: number | null;
  stepsGoal: number;
  sleepLabel: string | null;
  todayTasks: WidgetSnapshotTask[];
  updatedAt: string;
}

export interface ResetWidgetsPlugin {
  updateSnapshot(payload: WidgetSnapshotPayload): Promise<{ updated: boolean }>;
  clearSnapshot(): Promise<{ cleared: boolean }>;
  refreshWidgets(): Promise<{ refreshed: boolean }>;
  getPendingDeepLink(): Promise<{ route: string | null }>;
  consumePendingTaskToggles(): Promise<{
    items: { taskId: string; dateKey: string; kind?: 'task' | 'step' }[];
  }>;
}

export const ResetHealthConnect =
  registerPlugin<ResetHealthConnectPlugin>('ResetHealthConnect');

export const ResetWidgets = registerPlugin<ResetWidgetsPlugin>('ResetWidgets');
