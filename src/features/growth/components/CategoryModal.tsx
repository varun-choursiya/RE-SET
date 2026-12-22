import { useEffect, useId, useState } from 'react';
import { Check } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { cn } from '@/lib/cn';
import {
  GROWTH_COLOR_OPTIONS,
  GROWTH_ICON_OPTIONS,
  inferLegacyColor,
  inferLegacyIcon,
  renderGrowthIcon,
} from '@/features/growth/growthMeta';
import type { GrowthIconId, GrowthPriority, GrowthTrack } from '@/types/domain';

interface CategoryModalProps {
  open: boolean;
  initialCategory: GrowthTrack | null;
  onClose: () => void;
  onSave: (
    payload: Omit<GrowthTrack, 'id' | 'totalCompletedHours'> & { id?: string }
  ) => void;
}

export function CategoryModal({
  open,
  initialCategory,
  onClose,
  onSave,
}: CategoryModalProps) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [icon, setIcon] = useState<GrowthIconId>('book');
  const [color, setColor] = useState<string>('#D6CBB9');
  const [weeklyGoalHours, setWeeklyGoalHours] = useState(3);
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [priority, setPriority] = useState<GrowthPriority>('medium');
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialCategory) {
      setTitle(initialCategory.title);
      setSubtitle(initialCategory.subtitle);
      setIcon(inferLegacyIcon(initialCategory));
      setColor(inferLegacyColor(initialCategory));
      setWeeklyGoalHours(initialCategory.weeklyGoalHours);
      setStartDate(initialCategory.startDate ?? '');
      setTargetDate(initialCategory.targetDate ?? '');
      setPriority(initialCategory.priority ?? 'medium');
      setArchived(Boolean(initialCategory.archived));
    } else {
      setTitle('');
      setSubtitle('');
      setIcon('book');
      setColor('#D6CBB9');
      setWeeklyGoalHours(3);
      setStartDate('');
      setTargetDate('');
      setPriority('medium');
      setArchived(false);
    }
  }, [open, initialCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError('Give your category a name.');
      return;
    }

    const slug = cleanedTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const milestones = initialCategory?.milestones ?? [];
    onSave({
      id: initialCategory?.id,
      category: initialCategory?.category ?? (slug || 'custom'),
      title: cleanedTitle,
      subtitle: subtitle.trim(),
      icon,
      color,
      weeklyGoalHours: Math.max(0.5, Math.min(80, Number(weeklyGoalHours) || 1)),
      startDate: startDate || undefined,
      targetDate: targetDate || undefined,
      priority,
      archived,
      focusTopics: initialCategory?.focusTopics ?? [],
      currentMilestone:
        initialCategory?.currentMilestone ??
        (milestones[0]?.title || 'Add your first milestone'),
      targetMilestoneCount:
        milestones.length > 0
          ? milestones.length
          : initialCategory?.targetMilestoneCount ?? 0,
      completedMilestoneCount:
        milestones.length > 0
          ? milestones.filter((m) => m.completed).length
          : initialCategory?.completedMilestoneCount ?? 0,
      milestones,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialCategory ? 'Edit Category' : 'Create New Category'}
      subtitle="Shape a personal growth area around your own goals, craft, or interests."
      footer={
        <div className="space-y-2">
          {error && <p className="text-xs text-[#df968f]">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary">
              <Check className="w-4 h-4" />
              {initialCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-xs text-text-secondary">Category name</span>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Web Development, Business, Language Learning…"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">Description (optional)</span>
          <textarea
            rows={2}
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            placeholder="What does progress look like here?"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted resize-none"
          />
        </label>

        {/* Icon Picker */}
        <div>
          <span className="text-xs text-text-secondary block mb-1.5">Icon</span>
          <div className="grid grid-cols-6 gap-1.5">
            {GROWTH_ICON_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.label}
                aria-label={opt.label}
                onClick={() => setIcon(opt.id)}
                className={cn(
                  'h-10 rounded-[11px] border flex items-center justify-center transition-colors cursor-pointer',
                  icon === opt.id
                    ? 'border-accent-beige/55 bg-bg-elevated'
                    : 'border-border-subtle bg-bg-input text-text-muted hover:text-text-primary'
                )}
                style={icon === opt.id ? { color } : undefined}
              >
                {renderGrowthIcon(opt.id, 'w-4 h-4')}
              </button>
            ))}
          </div>
        </div>

        {/* Color Picker */}
        <div>
          <span className="text-xs text-text-secondary block mb-1.5">Color</span>
          <div className="flex flex-wrap gap-2">
            {GROWTH_COLOR_OPTIONS.map((c) => (
              <button
                key={c.id}
                type="button"
                title={c.label}
                aria-label={c.label}
                onClick={() => setColor(c.hex)}
                className={cn(
                  'h-8 w-8 rounded-full border-2 transition-transform cursor-pointer',
                  color === c.hex
                    ? 'border-text-primary scale-110'
                    : 'border-transparent hover:scale-105'
                )}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-text-secondary">
              Weekly target (hours)
            </span>
            <input
              type="number"
              min={0.5}
              max={80}
              step={0.5}
              value={weeklyGoalHours}
              onChange={(e) => setWeeklyGoalHours(Number(e.target.value))}
              className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm font-mono text-text-primary"
            />
          </label>

          <div>
            <span className="text-xs text-text-secondary block mb-1">Priority</span>
            <div className="grid grid-cols-3 gap-1 rounded-[12px] bg-bg-input p-1 border border-border-subtle">
              {(['low', 'medium', 'high'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    'py-1.5 rounded-[8px] text-xs capitalize cursor-pointer transition-colors',
                    priority === p
                      ? 'bg-bg-elevated text-text-primary border border-border-default'
                      : 'text-text-muted'
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Start date (opt.)</span>
            <DatePickerField
              value={startDate}
              label="Start date"
              placeholder="Optional"
              onChange={setStartDate}
              className="w-full rounded-[12px] px-3 py-2.5 text-xs"
            />
          </div>
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Target date (opt.)</span>
            <DatePickerField
              value={targetDate}
              label="Target date"
              placeholder="Optional"
              onChange={setTargetDate}
              className="w-full rounded-[12px] px-3 py-2.5 text-xs"
            />
          </div>
        </div>

        {initialCategory && (
          <div className="rounded-[13px] border border-border-subtle bg-bg-input/60 p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-text-primary">
                Archive category
              </p>
              <p className="text-[11px] text-text-muted">
                Hides from active grid while keeping all sessions & milestones.
              </p>
            </div>
            <Toggle
              checked={archived}
              onChange={setArchived}
              label="Archive category"
            />
          </div>
        )}
      </form>
    </Modal>
  );
}
