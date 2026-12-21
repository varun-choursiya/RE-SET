import { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatShortDate } from '@/lib/date';
import {
  inferLegacyColor,
  inferLegacyIcon,
  renderGrowthIcon,
} from '@/features/growth/growthMeta';
import type { GrowthTrack } from '@/types/domain';

interface GrowthTrackCardProps {
  track: GrowthTrack;
  weekHours: number;
  onLogSession: (trackId: string) => void;
  onManageMilestones: (track: GrowthTrack) => void;
  onEdit: (track: GrowthTrack) => void;
  onToggleArchive: (trackId: string) => void;
  onDelete: (track: GrowthTrack) => void;
}

export function GrowthTrackCard({
  track,
  weekHours,
  onLogSession,
  onManageMilestones,
  onEdit,
  onToggleArchive,
  onDelete,
}: GrowthTrackCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const accent = inferLegacyColor(track);
  const iconId = inferLegacyIcon(track);

  const weekPct =
    track.weeklyGoalHours > 0
      ? Math.min(100, Math.round((weekHours / track.weeklyGoalHours) * 100))
      : 0;

  const hasCustomMilestones = Array.isArray(track.milestones) && track.milestones.length > 0;
  const completedMs = hasCustomMilestones
    ? track.milestones!.filter((m) => m.completed).length
    : track.completedMilestoneCount;
  const totalMs = hasCustomMilestones
    ? track.milestones!.length
    : track.targetMilestoneCount;
  const milestonePct = totalMs > 0 ? Math.round((completedMs / totalMs) * 100) : 0;

  return (
    <Card className="flex flex-col justify-between gap-4 relative">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="h-10 w-10 rounded-[13px] border border-border-subtle bg-bg-input flex items-center justify-center shrink-0"
              style={{ color: accent }}
            >
              {renderGrowthIcon(iconId)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h3 className="text-[15px] font-medium text-text-primary leading-snug">
                  {track.title}
                </h3>
                {track.priority && track.priority !== 'medium' && (
                  <Badge
                    tone={track.priority === 'high' ? 'clay' : 'neutral'}
                    className="capitalize text-[10px] py-0"
                  >
                    {track.priority}
                  </Badge>
                )}
              </div>
              {track.subtitle && (
                <p className="text-[11.5px] text-text-muted leading-snug mt-0.5">
                  {track.subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label={`Manage ${track.title}`}
              className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.06] cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-9 z-20 w-40 rounded-[13px] border border-border-default bg-[#1f1f1c] shadow-xl py-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(track);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2 text-text-primary hover:bg-white/[0.05] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5 text-text-muted" />
                    Edit details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleArchive(track.id);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2 text-text-primary hover:bg-white/[0.05] cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5 text-text-muted" />
                    {track.archived ? 'Restore' : 'Archive'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(track);
                    }}
                    className="w-full px-3 py-2 flex items-center gap-2 text-[#df968f] hover:bg-danger/10 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Weekly hours bar */}
        <div className="rounded-[13px] border border-border-subtle bg-bg-input/55 p-3 mb-3">
          <div className="flex items-baseline justify-between mb-1.5">
            <span className="text-[11px] text-text-muted">
              This week · {track.totalCompletedHours}h total
            </span>
            <span className="font-mono text-xs text-text-primary tabular-nums">
              {weekHours}h / {track.weeklyGoalHours}h ({weekPct}%)
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${weekPct}%`, backgroundColor: accent }}
            />
          </div>
        </div>

        {/* Milestones Summary */}
        <div className="flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0">
            <p className="text-[10.5px] uppercase tracking-[0.12em] text-text-muted">
              Milestones · {completedMs}/{totalMs} ({milestonePct}%)
            </p>
            <p className="text-xs text-text-secondary truncate mt-0.5">
              {track.currentMilestone}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onManageMilestones(track)}
            className="inline-flex items-center gap-1 text-[11px] text-accent-beige hover:text-text-primary whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Manage
          </button>
        </div>

        {track.targetDate && (
          <p className="text-[10.5px] font-mono text-text-muted mt-2">
            Target: {formatShortDate(track.targetDate)}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => onLogSession(track.id)}
        className="w-full h-9 rounded-full border border-border-default bg-bg-elevated hover:border-accent-beige/40 text-xs font-medium text-text-primary inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5 text-accent-beige" />
        Log session
      </button>
    </Card>
  );
}
