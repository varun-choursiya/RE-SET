import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { cn } from '@/lib/cn';
import { createId } from '@/lib/id';
import type { GrowthMilestone, GrowthTrack } from '@/types/domain';

interface MilestoneManagerModalProps {
  open: boolean;
  category: GrowthTrack | null;
  onClose: () => void;
  onSave: (trackId: string, milestones: GrowthMilestone[]) => void;
}

export function MilestoneManagerModal({
  open,
  category,
  onClose,
  onSave,
}: MilestoneManagerModalProps) {
  const formId = useId();
  const [milestones, setMilestones] = useState<GrowthMilestone[]>([]);

  useEffect(() => {
    if (!open || !category) return;
    setMilestones((category.milestones ?? []).map((m) => ({ ...m })));
  }, [open, category]);

  if (!category) return null;

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      {
        id: createId('gms'),
        title: '',
        completed: false,
      },
    ]);
  };

  const update = (id: string, patch: Partial<GrowthMilestone>) => {
    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const move = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= milestones.length) return;
    const next = [...milestones];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setMilestones(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = milestones
      .map((m) => ({
        ...m,
        title: m.title.trim(),
        notes: m.notes?.trim() || undefined,
        resourceUrl: m.resourceUrl?.trim() || undefined,
      }))
      .filter((m) => m.title.length > 0);
    onSave(category.id, cleaned);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${category.title} — Milestones`}
      subtitle="Define your own milestones, reorder them, add target dates, notes, and resource links."
      maxWidthClass="max-w-xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button size="sm" variant="secondary" onClick={addMilestone}>
            <Plus className="w-3.5 h-3.5" />
            Add milestone
          </Button>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary">
              <Check className="w-4 h-4" />
              Save
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-3">
        {milestones.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-border-default p-6 text-center space-y-2">
            <p className="text-sm text-text-primary">No milestones yet</p>
            <p className="text-xs text-text-muted">
              Break this category into steps that fit your own learning path.
            </p>
          </div>
        ) : (
          milestones.map((ms, idx) => (
            <div
              key={ms.id}
              className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => update(ms.id, { completed: !ms.completed })}
                  aria-label="Toggle milestone complete"
                  className={cn(
                    'h-5 w-5 rounded-[6px] border flex items-center justify-center shrink-0 cursor-pointer transition-colors',
                    ms.completed
                      ? 'bg-accent-olive border-accent-olive text-bg-base'
                      : 'border-border-strong'
                  )}
                >
                  {ms.completed && <Check className="w-3 h-3" strokeWidth={2.8} />}
                </button>
                <input
                  value={ms.title}
                  onChange={(e) => update(ms.id, { title: e.target.value })}
                  placeholder="Milestone title…"
                  className={cn(
                    'flex-1 min-w-0 rounded-[10px] bg-bg-card border border-border-default px-3 py-1.5 text-xs text-text-primary',
                    ms.completed && 'line-through text-text-muted'
                  )}
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => move(idx, 'up')}
                  aria-label="Move milestone up"
                  className="p-1 text-text-muted hover:text-text-primary disabled:opacity-25 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === milestones.length - 1}
                  onClick={() => move(idx, 'down')}
                  aria-label="Move milestone down"
                  className="p-1 text-text-muted hover:text-text-primary disabled:opacity-25 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMilestones((prev) => prev.filter((item) => item.id !== ms.id))
                  }
                  aria-label="Delete milestone"
                  className="p-1 text-text-muted hover:text-[#df968f] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-7">
                <DatePickerField
                  value={ms.targetDate ?? ''}
                  label="Milestone target date"
                  placeholder="Target date"
                  onChange={(val) => update(ms.id, { targetDate: val || undefined })}
                  ariaLabel="Target date"
                  className="w-full rounded-[9px] bg-bg-card border-border-subtle px-2.5 py-1.5 text-[11px]"
                />
                <div className="flex items-center gap-1.5">
                  <input
                    value={ms.resourceUrl ?? ''}
                    onChange={(e) => update(ms.id, { resourceUrl: e.target.value })}
                    placeholder="Resource link (optional)"
                    className="flex-1 min-w-0 rounded-[9px] bg-bg-card border border-border-subtle px-2.5 py-1.5 text-[11px] text-text-secondary"
                  />
                  {ms.resourceUrl && /^https?:\/\//.test(ms.resourceUrl) && (
                    <a
                      href={ms.resourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Open resource link"
                      className="p-1 text-accent-beige hover:text-text-primary"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <div className="pl-7">
                <input
                  value={ms.notes ?? ''}
                  onChange={(e) => update(ms.id, { notes: e.target.value })}
                  placeholder="Notes or key concepts (optional)"
                  className="w-full rounded-[9px] bg-bg-card border border-border-subtle px-2.5 py-1.5 text-[11px] text-text-secondary"
                />
              </div>
            </div>
          ))
        )}
      </form>
    </Modal>
  );
}
