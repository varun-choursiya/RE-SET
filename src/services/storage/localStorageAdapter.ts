import type { AppState } from '@/types/domain';
import type { AppRepository } from '@/services/storage/types';
import {
  CURRENT_SCHEMA_VERSION,
  createSampleWorkspaceState,
  createStarterWorkspaceState,
  mergePreferencesWithDefaults,
} from '@/services/seed/sampleData';
import { toDateKey } from '@/lib/date';
import { createEmptyDailyRecord } from '@/lib/calculations';

const STORAGE_KEY = 'reset.workspace.v1';

function isValidStateShape(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AppState>;
  return (
    typeof candidate.schemaVersion === 'number' &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.routines) &&
    Array.isArray(candidate.habits) &&
    typeof candidate.dailyRecords === 'object' &&
    candidate.dailyRecords !== null &&
    Array.isArray(candidate.growthTracks) &&
    Array.isArray(candidate.studySessions) &&
    Array.isArray(candidate.projects) &&
    typeof candidate.preferences === 'object' &&
    candidate.preferences !== null
  );
}

function normalizeState(state: AppState): AppState {
  const normalizedPrefs = mergePreferencesWithDefaults(state.preferences);
  const withPrefs: AppState = {
    ...state,
    preferences: normalizedPrefs,
    schemaVersion: CURRENT_SCHEMA_VERSION,
  };
  return ensureTodayRecord(withPrefs);
}
/**
 * Ensures daily rollover preserves every past day intact while guaranteeing
 * an entry exists for the current local date.
 */
function ensureTodayRecord(state: AppState): AppState {
  const todayKey = toDateKey();
  const hasToday = Boolean(state.dailyRecords[todayKey]);
  if (hasToday && state.lastActiveDate === todayKey) {
    return state;
  }

  return {
    ...state,
    lastActiveDate: todayKey,
    dailyRecords: {
      ...state.dailyRecords,
      [todayKey]:
        state.dailyRecords[todayKey] ??
        createEmptyDailyRecord(todayKey, state.preferences),
    },
    updatedAt: new Date().toISOString(),
  };
}

export class LocalStorageRepository implements AppRepository {
  readonly kind = 'local-storage' as const;
  readonly label = 'Local Storage (Offline-First)';

  async load(): Promise<AppState> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const starter = createStarterWorkspaceState();
        await this.save(starter);
        return starter;
      }

      const parsed: unknown = JSON.parse(raw);
      if (!isValidStateShape(parsed)) {
        throw new Error('Stored workspace data had an unexpected format.');
      }

      return normalizeState(parsed);
    } catch (error) {
      console.error('[RE:SET] Failed to read local workspace:', error);
      throw error instanceof Error
        ? error
        : new Error('Unable to read saved data from browser storage.');
    }
  }

  async save(state: AppState): Promise<void> {
    try {
      const nextState: AppState = {
        ...state,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (error) {
      console.error('[RE:SET] Failed to persist workspace:', error);
      throw new Error(
        'Could not save changes to browser storage. Your storage quota may be full.'
      );
    }
  }

  async reset(mode: 'sample' | 'empty'): Promise<AppState> {
    const fresh =
      mode === 'sample'
        ? createSampleWorkspaceState()
        : createStarterWorkspaceState();
    await this.save(fresh);
    return fresh;
  }

  exportSnapshot(state: AppState): string {
    return JSON.stringify(state, null, 2);
  }

  async importSnapshot(rawJson: string): Promise<AppState> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }
    if (!isValidStateShape(parsed)) {
      throw new Error('This file does not match the RE:SET workspace schema.');
    }
    const normalized = normalizeState({
      ...parsed,
      dataOrigin: 'user',
      schemaVersion: CURRENT_SCHEMA_VERSION,
    });
    await this.save(normalized);
    return normalized;
  }
}
