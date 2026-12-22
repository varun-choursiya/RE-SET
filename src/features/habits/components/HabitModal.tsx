import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Toggle';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { cn } from '@/lib/cn';
import type { HabitCategory, HabitDefinition } from '@/types/domain';

const CATEGORIES: HabitCategory[] = ['focus', 'learning', 'body', 'mind', 'recovery'];

interface HabitModalProps {
  open: boolean;
  initialHabit: HabitDefinition | null;
  onClose: () => void;
  onSave: (payload: Omit<HabitDefinition, 'id' | 'createdAt' | 'archived'> & { id?: string }) => void;
}

export function HabitModal({
  open,
  initialHabit,
  onClose,
  onSave,
}: HabitModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('focus');
  const [targetDaysPerWeek, setTargetDaysPerWeek] = useState(6);
  const [preferredTime, setPreferredTime] = useState('08:00');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [reminderTime, setReminderTime] = useState('07:55');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialHabit) {
      setTitle(initialHabit.title);
      setDescription(initialHabit.description ?? '');
      setCategory(initialHabit.category);
      setTargetDaysPerWeek(initialHabit.targetDaysPerWeek);
      setPreferredTime(initialHabit.preferredTime ?? '08:00');
      setReminderEnabled(initialHabit.reminderEnabled !== false);
      setReminderTime(
        initialHabit.reminderTime ?? initialHabit.preferredTime ?? '07:55'
      );
    } else {
      setTitle('');
      setDescription('');
      setCategory('focus');
      setTargetDaysPerWeek(6);
      setPreferredTime('08:00');
      setReminderEnabled(true);
      setReminderTime('07:55');
    }
  }, [open, initialHabit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a name for this habit.');
      return;
    }
    onSave({
      id: initialHabit?.id,
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      targetDaysPerWeek,
      preferredTime,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialHabit ? 'Edit Habit' : 'New Habit'}
      subtitle="Small repeatable promises build lasting identity."
      footer={
        <div className="space-y-2">
          {error && <p className="text-xs text-[#df968f]">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="reset-habit-form" variant="primary">
              {initialHabit ? 'Save changes' : 'Add habit'}
            </Button>
          </div>
        </div>
      }
    >
      <form id="reset-habit-form" onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-xs text-text-secondary">Habit name</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Read 20 pages"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">Cue or description (optional)</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Right after evening tea"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent-beige/55"
          />
        </label>

        <div>
          <span className="text-xs text-text-secondary block mb-1.5">Category</span>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs border capitalize transition-all cursor-pointer',
                  category === cat
                    ? 'bg-accent-beige/15 border-accent-beige/40 text-accent-beige'
                    : 'bg-bg-input border-border-subtle text-text-secondary hover:border-border-default'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-text-secondary">Target days / week</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={7}
              value={targetDaysPerWeek}
              onChange={(e) =>
                setTargetDaysPerWeek(Math.max(1, Math.min(7, Number(e.target.value) || 1)))
              }
              className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary font-mono"
            />
          </label>
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Preferred time</span>
            <TimePickerField
              value={preferredTime}
              onChange={setPreferredTime}
              placeholder="Flexible"
              label="Preferred habit time"
              className="w-full rounded-[12px] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Habit reminder */}
        <div className="rounded-[14px] border border-border-subtle bg-bg-input/60 p-3.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-text-primary">Habit reminder</p>
            <p className="text-[11px] text-text-muted">
              Notify if this habit is still unchecked at the set time.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {reminderEnabled && (
              <TimePickerField
                value={reminderTime}
                onChange={setReminderTime}
                label="Habit reminder time"
                allowClear={false}
                className="rounded-[10px] bg-bg-card px-2.5 py-1.5"
              />
            )}
            <Toggle
              checked={reminderEnabled}
              onChange={setReminderEnabled}
              label="Toggle habit reminder"
            />
          </div>
        </div>

      </form>
    </Modal>
  );
}
