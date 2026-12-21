import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AppState,
  DailyRecord,
  DailyReflection,
  GrowthMilestone,
  GrowthProject,
  GrowthTrack,
  HabitDefinition,
  ISODateKey,
  MeditationEntry,
  NotificationSettings,
  ProjectStatus,
  RoutineBlock,
  SleepEntry,
  SoundSettings,
  StudySession,
  TaskItem,
  UserPreferences,
  WorkoutEntry,
  WorkoutPlan,
  WorkoutSessionLog,
} from '@/types/domain';
import {
  getWorkspaceMeta,
  listOutboxEntries,
  setWorkspaceOwnerUid,
} from '@/services/storage/indexedDbAdapter';
import {
  flushOutboxToCloud,
  hasRemoteWorkspace,
  mergeWorkspaces,
  pullFullStateFromCloud,
  pushFullStateToCloud,
  queueIncrementalDiff,
  type SyncStatusKind,
} from '@/services/storage/firestoreSync';
import { useAuth } from '@/app/AuthContext';
import {
  createEmptyWorkspaceState,
  createStarterWorkspaceState,
} from '@/services/seed/sampleData';
import { buildEssentialStarterRoutines } from '@/services/seed/recommendedRoutine';
import type { MigrationChoice } from '@/components/layout/MigrationModal';
import type { OnboardingResult } from '@/features/onboarding/OnboardingScreen';
import { syncAndroidWidgetsSnapshot } from '@/services/widgets/widgetSyncService';
import { syncNativeScheduledNotifications } from '@/services/notifications/nativeNotificationService';
import { getAppRepository } from '@/services/storage';
import {
  getActiveHealthProvider,
  getAllHealthCapabilities,
  type DailyHealthSnapshot,
  type HealthProviderCapability,
} from '@/services/health';
import {
  getDueReminders,
  getNotificationCapability,
  isAudioSupported,
  isVibrationSupported,
  markReminderFired,
  playAppFeedback,
  playNotificationAlert,
  requestNotificationPermission,
  showSystemNotification,
  type NotificationCapability,
} from '@/services/notifications';
import { createEmptyDailyRecord } from '@/lib/calculations';
import { toDateKey } from '@/lib/date';
import { createId } from '@/lib/id';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'olive' | 'danger';
}

interface AppContextValue {
  state: AppState | null;
  todayKey: ISODateKey;
  todayRecord: DailyRecord | null;
  isLoading: boolean;
  error: string | null;
  saveError: string | null;
  storageLabel: string;
  syncStatus: SyncStatusKind;
  pendingSyncCount: number;
  lastSyncedAt: string | null;
  syncError: string | null;
  syncNow: () => Promise<void>;
  migrationPrompt: {
    open: boolean;
    hasRemote: boolean;
    localIsSample: boolean;
    busy: boolean;
  };
  resolveMigration: (choice: MigrationChoice) => Promise<void>;
  needsOnboarding: boolean;
  onboardingBusy: boolean;
  completeOnboarding: (result: OnboardingResult) => Promise<void>;
  resetOnboarding: () => void;
  addEssentialStarterRoutines: () => Promise<void>;
  healthSnapshot: DailyHealthSnapshot | null;
  healthCapabilities: HealthProviderCapability[];
  notificationCapability: NotificationCapability;
  audioSupported: boolean;
  vibrationSupported: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  retryLoad: () => Promise<void>;

  // Workspace controls
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  updateNotificationSettings: (
    updater: (prev: NotificationSettings) => NotificationSettings
  ) => void;
  updateSoundSettings: (patch: Partial<SoundSettings>) => void;
  requestBrowserNotifications: () => Promise<void>;
  refreshNotificationCapability: () => void;
  sendTestReminder: () => Promise<void>;
  resetWorkspace: (mode: 'sample' | 'empty') => Promise<void>;
  exportWorkspaceJson: () => void;
  importWorkspaceJson: (rawJson: string) => Promise<void>;

  // Tasks & Top 3 Priorities
  addTask: (
    title: string,
    options?: { isTopPriority?: boolean; estimatedMinutes?: number; dueTime?: string }
  ) => void;
  toggleTask: (taskId: string) => void;
  toggleTaskTopPriority: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  updateTaskTitle: (taskId: string, title: string) => void;
  updateTaskDueTime: (taskId: string, dueTime?: string) => void;

  // Routines
  toggleRoutineStep: (stepId: string, dateKey?: ISODateKey) => void;
  toggleRoutineStepEnabled: (routineId: string, stepId: string) => void;
  reorderRoutineStep: (routineId: string, stepId: string, direction: 'up' | 'down') => void;
  saveRoutine: (
    routine: Omit<RoutineBlock, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<void>;
  deleteRoutine: (routineId: string) => void;

  // Settings modal control
  settingsOpen: boolean;
  openSettings: (tab?: 'general' | 'notifications' | 'sound' | 'account') => void;
  closeSettings: () => void;
  settingsTab: 'general' | 'notifications' | 'sound' | 'account';
  setSettingsTab: (tab: 'general' | 'notifications' | 'sound' | 'account') => void;

  // Habits
  toggleHabit: (habitId: string, dateKey?: ISODateKey) => void;
  saveHabit: (habit: Omit<HabitDefinition, 'id' | 'createdAt' | 'archived'> & { id?: string; archived?: boolean }) => void;
  deleteHabit: (habitId: string) => void;
  restoreHabit: (habitId: string) => void;

  // Wellness & Reflection
  adjustWater: (deltaMl: number) => void;
  setWaterMl: (waterMl: number) => void;
  setStepsCount: (stepsCount: number) => void;
  setWalkingMinutes: (minutes: number) => void;
  updateSleep: (patch: Partial<SleepEntry>) => void;
  syncDemoSteps: () => void;
  updateWorkout: (patch: Partial<WorkoutEntry>) => void;
  updateMeditation: (patch: Partial<MeditationEntry>) => void;
  updateReflection: (patch: Partial<DailyReflection>) => void;

  // Growth
  saveGrowthCategory: (
    category: Omit<GrowthTrack, 'id' | 'totalCompletedHours'> & { id?: string }
  ) => void;
  toggleGrowthCategoryArchived: (trackId: string) => void;
  deleteGrowthCategory: (
    trackId: string,
    options: { mode: 'move' | 'uncategorized'; targetTrackId?: string }
  ) => void;
  saveGrowthMilestones: (trackId: string, milestones: GrowthMilestone[]) => void;
  addStudySession: (session: Omit<StudySession, 'id' | 'createdAt'>) => void;
  deleteStudySession: (sessionId: string) => void;
  updateTrackGoal: (trackId: string, weeklyGoalHours: number) => void;
  toggleTrackMilestone: (trackId: string, delta: number) => void;
  saveProject: (project: Omit<GrowthProject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  toggleProjectMilestone: (projectId: string, milestoneId: string) => void;
  updateProjectStatus: (projectId: string, status: ProjectStatus) => void;
  deleteProject: (projectId: string) => void;

  // Custom Workout Plans & Execution History
  saveWorkoutPlan: (
    plan: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
  duplicateWorkoutPlan: (planId: string) => void;
  toggleWorkoutPlanActive: (planId: string) => void;
  deleteWorkoutPlan: (planId: string) => void;
  logWorkoutSession: (session: Omit<WorkoutSessionLog, 'id'>) => WorkoutSessionLog;
  deleteWorkoutSession: (sessionId: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, isFirebaseConfigured, isNewRegistration, clearNewRegistration } = useAuth();
  const repository = useMemo(() => getAppRepository(), []);
  const healthProvider = useMemo(() => getActiveHealthProvider(), []);
  const healthCapabilities = useMemo(() => getAllHealthCapabilities(), []);

  const [state, setState] = useState<AppState | null>(null);
  const [todayKey, setTodayKey] = useState<ISODateKey>(() => toDateKey());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatusKind>('local-only');
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [onboardingBusy, setOnboardingBusy] = useState(false);
  const [migrationPrompt, setMigrationPrompt] = useState<{
    open: boolean;
    hasRemote: boolean;
    localIsSample: boolean;
    busy: boolean;
  }>({ open: false, hasRemote: false, localIsSample: false, busy: false });
  const [healthSnapshot, setHealthSnapshot] = useState<DailyHealthSnapshot | null>(null);
  const [notificationCapability, setNotificationCapability] = useState<NotificationCapability>(
    () => getNotificationCapability()
  );
  const audioSupported = useMemo(() => isAudioSupported(), []);
  const vibrationSupported = useMemo(() => isVibrationSupported(), []);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'notifications' | 'sound' | 'account'>('general');
  const isInitialMount = useRef(true);
  const prevPersistedStateRef = useRef<AppState | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const widgetTimerRef = useRef<number | null>(null);
  const notifTimerRef = useRef<number | null>(null);
  const lastWidgetSigRef = useRef<string>('');
  const lastNotifSigRef = useRef<string>('');
  const cloudReadyUidRef = useRef<string | null>(null);
  const stateRef = useRef<AppState | null>(null);
  stateRef.current = state;

  const openSettings = useCallback((tab: 'general' | 'notifications' | 'sound' | 'account' = 'general') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const closeSettings = useCallback(() => {
    setSettingsOpen(false);
  }, []);

  const pushToast = useCallback((text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = createId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadWorkspace = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const loaded = await repository.load();
      setState(loaded);
      setTodayKey(toDateKey());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your workspace data.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  // Persist locally to IndexedDB immediately + debounce incremental cloud diff outbox
  useEffect(() => {
    if (isInitialMount.current) {
      if (state !== null) {
        isInitialMount.current = false;
        prevPersistedStateRef.current = state;
      }
      return;
    }
    if (!state) return;
    let cancelled = false;
    const prevSnapshot = prevPersistedStateRef.current;
    prevPersistedStateRef.current = state;

    void repository
      .save(state)
      .then(() => {
        if (!cancelled) setSaveError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setSaveError(
            err instanceof Error ? err.message : 'Unable to save changes locally.'
          );
        }
      });

    // Debounce native Android widget & notification bridge calls so typing/scrolling never lags
    if (user) {
      if (widgetTimerRef.current) window.clearTimeout(widgetTimerRef.current);
      widgetTimerRef.current = window.setTimeout(() => {
        const rec = state.dailyRecords[todayKey];
        const sig = JSON.stringify({
          d: todayKey,
          o: state.dataOrigin,
          t: state.tasks.map((x) => [x.id, x.title, x.completed, x.date, x.dueTime]),
          rs: rec?.completedRoutineStepIds ?? [],
          h: rec?.completedHabitIds ?? [],
          w: rec?.waterMl ?? 0,
          wg: rec?.waterGoalMl ?? 0,
          s: rec?.stepsCount ?? 0,
          wo: rec?.workout?.completed ?? false,
          sl: rec?.sleep ?? null,
        });
        if (sig !== lastWidgetSigRef.current) {
          lastWidgetSigRef.current = sig;
          void syncAndroidWidgetsSnapshot(user.uid, state, todayKey);
        }
      }, 450);
    }

    if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
    notifTimerRef.current = window.setTimeout(() => {
      const notifSig = JSON.stringify({
        d: todayKey,
        n: state.preferences.notifications,
        snd: [
          state.preferences.sound.notificationSoundsEnabled,
          state.preferences.sound.vibrationEnabled,
        ],
        r: state.routines.map((r) => [r.id, r.reminderEnabled, r.reminderTime, r.startTime]),
        h: state.habits.map((h) => [h.id, h.archived, h.reminderEnabled, h.reminderTime]),
        t: state.tasks.map((t) => [t.id, t.completed, t.date, t.dueTime]),
      });
      if (notifSig !== lastNotifSigRef.current) {
        lastNotifSigRef.current = notifSig;
        void syncNativeScheduledNotifications(state, todayKey);
      }
    }, 1200);

    // Queue incremental Firestore sync delta when signed in and migration is resolved
    if (user && isFirebaseConfigured && cloudReadyUidRef.current === user.uid && prevSnapshot) {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        void (async () => {
          try {
            await queueIncrementalDiff(user.uid, prevSnapshot, state);
            const queued = await listOutboxEntries(user.uid);
            setPendingSyncCount(queued.length);
            if (!navigator.onLine) {
              setSyncStatus('offline');
              return;
            }
            setSyncStatus('syncing');
            await flushOutboxToCloud(user.uid);
            setPendingSyncCount(0);
            setLastSyncedAt(new Date().toISOString());
            setSyncError(null);
            setSyncStatus('synced');
          } catch (err) {
            setSyncError(err instanceof Error ? err.message : 'Cloud sync failed.');
            setSyncStatus(navigator.onLine ? 'error' : 'offline');
          }
        })();
      }, 1000);
    }

    return () => {
      cancelled = true;
    };
  }, [state, repository, user, isFirebaseConfigured]);

  const syncNow = useCallback(async () => {
    if (!user || !isFirebaseConfigured) {
      setSyncStatus('local-only');
      return;
    }
    if (!navigator.onLine) {
      const queued = await listOutboxEntries(user.uid);
      setPendingSyncCount(queued.length);
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      await flushOutboxToCloud(user.uid);
      const remote = await pullFullStateFromCloud(user.uid);
      if (remote && stateRef.current) {
        const merged = mergeWorkspaces(stateRef.current, remote);
        prevPersistedStateRef.current = merged;
        setState(merged);
        await repository.save(merged);
      }
      setPendingSyncCount(0);
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus('synced');
      pushToast('Cloud workspace synced', 'olive');
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Unable to sync with Firestore.');
      setSyncStatus('error');
    }
  }, [user, isFirebaseConfigured, repository, pushToast]);

  // First-sign-in cloud check & explicit migration / onboarding gate
  useEffect(() => {
    if (!user || !isFirebaseConfigured) {
      cloudReadyUidRef.current = null;
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      setNeedsOnboarding(false);
      setMigrationPrompt({ open: false, hasRemote: false, localIsSample: false, busy: false });
      setSyncStatus('local-only');
      return;
    }

    if (!stateRef.current) return;

    let active = true;
    const initCloud = async () => {
      const meta = await getWorkspaceMeta();
      if (!active) return;

      // Returning signed-in user already bound to this device
      if (meta?.ownerUid === user.uid) {
        cloudReadyUidRef.current = user.uid;
        if (navigator.onLine) {
          void syncNow();
        } else {
          setSyncStatus('offline');
        }
        return;
      }

      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }

      try {
        const hasRemote = await hasRemoteWorkspace(user.uid);
        if (!active) return;

        // Brand-new account (no remote cloud doc): initialize 12 essential starter tasks ONCE & go straight to dashboard!
        if (!hasRemote && (isNewRegistration || stateRef.current?.dataOrigin === 'sample')) {
          const starter = createStarterWorkspaceState(
            user.displayName ?? 'You',
            toDateKey()
          );
          prevPersistedStateRef.current = starter;
          await repository.save(starter);
          await setWorkspaceOwnerUid(user.uid);
          if (!active) return;
          setState(starter);
          setTodayKey(toDateKey());
          clearNewRegistration();
          cloudReadyUidRef.current = user.uid;
          await pushFullStateToCloud(user.uid, starter);
          setLastSyncedAt(new Date().toISOString());
          setSyncError(null);
          setSyncStatus('synced');
          pushToast('Essential daily tasks ready', 'olive');
          return;
        }

        // Returning cloud account when local holds only initial starter/sample: pull cloud cleanly without overwriting
        if (
          hasRemote &&
          (stateRef.current?.dataOrigin === 'sample' ||
            (stateRef.current?.tasks.length === 0 &&
              stateRef.current?.habits.length === 0 &&
              (stateRef.current?.studySessions.length ?? 0) === 0))
        ) {
          const remote = await pullFullStateFromCloud(user.uid);
          if (!active) return;
          if (remote) {
            prevPersistedStateRef.current = remote;
            await repository.save(remote);
            await setWorkspaceOwnerUid(user.uid);
            setState(remote);
            cloudReadyUidRef.current = user.uid;
            setLastSyncedAt(new Date().toISOString());
            setSyncStatus('synced');
            return;
          }
        }

        setMigrationPrompt({
          open: true,
          hasRemote,
          localIsSample: stateRef.current?.dataOrigin === 'sample',
          busy: false,
        });
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to check cloud workspace.');
        setSyncStatus('error');
      }
    };

    void initCloud();
    return () => {
      active = false;
    };
  }, [user, isFirebaseConfigured, isNewRegistration, clearNewRegistration, repository, syncNow, pushToast]);

  const addEssentialStarterRoutines = useCallback(async () => {
    const current = stateRef.current;
    if (!current) return;
    const starter = buildEssentialStarterRoutines();
    const existingIds = new Set(current.routines.map((r) => r.id));
    const toAdd = starter.filter((r) => !existingIds.has(r.id));
    if (toAdd.length === 0) {
      pushToast('Essential daily tasks are already in your routine', 'neutral');
      return;
    }
    const nowIso = new Date().toISOString();
    const nextState: AppState = {
      ...current,
      dataOrigin: 'user',
      routines: [...current.routines, ...toAdd],
      onboarding: {
        completed: true,
        choice: 'recommended',
        routineInitialized: true,
        completedAt: nowIso,
      },
      updatedAt: nowIso,
    };
    await repository.save(nextState);
    setState(nextState);
    pushToast('Added 12 essential daily tasks', 'olive');
  }, [repository, pushToast]);

  const completeOnboarding = useCallback(
    async (result: OnboardingResult) => {
      if (!user) return;
      setOnboardingBusy(true);
      try {
        const current = stateRef.current;
        const alreadyInitialized = Boolean(current?.onboarding?.routineInitialized);
        const nowIso = new Date().toISOString();
        const today = toDateKey();

        let base = createEmptyWorkspaceState(today);
        const displayName = user.displayName?.trim() || 'You';
        base = {
          ...base,
          dataOrigin: 'user',
          preferences: {
            ...base.preferences,
            displayName,
            waterGoalMl: result.waterGoalMl,
            intendedBedtime: result.bedTime,
            intendedWakeTime: result.wakeTime,
          },
          dailyRecords: {
            [today]: {
              ...createEmptyDailyRecord(today, {
                ...base.preferences,
                displayName,
                waterGoalMl: result.waterGoalMl,
                intendedBedtime: result.bedTime,
                intendedWakeTime: result.wakeTime,
              }),
              sleep: {
                intendedBedtime: result.bedTime,
                intendedWakeTime: result.wakeTime,
                updatedAt: nowIso,
              },
            },
          },
          onboarding: {
            completed: true,
            choice: result.choice,
            routineInitialized: result.choice === 'recommended' ? true : alreadyInitialized,
            completedAt: nowIso,
          },
        };

        // Idempotent: never duplicate starter routines if already initialized
        if (result.choice === 'recommended') {
          base.routines = buildEssentialStarterRoutines();
        }

        prevPersistedStateRef.current = base;
        await repository.save(base);
        await setWorkspaceOwnerUid(user.uid);
        setState(base);
        setTodayKey(today);
        clearNewRegistration();
        setNeedsOnboarding(false);
        cloudReadyUidRef.current = user.uid;

        if (isFirebaseConfigured && navigator.onLine) {
          await pushFullStateToCloud(user.uid, base);
          setLastSyncedAt(nowIso);
          setSyncStatus('synced');
        }
        pushToast(
          result.choice === 'recommended'
            ? 'Your daily routine is ready'
            : 'Clean workspace ready',
          'olive'
        );
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : 'Could not complete onboarding',
          'danger'
        );
      } finally {
        setOnboardingBusy(false);
      }
    },
    [user, repository, clearNewRegistration, isFirebaseConfigured, pushToast]
  );

  const resetOnboarding = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        onboarding: {
          completed: false,
          choice: null,
          routineInitialized: prev.onboarding?.routineInitialized,
        },
      };
    });
    setNeedsOnboarding(true);
    setSettingsOpen(false);
  }, []);

  const resolveMigration = useCallback(
    async (choice: MigrationChoice) => {
      if (!user || !stateRef.current) return;
      setMigrationPrompt((prev) => ({ ...prev, busy: true }));
      setSyncStatus('syncing');
      try {
        let nextState: AppState;
        if (choice === 'start-fresh') {
          nextState = createStarterWorkspaceState(
            user.displayName ?? 'You',
            toDateKey()
          );
          await pushFullStateToCloud(user.uid, nextState);
        } else if (choice === 'upload-local') {
          nextState = { ...stateRef.current, dataOrigin: 'user' };
          await pushFullStateToCloud(user.uid, nextState);
        } else if (choice === 'use-cloud') {
          const remote = await pullFullStateFromCloud(user.uid);
          nextState = remote ?? createEmptyWorkspaceState(toDateKey());
        } else {
          const remote = await pullFullStateFromCloud(user.uid);
          nextState = remote
            ? mergeWorkspaces(stateRef.current, remote)
            : { ...stateRef.current, dataOrigin: 'user' };
          await pushFullStateToCloud(user.uid, nextState);
        }

        prevPersistedStateRef.current = nextState;
        await repository.save(nextState);
        await setWorkspaceOwnerUid(user.uid);
        setState(nextState);
        cloudReadyUidRef.current = user.uid;
        setPendingSyncCount(0);
        setLastSyncedAt(new Date().toISOString());
        setSyncError(null);
        setSyncStatus('synced');
        setMigrationPrompt({ open: false, hasRemote: false, localIsSample: false, busy: false });
        pushToast('Cloud workspace connected', 'olive');
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Migration failed.');
        setSyncStatus('error');
        setMigrationPrompt((prev) => ({ ...prev, busy: false }));
      }
    },
    [user, repository, pushToast]
  );

  // Resume sync automatically when connectivity returns
  useEffect(() => {
    const onOnline = () => {
      if (user && isFirebaseConfigured && cloudReadyUidRef.current === user.uid) {
        void syncNow();
      }
    };
    const onOffline = () => {
      if (user && isFirebaseConfigured) {
        setSyncStatus('offline');
      }
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [user, isFirebaseConfigured, syncNow]);

  // Fetch clearly labeled health snapshot for today
  useEffect(() => {
    let active = true;
    void healthProvider
      .getDailySnapshot(todayKey)
      .then((snap) => {
        if (active) setHealthSnapshot(snap);
      })
      .catch(() => {
        if (active) setHealthSnapshot(null);
      });
    return () => {
      active = false;
    };
  }, [healthProvider, todayKey]);

  // Daily rollover watcher (preserves past dates intact)
  useEffect(() => {
    const checkDateRollover = () => {
      const currentKey = toDateKey();
      if (currentKey !== todayKey) {
        setTodayKey(currentKey);
        setState((prev) => {
          if (!prev) return prev;
          if (prev.dailyRecords[currentKey]) {
            return { ...prev, lastActiveDate: currentKey };
          }
          return {
            ...prev,
            lastActiveDate: currentKey,
            dailyRecords: {
              ...prev.dailyRecords,
              [currentKey]: createEmptyDailyRecord(currentKey, prev.preferences),
            },
          };
        });
      }
    };
    const interval = window.setInterval(checkDateRollover, 60_000);
    document.addEventListener('visibilitychange', checkDateRollover);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkDateRollover);
    };
  }, [todayKey]);

  const refreshNotificationCapability = useCallback(() => {
    setNotificationCapability(getNotificationCapability());
  }, []);

  // Real client-side reminder scheduler with persistent deduplication
  useEffect(() => {
    const evaluateDueReminders = async () => {
      const current = stateRef.current;
      if (!current) return;
      if (!current.preferences.notifications.globalEnabled) return;

      const dateKey = toDateKey();
      const due = getDueReminders(current, dateKey, new Date());
      if (due.length === 0) return;

      for (const reminder of due) {
        // Mark fired BEFORE awaiting async notification API to prevent duplicates
        markReminderFired(dateKey, reminder.dedupKey);
        const { sound } = current.preferences;
        playNotificationAlert(sound);
        await showSystemNotification({
          title: reminder.title,
          body: reminder.body,
          tag: `${dateKey}:${reminder.dedupKey}`,
          silent: true, // Web Audio tone handles sound independently
        });
        pushToast(`${reminder.title} — ${reminder.body}`, 'olive');
      }
    };

    void evaluateDueReminders();
    const timer = window.setInterval(() => {
      void evaluateDueReminders();
    }, 20_000);

    const onVisibilityOrFocus = () => {
      refreshNotificationCapability();
      void evaluateDueReminders();
    };
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('focus', onVisibilityOrFocus);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('focus', onVisibilityOrFocus);
    };
  }, [pushToast, refreshNotificationCapability]);

  const mutateRecord = useCallback(
    (dateKey: ISODateKey, updater: (record: DailyRecord, prev: AppState) => DailyRecord) => {
      setState((prev) => {
        if (!prev) return prev;
        const base =
          prev.dailyRecords[dateKey] ??
          createEmptyDailyRecord(dateKey, prev.preferences);
        const nextRecord = updater(base, prev);
        return {
          ...prev,
          dailyRecords: {
            ...prev.dailyRecords,
            [dateKey]: nextRecord,
          },
          updatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  // Workspace actions
  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setState((prev) => {
        if (!prev) return prev;
        const nextPrefs = { ...prev.preferences, ...patch };
        const currentRec =
          prev.dailyRecords[todayKey] ??
          createEmptyDailyRecord(todayKey, nextPrefs);
        return {
          ...prev,
          preferences: nextPrefs,
          dailyRecords: {
            ...prev.dailyRecords,
            [todayKey]: {
              ...currentRec,
              waterGoalMl: nextPrefs.waterGoalMl,
              stepsGoal: nextPrefs.stepsGoal,
            },
          },
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Preferences updated', 'olive');
    },
    [todayKey, pushToast]
  );

  const updateNotificationSettings = useCallback(
    (updater: (prev: NotificationSettings) => NotificationSettings) => {
      setState((prev) => {
        if (!prev) return prev;
        const nextNotifications = updater(prev.preferences.notifications);
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            notifications: nextNotifications,
          },
          updatedAt: new Date().toISOString(),
        };
      });
    },
    []
  );

  const updateSoundSettings = useCallback((patch: Partial<SoundSettings>) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          sound: {
            ...prev.preferences.sound,
            ...patch,
          },
        },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const requestBrowserNotifications = useCallback(async () => {
    const result = await requestNotificationPermission();
    setNotificationCapability(getNotificationCapability());
    if (result.permission === 'granted') {
      pushToast(result.message, 'olive');
    } else if (result.permission === 'denied') {
      pushToast(result.message, 'danger');
    } else {
      pushToast(result.message, 'neutral');
    }
  }, [pushToast]);

  const sendTestReminder = useCallback(async () => {
    const current = stateRef.current;
    if (!current) return;
    if (!current.preferences.notifications.globalEnabled) {
      pushToast('Enable global notifications first to send a test reminder.', 'neutral');
      return;
    }

    const { playedSound, vibrated } = playNotificationAlert(current.preferences.sound);
    const sys = await showSystemNotification({
      title: 'RE:SET · Test reminder',
      body: 'Your notifications and alert preferences are active.',
      tag: `test-${Date.now()}`,
      silent: true,
    });

    const parts: string[] = [];
    if (sys.delivered) {
      parts.push(sys.via === 'service-worker' ? 'system notification' : 'browser notification');
    } else {
      parts.push('in-app toast');
    }
    if (playedSound) parts.push('tone');
    if (vibrated) parts.push('vibration');

    pushToast(`Test reminder sent (${parts.join(' + ')})`, 'olive');
  }, [pushToast]);

  const resetWorkspace = useCallback(
    async (mode: 'sample' | 'empty') => {
      try {
        const fresh = await repository.reset(mode);
        setState(fresh);
        setTodayKey(toDateKey());
        pushToast(
          mode === 'sample'
            ? 'Sample workspace restored'
            : 'Fresh workspace ready for your real data',
          'olive'
        );
      } catch (err) {
        pushToast(
          err instanceof Error ? err.message : 'Could not reset workspace',
          'danger'
        );
      }
    },
    [repository, pushToast]
  );

  const exportWorkspaceJson = useCallback(() => {
    if (!state) return;
    const json = repository.exportSnapshot(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reset-backup-${todayKey}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushToast('Workspace backup exported', 'olive');
  }, [state, repository, todayKey, pushToast]);

  const importWorkspaceJson = useCallback(
    async (rawJson: string) => {
      const imported = await repository.importSnapshot(rawJson);
      setState(imported);
      pushToast('Workspace backup imported', 'olive');
    },
    [repository, pushToast]
  );

  // Tasks
  const addTask = useCallback(
    (
      title: string,
      options?: { isTopPriority?: boolean; estimatedMinutes?: number; dueTime?: string }
    ) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setState((prev) => {
        if (!prev) return prev;
        const todayTasks = prev.tasks.filter((t) => t.date === todayKey);
        const topCount = todayTasks.filter((t) => t.isTopPriority).length;
        const shouldBeTop = Boolean(options?.isTopPriority && topCount < 3);
        const nextTask: TaskItem = {
          id: createId('tsk'),
          date: todayKey,
          title: trimmed,
          completed: false,
          isTopPriority: shouldBeTop,
          priorityOrder: shouldBeTop ? ((topCount + 1) as 1 | 2 | 3) : undefined,
          dueTime: options?.dueTime || undefined,
          estimatedMinutes: options?.estimatedMinutes,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          tasks: [nextTask, ...prev.tasks],
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [todayKey]
  );

  const toggleTask = useCallback((taskId: string) => {
    const current = stateRef.current;
    const target = current?.tasks.find((t) => t.id === taskId);
    if (current && target) {
      playAppFeedback(target.completed ? 'uncheck' : 'check', current.preferences.sound);
    }
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                completed: !task.completed,
                completedAt: !task.completed ? new Date().toISOString() : undefined,
              }
            : task
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const toggleTaskTopPriority = useCallback(
    (taskId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return prev;
        if (!target.isTopPriority) {
          const topCount = prev.tasks.filter(
            (t) => t.date === target.date && t.isTopPriority
          ).length;
          if (topCount >= 3) {
            pushToast('You can pin up to three priorities per day', 'neutral');
            return prev;
          }
        }
        const nextTasks = prev.tasks.map((t) =>
          t.id === taskId
            ? { ...t, isTopPriority: !t.isTopPriority }
            : t
        );
        // Re-index priority orders cleanly for that day
        let order = 1;
        return {
          ...prev,
          tasks: nextTasks.map((t) => {
            if (t.date === target.date && t.isTopPriority && order <= 3) {
              const assigned = order as 1 | 2 | 3;
              order += 1;
              return { ...t, priorityOrder: assigned };
            }
            return t.date === target.date ? { ...t, priorityOrder: undefined } : t;
          }),
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [pushToast]
  );

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateTaskTitle = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, title: trimmed } : t
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateTaskDueTime = useCallback((taskId: string, dueTime?: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, dueTime: dueTime || undefined } : t
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  // Routines
  const toggleRoutineStep = useCallback(
    (stepId: string, dateKey: ISODateKey = todayKey) => {
      const current = stateRef.current;
      const wasDone = Boolean(
        current?.dailyRecords[dateKey]?.completedRoutineStepIds.includes(stepId)
      );
      if (current) {
        playAppFeedback(wasDone ? 'uncheck' : 'check', current.preferences.sound);
      }
      mutateRecord(dateKey, (record) => {
        const exists = record.completedRoutineStepIds.includes(stepId);
        return {
          ...record,
          completedRoutineStepIds: exists
            ? record.completedRoutineStepIds.filter((id) => id !== stepId)
            : [...record.completedRoutineStepIds, stepId],
        };
      });
    },
    [mutateRecord, todayKey]
  );

  const toggleRoutineStepEnabled = useCallback((routineId: string, stepId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const nowIso = new Date().toISOString();
      return {
        ...prev,
        routines: prev.routines.map((r) =>
          r.id === routineId
            ? {
                ...r,
                updatedAt: nowIso,
                steps: r.steps.map((s) =>
                  s.id === stepId
                    ? { ...s, enabled: s.enabled === false ? true : false }
                    : s
                ),
              }
            : r
        ),
        updatedAt: nowIso,
      };
    });
  }, []);

  const reorderRoutineStep = useCallback(
    (routineId: string, stepId: string, direction: 'up' | 'down') => {
      setState((prev) => {
        if (!prev) return prev;
        const nowIso = new Date().toISOString();
        return {
          ...prev,
          routines: prev.routines.map((r) => {
            if (r.id !== routineId) return r;
            const idx = r.steps.findIndex((s) => s.id === stepId);
            if (idx === -1) return r;
            const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (swapIdx < 0 || swapIdx >= r.steps.length) return r;
            const nextSteps = [...r.steps];
            const temp = nextSteps[idx];
            nextSteps[idx] = nextSteps[swapIdx];
            nextSteps[swapIdx] = temp;
            return { ...r, steps: nextSteps, updatedAt: nowIso };
          }),
          updatedAt: nowIso,
        };
      });
    },
    []
  );

  const saveRoutine = useCallback(
    async (
      input: Omit<RoutineBlock, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): Promise<void> => {
      const current = stateRef.current;
      if (!current) {
        throw new Error('Workspace is still loading. Please try again.');
      }

      const nowIso = new Date().toISOString();
      const existing = input.id
        ? current.routines.find((r) => r.id === input.id)
        : undefined;

      // Preserve existing completion history & deduplicate steps by id
      const uniqueSteps: RoutineBlock['steps'] = [];
      const seenStepIds = new Set<string>();
      for (const s of input.steps) {
        if (seenStepIds.has(s.id)) continue;
        seenStepIds.add(s.id);
        uniqueSteps.push(s);
      }

      const nextRoutines = existing
        ? current.routines.map((r) =>
            r.id === existing.id
              ? {
                  ...existing,
                  ...input,
                  id: existing.id,
                  steps: uniqueSteps,
                  updatedAt: nowIso,
                }
              : r
          )
        : [
            ...current.routines,
            {
              ...input,
              id: input.id ?? createId('rtn'),
              steps: uniqueSteps,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          ];

      const nextState: AppState = {
        ...current,
        routines: nextRoutines,
        updatedAt: nowIso,
      };

      // Persist directly to IndexedDB FIRST so failures keep the modal open with an error
      await repository.save(nextState);
      setState(nextState);
      pushToast(existing ? 'Routine updated' : 'Routine created', 'olive');
    },
    [repository, pushToast]
  );

  const deleteRoutine = useCallback(
    (routineId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          routines: prev.routines.filter((r) => r.id !== routineId),
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Routine removed', 'neutral');
    },
    [pushToast]
  );

  // Habits
  const toggleHabit = useCallback(
    (habitId: string, dateKey: ISODateKey = todayKey) => {
      const current = stateRef.current;
      const wasDone = Boolean(
        current?.dailyRecords[dateKey]?.completedHabitIds.includes(habitId)
      );
      if (current) {
        playAppFeedback(wasDone ? 'uncheck' : 'check', current.preferences.sound);
      }
      mutateRecord(dateKey, (record) => {
        const exists = record.completedHabitIds.includes(habitId);
        return {
          ...record,
          completedHabitIds: exists
            ? record.completedHabitIds.filter((id) => id !== habitId)
            : [...record.completedHabitIds, habitId],
        };
      });
    },
    [mutateRecord, todayKey]
  );

  const saveHabit = useCallback(
    (
      input: Omit<HabitDefinition, 'id' | 'createdAt' | 'archived'> & {
        id?: string;
        archived?: boolean;
      }
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const existing = input.id
          ? prev.habits.find((h) => h.id === input.id)
          : undefined;
        if (existing) {
          return {
            ...prev,
            habits: prev.habits.map((h) =>
              h.id === existing.id
                ? {
                    ...existing,
                    ...input,
                    id: existing.id,
                    archived: input.archived ?? existing.archived,
                  }
                : h
            ),
            updatedAt: nowIso,
          };
        }
        const created: HabitDefinition = {
          ...input,
          id: input.id ?? createId('hab'),
          createdAt: nowIso,
          archived: input.archived ?? false,
        };
        return {
          ...prev,
          habits: [...prev.habits, created],
          updatedAt: nowIso,
        };
      });
      pushToast('Habit saved', 'olive');
    },
    [pushToast]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      // Soft-archive instead of deleting so historical check-ins & streaks remain preserved
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitId ? { ...h, archived: true } : h
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Habit archived — historical check-ins preserved', 'olive');
    },
    [pushToast]
  );

  const restoreHabit = useCallback(
    (habitId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitId ? { ...h, archived: false } : h
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Habit restored to active checklist', 'olive');
    },
    [pushToast]
  );

  // Wellness
  const adjustWater = useCallback(
    (deltaMl: number) => {
      const current = stateRef.current;
      if (current && deltaMl > 0) {
        const rec = current.dailyRecords[todayKey];
        const nextMl = (rec?.waterMl ?? 0) + deltaMl;
        const hitGoal =
          rec && rec.waterMl < rec.waterGoalMl && nextMl >= rec.waterGoalMl;
        playAppFeedback(hitGoal ? 'milestone' : 'water', current.preferences.sound);
      }
      mutateRecord(todayKey, (record) => ({
        ...record,
        waterMl: Math.max(0, Math.min(8000, record.waterMl + deltaMl)),
      }));
    },
    [mutateRecord, todayKey]
  );

  const setWaterMl = useCallback(
    (waterMl: number) => {
      mutateRecord(todayKey, (record) => ({
        ...record,
        waterMl: Math.max(0, Math.min(8000, Math.round(waterMl))),
      }));
    },
    [mutateRecord, todayKey]
  );

  const setStepsCount = useCallback(
    (stepsCount: number) => {
      mutateRecord(todayKey, (record) => ({
        ...record,
        stepsCount: Math.max(0, Math.min(100000, Math.round(stepsCount))),
      }));
    },
    [mutateRecord, todayKey]
  );

  const setWalkingMinutes = useCallback(
    (minutes: number) => {
      mutateRecord(todayKey, (record) => ({
        ...record,
        walkingMinutes: Math.max(0, Math.min(600, Math.round(minutes))),
      }));
    },
    [mutateRecord, todayKey]
  );

  const updateSleep = useCallback(
    (patch: Partial<SleepEntry>) => {
      const nowIso = new Date().toISOString();
      mutateRecord(todayKey, (record, prev) => {
        const currentSleep: SleepEntry = record.sleep ?? {
          intendedBedtime: prev.preferences.intendedBedtime ?? '22:30',
          intendedWakeTime: prev.preferences.intendedWakeTime ?? '06:30',
        };
        return {
          ...record,
          sleep: { ...currentSleep, ...patch, updatedAt: nowIso },
        };
      });
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            intendedBedtime: patch.intendedBedtime ?? prev.preferences.intendedBedtime,
            intendedWakeTime: patch.intendedWakeTime ?? prev.preferences.intendedWakeTime,
          },
          updatedAt: nowIso,
        };
      });
    },
    [mutateRecord, todayKey]
  );

  const syncDemoSteps = useCallback(() => {
    if (!healthSnapshot) return;
    mutateRecord(todayKey, (record) => ({
      ...record,
      stepsCount: healthSnapshot.stepsCount,
    }));
    pushToast('Synced demo preview steps (not live Health Connect)', 'neutral');
  }, [healthSnapshot, mutateRecord, todayKey, pushToast]);

  const updateWorkout = useCallback(
    (patch: Partial<WorkoutEntry>) => {
      const current = stateRef.current;
      if (current && typeof patch.completed === 'boolean') {
        playAppFeedback(
          patch.completed ? 'milestone' : 'uncheck',
          current.preferences.sound
        );
      }
      mutateRecord(todayKey, (record) => {
        const nextWorkout: WorkoutEntry = {
          ...record.workout,
          ...patch,
        };
        if (patch.completed === true && !nextWorkout.completedAt) {
          nextWorkout.completedAt = new Date().toISOString();
        }
        return {
          ...record,
          workout: nextWorkout,
        };
      });
    },
    [mutateRecord, todayKey]
  );

  const updateMeditation = useCallback(
    (patch: Partial<MeditationEntry>) => {
      const current = stateRef.current;
      if (current && typeof patch.completed === 'boolean') {
        playAppFeedback(
          patch.completed ? 'milestone' : 'uncheck',
          current.preferences.sound
        );
      }
      mutateRecord(todayKey, (record) => {
        const nextMeditation: MeditationEntry = {
          ...record.meditation,
          ...patch,
        };
        if (patch.completed === true && !nextMeditation.completedAt) {
          nextMeditation.completedAt = new Date().toISOString();
        }
        return {
          ...record,
          meditation: nextMeditation,
        };
      });
    },
    [mutateRecord, todayKey]
  );

  const updateReflection = useCallback(
    (patch: Partial<DailyReflection>) => {
      mutateRecord(todayKey, (record) => ({
        ...record,
        reflection: {
          ...record.reflection,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    [mutateRecord, todayKey]
  );

  // Growth
  const addStudySession = useCallback(
    (input: Omit<StudySession, 'id' | 'createdAt'>) => {
      const nowIso = new Date().toISOString();
      const newSession: StudySession = {
        ...input,
        id: createId('ses'),
        createdAt: nowIso,
      };
      setState((prev) => {
        if (!prev) return prev;
        const sessions = [newSession, ...prev.studySessions];
        const tracks = prev.growthTracks.map((track) => {
          if (track.id !== input.trackId) return track;
          const totalMins = sessions
            .filter((s) => s.trackId === track.id)
            .reduce((sum, s) => sum + s.durationMinutes, 0);
          return {
            ...track,
            totalCompletedHours: Math.round((totalMins / 60) * 10) / 10,
          };
        });
        return {
          ...prev,
          studySessions: sessions,
          growthTracks: tracks,
          updatedAt: nowIso,
        };
      });
      pushToast(`Logged ${input.durationMinutes} min study session`, 'olive');
    },
    [pushToast]
  );

  const deleteStudySession = useCallback((sessionId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const sessions = prev.studySessions.filter((s) => s.id !== sessionId);
      const tracks = prev.growthTracks.map((track) => {
        const totalMins = sessions
          .filter((s) => s.trackId === track.id)
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        return {
          ...track,
          totalCompletedHours: Math.round((totalMins / 60) * 10) / 10,
        };
      });
      return {
        ...prev,
        studySessions: sessions,
        growthTracks: tracks,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateTrackGoal = useCallback((trackId: string, weeklyGoalHours: number) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        growthTracks: prev.growthTracks.map((t) =>
          t.id === trackId
            ? { ...t, weeklyGoalHours: Math.max(0.5, Math.min(40, weeklyGoalHours)) }
            : t
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveGrowthCategory = useCallback(
    (input: Omit<GrowthTrack, 'id' | 'totalCompletedHours'> & { id?: string }) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const existing = input.id
          ? prev.growthTracks.find((t) => t.id === input.id)
          : undefined;
        if (existing) {
          return {
            ...prev,
            growthTracks: prev.growthTracks.map((t) =>
              t.id === existing.id
                ? {
                    ...existing,
                    ...input,
                    id: existing.id,
                    totalCompletedHours: existing.totalCompletedHours,
                    updatedAt: nowIso,
                  }
                : t
            ),
            updatedAt: nowIso,
          };
        }
        const created: GrowthTrack = {
          ...input,
          id: input.id ?? createId('trk'),
          totalCompletedHours: 0,
          milestones: input.milestones ?? [],
          archived: input.archived ?? false,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          growthTracks: [...prev.growthTracks, created],
          updatedAt: nowIso,
        };
      });
      pushToast(input.id ? 'Category updated' : 'Category created', 'olive');
    },
    [pushToast]
  );

  const toggleGrowthCategoryArchived = useCallback(
    (trackId: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const target = prev.growthTracks.find((t) => t.id === trackId);
        if (!target) return prev;
        const nextArchived = !target.archived;
        return {
          ...prev,
          growthTracks: prev.growthTracks.map((t) =>
            t.id === trackId ? { ...t, archived: nextArchived, updatedAt: nowIso } : t
          ),
          updatedAt: nowIso,
        };
      });
      pushToast('Category archive status updated', 'olive');
    },
    [pushToast]
  );

  const deleteGrowthCategory = useCallback(
    (
      trackId: string,
      options: { mode: 'move' | 'uncategorized'; targetTrackId?: string }
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const nextSessions = prev.studySessions.map((ses) => {
          if (ses.trackId !== trackId) return ses;
          if (options.mode === 'move' && options.targetTrackId) {
            return { ...ses, trackId: options.targetTrackId };
          }
          return { ...ses, trackId: 'uncategorized' };
        });

        const nextTracks = prev.growthTracks
          .filter((t) => t.id !== trackId)
          .map((track) => {
            const totalMins = nextSessions
              .filter((s) => s.trackId === track.id)
              .reduce((sum, s) => sum + s.durationMinutes, 0);
            return {
              ...track,
              totalCompletedHours: Math.round((totalMins / 60) * 10) / 10,
            };
          });

        return {
          ...prev,
          growthTracks: nextTracks,
          studySessions: nextSessions,
          updatedAt: nowIso,
        };
      });
      pushToast(
        options.mode === 'move'
          ? 'Category deleted — sessions moved safely'
          : 'Category deleted — sessions kept in Uncategorized Archive',
        'olive'
      );
    },
    [pushToast]
  );

  const saveGrowthMilestones = useCallback(
    (trackId: string, milestones: GrowthMilestone[]) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const completedCount = milestones.filter((m) => m.completed).length;
        const nextOpen = milestones.find((m) => !m.completed)?.title;
        return {
          ...prev,
          growthTracks: prev.growthTracks.map((t) =>
            t.id === trackId
              ? {
                  ...t,
                  milestones,
                  targetMilestoneCount: milestones.length,
                  completedMilestoneCount: completedCount,
                  currentMilestone:
                    nextOpen ??
                    (milestones.length > 0
                      ? 'All milestones complete'
                      : 'Add your first milestone'),
                  updatedAt: nowIso,
                }
              : t
          ),
          updatedAt: nowIso,
        };
      });
      pushToast('Milestones updated', 'olive');
    },
    [pushToast]
  );

  const toggleTrackMilestone = useCallback((trackId: string, delta: number) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        growthTracks: prev.growthTracks.map((t) => {
          if (t.id !== trackId) return t;
          const next = Math.max(
            0,
            Math.min(t.targetMilestoneCount, t.completedMilestoneCount + delta)
          );
          return { ...t, completedMilestoneCount: next };
        }),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveProject = useCallback(
    (input: Omit<GrowthProject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const existing = input.id
          ? prev.projects.find((p) => p.id === input.id)
          : undefined;
        if (existing) {
          return {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === existing.id
                ? { ...existing, ...input, id: existing.id, updatedAt: nowIso }
                : p
            ),
            updatedAt: nowIso,
          };
        }
        const created: GrowthProject = {
          ...input,
          id: input.id ?? createId('prj'),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          projects: [created, ...prev.projects],
          updatedAt: nowIso,
        };
      });
      pushToast('Project saved', 'olive');
    },
    [pushToast]
  );

  const toggleProjectMilestone = useCallback((projectId: string, milestoneId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) => {
          if (p.id !== projectId) return p;
          return {
            ...p,
            milestones: p.milestones.map((m) =>
              m.id === milestoneId ? { ...m, completed: !m.completed } : m
            ),
            updatedAt: new Date().toISOString(),
          };
        }),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const updateProjectStatus = useCallback((projectId: string, status: ProjectStatus) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId ? { ...p, status, updatedAt: new Date().toISOString() } : p
        ),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const deleteProject = useCallback((projectId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
        updatedAt: new Date().toISOString(),
      };
    });
    pushToast('Project deleted', 'neutral');
  }, [pushToast]);

  // Custom Workout Plans & History (history preserved even if plan is edited or deleted!)
  const saveWorkoutPlan = useCallback(
    (
      input: Omit<WorkoutPlan, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const plans = prev.workoutPlans ?? [];
        const existing = input.id ? plans.find((p) => p.id === input.id) : undefined;
        let nextPlans: WorkoutPlan[];
        if (existing) {
          nextPlans = plans.map((p) => {
            if (p.id === existing.id) {
              return { ...existing, ...input, id: existing.id, updatedAt: nowIso };
            }
            // Only one plan active at a time when activating this plan
            return input.isActive ? { ...p, isActive: false } : p;
          });
        } else {
          const created: WorkoutPlan = {
            ...input,
            id: input.id ?? createId('wplan'),
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          nextPlans = [
            created,
            ...(input.isActive ? plans.map((p) => ({ ...p, isActive: false })) : plans),
          ];
        }
        return {
          ...prev,
          workoutPlans: nextPlans,
          updatedAt: nowIso,
        };
      });
      pushToast('Workout plan saved', 'olive');
    },
    [pushToast]
  );

  const duplicateWorkoutPlan = useCallback(
    (planId: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const plans = prev.workoutPlans ?? [];
        const source = plans.find((p) => p.id === planId);
        if (!source) return prev;
        const copy: WorkoutPlan = {
          ...source,
          id: createId('wplan'),
          name: `${source.name} (Copy)`,
          isActive: false,
          schedule: source.schedule.map((d) => ({
            ...d,
            id: createId('wday'),
            exercises: d.exercises.map((ex) => ({ ...ex, id: createId('wex') })),
          })),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return {
          ...prev,
          workoutPlans: [copy, ...plans],
          updatedAt: nowIso,
        };
      });
      pushToast('Workout plan duplicated', 'olive');
    },
    [pushToast]
  );

  const toggleWorkoutPlanActive = useCallback(
    (planId: string) => {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        if (!prev) return prev;
        const plans = prev.workoutPlans ?? [];
        const target = plans.find((p) => p.id === planId);
        if (!target) return prev;
        const nextActive = !target.isActive;
        return {
          ...prev,
          workoutPlans: plans.map((p) =>
            p.id === planId
              ? { ...p, isActive: nextActive, updatedAt: nowIso }
              : nextActive
                ? { ...p, isActive: false }
                : p
          ),
          updatedAt: nowIso,
        };
      });
    },
    []
  );

  const deleteWorkoutPlan = useCallback(
    (planId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          workoutPlans: (prev.workoutPlans ?? []).filter((p) => p.id !== planId),
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Workout plan deleted — session history preserved', 'neutral');
    },
    [pushToast]
  );

  const logWorkoutSession = useCallback(
    (sessionInput: Omit<WorkoutSessionLog, 'id'>): WorkoutSessionLog => {
      const session: WorkoutSessionLog = {
        ...sessionInput,
        id: createId('wses'),
      };
      const current = stateRef.current;
      if (current) {
        playAppFeedback('milestone', current.preferences.sound);
      }
      setState((prev) => {
        if (!prev) return prev;
        const baseRec =
          prev.dailyRecords[session.date] ??
          createEmptyDailyRecord(session.date, prev.preferences);
        // Update daily progress ONCE without duplicating workout completion
        const nextRec: DailyRecord = {
          ...baseRec,
          workout: {
            ...baseRec.workout,
            completed: true,
            type: session.dayLabel,
            durationMinutes: Math.max(1, session.durationMinutes),
            completedAt: baseRec.workout.completedAt ?? session.finishedAt,
          },
        };
        return {
          ...prev,
          workoutSessions: [session, ...(prev.workoutSessions ?? [])],
          dailyRecords: {
            ...prev.dailyRecords,
            [session.date]: nextRec,
          },
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast(`Workout saved · ${session.durationMinutes} min`, 'olive');
      return session;
    },
    [pushToast]
  );

  const deleteWorkoutSession = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          workoutSessions: (prev.workoutSessions ?? []).filter(
            (s) => s.id !== sessionId
          ),
          updatedAt: new Date().toISOString(),
        };
      });
      pushToast('Workout log removed', 'neutral');
    },
    [pushToast]
  );

  const todayRecord = useMemo(() => {
    if (!state) return null;
    return (
      state.dailyRecords[todayKey] ??
      createEmptyDailyRecord(todayKey, state.preferences)
    );
  }, [state, todayKey]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      todayKey,
      todayRecord,
      isLoading,
      error,
      saveError,
      storageLabel: repository.label,
      syncStatus,
      pendingSyncCount,
      lastSyncedAt,
      syncError,
      syncNow,
      migrationPrompt,
      resolveMigration,
      needsOnboarding,
      onboardingBusy,
      completeOnboarding,
      resetOnboarding,
      addEssentialStarterRoutines,
      healthSnapshot,
      healthCapabilities,
      notificationCapability,
      audioSupported,
      vibrationSupported,
      toasts,
      dismissToast,
      retryLoad: loadWorkspace,
      updatePreferences,
      updateNotificationSettings,
      updateSoundSettings,
      requestBrowserNotifications,
      refreshNotificationCapability,
      sendTestReminder,
      resetWorkspace,
      exportWorkspaceJson,
      importWorkspaceJson,
      addTask,
      toggleTask,
      toggleTaskTopPriority,
      deleteTask,
      updateTaskTitle,
      updateTaskDueTime,
      toggleRoutineStep,
      toggleRoutineStepEnabled,
      reorderRoutineStep,
      saveRoutine,
      deleteRoutine,
      settingsOpen,
      openSettings,
      closeSettings,
      settingsTab,
      setSettingsTab,
      toggleHabit,
      saveHabit,
      deleteHabit,
      restoreHabit,
      adjustWater,
      setWaterMl,
      setStepsCount,
      setWalkingMinutes,
      updateSleep,
      syncDemoSteps,
      updateWorkout,
      updateMeditation,
      updateReflection,
      saveGrowthCategory,
      toggleGrowthCategoryArchived,
      deleteGrowthCategory,
      saveGrowthMilestones,
      addStudySession,
      deleteStudySession,
      updateTrackGoal,
      toggleTrackMilestone,
      saveProject,
      toggleProjectMilestone,
      updateProjectStatus,
      deleteProject,
      saveWorkoutPlan,
      duplicateWorkoutPlan,
      toggleWorkoutPlanActive,
      deleteWorkoutPlan,
      logWorkoutSession,
      deleteWorkoutSession,
    }),
    [
      state,
      todayKey,
      todayRecord,
      isLoading,
      error,
      saveError,
      repository.label,
      syncStatus,
      pendingSyncCount,
      lastSyncedAt,
      syncError,
      syncNow,
      migrationPrompt,
      resolveMigration,
      needsOnboarding,
      onboardingBusy,
      completeOnboarding,
      resetOnboarding,
      addEssentialStarterRoutines,
      healthSnapshot,
      healthCapabilities,
      notificationCapability,
      audioSupported,
      vibrationSupported,
      toasts,
      dismissToast,
      loadWorkspace,
      updatePreferences,
      updateNotificationSettings,
      updateSoundSettings,
      requestBrowserNotifications,
      refreshNotificationCapability,
      sendTestReminder,
      resetWorkspace,
      exportWorkspaceJson,
      importWorkspaceJson,
      addTask,
      toggleTask,
      toggleTaskTopPriority,
      deleteTask,
      updateTaskTitle,
      updateTaskDueTime,
      toggleRoutineStep,
      toggleRoutineStepEnabled,
      reorderRoutineStep,
      saveRoutine,
      deleteRoutine,
      settingsOpen,
      openSettings,
      closeSettings,
      settingsTab,
      setSettingsTab,
      toggleHabit,
      saveHabit,
      deleteHabit,
      restoreHabit,
      adjustWater,
      setWaterMl,
      setStepsCount,
      setWalkingMinutes,
      updateSleep,
      syncDemoSteps,
      updateWorkout,
      updateMeditation,
      updateReflection,
      saveGrowthCategory,
      toggleGrowthCategoryArchived,
      deleteGrowthCategory,
      saveGrowthMilestones,
      addStudySession,
      deleteStudySession,
      updateTrackGoal,
      toggleTrackMilestone,
      saveProject,
      toggleProjectMilestone,
      updateProjectStatus,
      deleteProject,
      saveWorkoutPlan,
      duplicateWorkoutPlan,
      toggleWorkoutPlanActive,
      deleteWorkoutPlan,
      logWorkoutSession,
      deleteWorkoutSession,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside <AppProvider>.');
  }
  return ctx;
}
