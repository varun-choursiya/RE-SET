import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  calculateDailyProgress,
  getScheduledRoutinesForDate,
  getTasksForDate,
} from '@/lib/calculations';
import { formatLongDate, getGreeting } from '@/lib/date';
import { getScheduledWorkoutForDate } from '@/lib/workoutAnalytics';
import { DailyProgressCard } from '@/features/today/components/DailyProgressCard';
import { TopPrioritiesCard } from '@/features/today/components/TopPrioritiesCard';
import { TasksCard } from '@/features/today/components/TasksCard';
import { RoutineSummaryCard } from '@/features/today/components/RoutineSummaryCard';
import { TodayHabitsCard } from '@/features/today/components/TodayHabitsCard';
import { WaterTrackerCard } from '@/features/today/components/WaterTrackerCard';
import { StepsCard } from '@/features/today/components/StepsCard';
import { HealthConnectCard } from '@/features/today/components/HealthConnectCard';
import { SleepScheduleCard } from '@/features/today/components/SleepScheduleCard';
import { WellnessTrackersCard } from '@/features/today/components/WellnessTrackersCard';
import { DailyReflectionCard } from '@/features/today/components/DailyReflectionCard';

export function TodayPage() {
  const {
    state,
    todayKey,
    todayRecord,
    healthSnapshot,
    addTask,
    toggleTask,
    toggleTaskTopPriority,
    updateTaskDueTime,
    deleteTask,
    toggleRoutineStep,
    toggleHabit,
    adjustWater,
    setStepsCount,
    setWalkingMinutes,
    updateSleep,
    syncDemoSteps,
    updateWorkout,
    updateMeditation,
    updateReflection,
    openSettings,
  } = useApp();

  const progress = useMemo(
    () => (state ? calculateDailyProgress(state, todayKey) : null),
    [state, todayKey]
  );

  const todayTasks = useMemo(
    () => (state ? getTasksForDate(state.tasks, todayKey) : []),
    [state, todayKey]
  );

  const topPriorities = useMemo(
    () =>
      todayTasks
        .filter((t) => t.isTopPriority)
        .sort((a, b) => (a.priorityOrder ?? 9) - (b.priorityOrder ?? 9)),
    [todayTasks]
  );

  const scheduledRoutines = useMemo(
    () => (state ? getScheduledRoutinesForDate(state.routines, todayKey) : []),
    [state, todayKey]
  );

  const morningRoutine = scheduledRoutines.find((r) => r.period === 'morning');
  const learningRoutine = scheduledRoutines.find(
    (r) => r.period === 'learning-productivity'
  );
  const eveningRoutine = scheduledRoutines.find((r) => r.period === 'evening');

  const activeHabits = useMemo(
    () => (state ? state.habits.filter((h) => !h.archived) : []),
    [state]
  );

  const scheduledWorkout = useMemo(
    () => (state ? getScheduledWorkoutForDate(state.workoutPlans, todayKey) : null),
    [state, todayKey]
  );

  if (!state || !todayRecord || !progress) return null;

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <PageHeader
        eyebrow={formatLongDate(todayKey)}
        title={`${getGreeting()}, ${state.preferences.displayName}`}
        subtitle="Move slowly, finish what matters, and close the day with clarity."
        action={
          state.dataOrigin === 'sample' ? (
            <button
              type="button"
              onClick={() => openSettings('general')}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent-beige/25 bg-accent-beige/10 px-3 py-1.5 text-[11px] font-medium text-accent-beige hover:border-accent-beige/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" />
              Sample Preview Data
            </button>
          ) : undefined
        }
      />

      {/* Hero Daily Progress Ring */}
      <DailyProgressCard
        summary={progress}
        userName={state.preferences.displayName}
      />

      {/* Top 3 Priorities + Quick Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5">
          <TopPrioritiesCard
            priorities={topPriorities}
            onToggleTask={toggleTask}
            onUnpin={toggleTaskTopPriority}
            onAddPriority={(title, estimatedMinutes) =>
              addTask(title, { isTopPriority: true, estimatedMinutes })
            }
          />
        </div>
        <div className="lg:col-span-7">
          <TasksCard
            tasks={todayTasks}
            onAddTask={addTask}
            onToggleTask={toggleTask}
            onTogglePriority={toggleTaskTopPriority}
            onUpdateDueTime={updateTaskDueTime}
            onDeleteTask={deleteTask}
          />
        </div>
      </div>

      {/* Daily Routine (Morning, Learning & Productivity, Evening) */}
      <RoutineSummaryCard
        morningRoutine={morningRoutine}
        learningRoutine={learningRoutine}
        eveningRoutine={eveningRoutine}
        completedStepIds={todayRecord.completedRoutineStepIds}
        onToggleStep={toggleRoutineStep}
      />

      {/* Habits + Water + Steps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6">
          <TodayHabitsCard
            habits={activeHabits}
            completedHabitIds={todayRecord.completedHabitIds}
            dailyRecords={state.dailyRecords}
            todayKey={todayKey}
            onToggleHabit={toggleHabit}
          />
        </div>
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-5">
          <WaterTrackerCard
            waterMl={todayRecord.waterMl}
            goalMl={todayRecord.waterGoalMl}
            cupMl={state.preferences.waterCupMl}
            onAdjust={adjustWater}
          />
          <StepsCard
            stepsCount={todayRecord.stepsCount}
            stepsGoal={todayRecord.stepsGoal}
            walkingMinutes={todayRecord.walkingMinutes ?? 0}
            walkingGoalMinutes={todayRecord.walkingGoalMinutes ?? state.preferences.walkingGoalMinutes ?? 40}
            snapshot={healthSnapshot}
            onSetSteps={setStepsCount}
            onSetWalkingMinutes={setWalkingMinutes}
            onSyncDemo={syncDemoSteps}
          />
        </div>
      </div>

      {/* Native Health Connect & Samsung Health status/sync */}
      <HealthConnectCard dateKey={todayKey} onStepsSynced={setStepsCount} />

      {/* Workout & Meditation */}
      <WellnessTrackersCard
        workout={todayRecord.workout}
        meditation={todayRecord.meditation}
        scheduledWorkoutLabel={
          scheduledWorkout && !scheduledWorkout.day.isRestDay
            ? scheduledWorkout.day.label
            : undefined
        }
        onUpdateWorkout={updateWorkout}
        onUpdateMeditation={updateMeditation}
      />

      {/* Sleep & Recovery Tracker (not counted as a daily task) */}
      <SleepScheduleCard
        sleep={
          todayRecord.sleep ?? {
            intendedBedtime: state.preferences.intendedBedtime ?? '22:30',
            intendedWakeTime: state.preferences.intendedWakeTime ?? '06:30',
          }
        }
        onUpdateSleep={updateSleep}
      />

      {/* Daily Reflection */}
      <DailyReflectionCard
        reflection={todayRecord.reflection}
        onUpdate={updateReflection}
      />
    </div>
  );
}
