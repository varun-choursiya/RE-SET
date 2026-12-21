import { useState } from 'react';
import { ChevronDown, ChevronUp, Dumbbell, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatShortDate } from '@/lib/date';
import type { WorkoutSessionLog } from '@/types/domain';

interface WorkoutHistoryPanelProps {
  sessions: WorkoutSessionLog[];
  onDelete: (sessionId: string) => void;
}

export function WorkoutHistoryPanel({
  sessions,
  onDelete,
}: WorkoutHistoryPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={<Dumbbell className="w-5 h-5" />}
        title="No workouts recorded yet"
        description="Complete a planned or manual workout session to build your real history. No mock workouts are inserted."
        className="py-12"
      />
    );
  }

  const sorted = [...sessions].sort((a, b) =>
    b.finishedAt.localeCompare(a.finishedAt)
  );

  return (
    <div className="space-y-3">
      {sorted.map((session) => {
        const expanded = expandedId === session.id;
        return (
          <Card key={session.id} padding="sm" className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <button
                type="button"
                onClick={() => setExpandedId(expanded ? null : session.id)}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-accent-beige">
                    {formatShortDate(session.date)}
                  </span>
                  {session.planName && (
                    <Badge tone="neutral">{session.planName}</Badge>
                  )}
                </div>
                <h3 className="text-[15px] font-medium text-text-primary">
                  {session.dayLabel}
                </h3>
                <p className="text-[11.5px] text-text-secondary mt-1 font-mono tabular-nums">
                  {session.durationMinutes} min · {session.exercisesCompleted} exercises ·{' '}
                  {session.totalSetsCompleted} sets
                  {session.totalVolumeKg > 0 && ` · ${session.totalVolumeKg} kg volume`}
                </p>
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : session.id)}
                  aria-label="Toggle session details"
                  className="p-1.5 text-text-muted hover:text-text-primary cursor-pointer"
                >
                  {expanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(session.id)}
                  aria-label="Delete workout session"
                  className="p-1.5 text-text-muted hover:text-[#df968f] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {expanded && (
              <div className="pt-3 border-t border-border-subtle space-y-2.5">
                {session.exercises.map((ex) => (
                  <div
                    key={ex.exerciseId}
                    className="rounded-[12px] bg-bg-input/60 border border-border-subtle p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary">{ex.name}</span>
                      {ex.skipped && <Badge tone="neutral">Skipped</Badge>}
                    </div>
                    {!ex.skipped && (
                      <div className="flex flex-wrap gap-1.5">
                        {ex.sets
                          .filter((s) => s.completed)
                          .map((s) => (
                            <span
                              key={s.setIndex}
                              className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-bg-card border border-border-subtle text-text-secondary tabular-nums"
                            >
                              {ex.type === 'reps'
                                ? `${s.reps ?? 0} reps${s.weightKg ? ` × ${s.weightKg}kg` : ''}`
                                : ex.type === 'time'
                                  ? `${s.durationSeconds ?? 0}s`
                                  : `${s.distanceKm ?? 0} km`}
                            </span>
                          ))}
                      </div>
                    )}
                  </div>
                ))}
                {session.notes && (
                  <p className="text-xs text-text-muted italic">
                    Notes: {session.notes}
                  </p>
                )}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
