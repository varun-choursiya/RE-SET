import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Dumbbell,
  SlidersHorizontal,
  SunMedium,
  X,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { cn } from '@/lib/cn';
import { calculateDailyProgress } from '@/lib/calculations';
import { WorkspaceModal } from '@/components/layout/WorkspaceModal';

const NAV_ITEMS = [
  { to: '/', label: 'Today', shortLabel: 'Today', icon: SunMedium, end: true },
  { to: '/routine', label: 'My Routine', shortLabel: 'Routine', icon: CalendarClock },
  { to: '/habits', label: 'Habits', shortLabel: 'Habits', icon: CheckCircle2 },
  { to: '/growth', label: 'Growth', shortLabel: 'Growth', icon: BookOpenCheck },
  { to: '/insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3 },
];

const DESKTOP_NAV_ITEMS = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  { to: '/fitness', label: 'Fitness', shortLabel: 'Fitness', icon: Dumbbell },
  NAV_ITEMS[3],
  NAV_ITEMS[4],
];

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative h-8 w-8 rounded-full border border-accent-beige/25 bg-bg-card flex items-center justify-center shrink-0">
        <span className="absolute inset-[2.5px] rounded-full border-t border-r border-accent-olive/80 rotate-12" />
        <span className="font-editorial text-[16px] text-accent-beige leading-none">
          R
        </span>
      </div>
      <span className="text-[13.5px] font-medium tracking-[0.22em] text-text-primary leading-none">
        RE:SET
      </span>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const {
    state,
    todayKey,
    saveError,
    toasts,
    dismissToast,
    settingsOpen,
    openSettings,
    closeSettings,
  } = useApp();

  const progress = state ? calculateDailyProgress(state, todayKey) : null;
  const isDemo = state?.dataOrigin === 'sample';

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Consistent Top Navigation Header (Mobile, Tablet & Desktop) */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-bg-base/95 pt-safe">
        <div className="flex items-center justify-between px-4 sm:px-6 lg:px-8 h-14">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandMark />
            {isDemo && (
              <button
                type="button"
                onClick={() => openSettings('general')}
                title="Sample preview data is active — click to manage workspace"
                className="text-[9.5px] uppercase tracking-[0.1em] px-2 py-0.5 rounded-full bg-bg-elevated border border-border-default text-accent-beige hover:border-border-strong transition-colors cursor-pointer"
              >
                Demo
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => openSettings('general')}
            aria-label="Open settings, notifications, and sound preferences"
            title="Settings"
            className="h-9 w-9 rounded-full border border-border-subtle bg-bg-card flex items-center justify-center text-text-secondary hover:text-text-primary hover:border-border-default transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row">
        {/* Desktop Left Navigation Rail */}
        <aside className="hidden lg:flex lg:flex-col lg:w-[236px] lg:shrink-0 border-r border-border-subtle bg-bg-surface/60 sticky top-14 h-[calc(100dvh-3.5rem)] px-4 py-6">
          <nav className="flex-1 space-y-1" aria-label="Primary navigation">
            {DESKTOP_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-[13.5px] transition-colors border',
                    isActive
                      ? 'bg-bg-elevated text-text-primary border-border-default'
                      : 'text-text-secondary border-transparent hover:text-text-primary hover:bg-white/[0.03]'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'w-[17px] h-[17px] shrink-0 transition-colors',
                        isActive ? 'text-accent-beige' : 'text-text-muted'
                      )}
                      strokeWidth={1.75}
                    />
                    <span className="font-normal">{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Quiet Daily Rhythm Summary */}
          {progress && (
            <div className="mt-6 rounded-[14px] border border-border-subtle bg-bg-card p-3.5">
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="uppercase tracking-[0.12em] text-text-muted">
                  Daily Rhythm
                </span>
                <span className="font-mono text-accent-beige tabular-nums">
                  {progress.percentage}%
                </span>
              </div>
              <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent-olive transition-all duration-500"
                  style={{ width: `${progress.percentage}%` }}
                />
              </div>
              <p className="text-[11px] text-text-muted mt-2 tabular-nums">
                {progress.completedCount} of {progress.totalCount} completed
              </p>
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 pb-24 lg:pb-12 touch-pan-y">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 sm:pt-8">
            {saveError && (
              <div className="mb-5 rounded-[14px] border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-[#e7a59f]">
                {saveError}
              </div>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border-subtle bg-bg-base/98 pb-safe"
      >
        <div className="grid grid-cols-5 px-2 pt-2">
          {NAV_ITEMS.map(({ to, shortLabel, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center justify-center gap-1 py-1.5 rounded-[12px] transition-colors',
                  isActive ? 'text-accent-beige' : 'text-text-muted'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
                      isActive ? 'bg-bg-elevated border border-border-subtle' : 'bg-transparent'
                    )}
                  >
                    <Icon className="w-[18px] h-[18px]" strokeWidth={isActive ? 2 : 1.7} />
                  </span>
                  <span className="text-[10.5px] font-medium tracking-[0.01em]">
                    {shortLabel}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex flex-col gap-2 max-w-xs pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={cn(
                'pointer-events-auto flex items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-xs shadow-lg backdrop-blur-md animate-slide-up',
                toast.tone === 'olive' &&
                  'bg-[#1b1f18]/95 border-accent-olive/40 text-[#dce5d1]',
                toast.tone === 'danger' &&
                  'bg-[#241716]/95 border-danger/40 text-[#ebb2ac]',
                toast.tone === 'neutral' &&
                  'bg-bg-elevated/95 border-border-default text-text-primary'
              )}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-text-muted hover:text-text-primary cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <WorkspaceModal open={settingsOpen} onClose={closeSettings} />
    </div>
  );
}
