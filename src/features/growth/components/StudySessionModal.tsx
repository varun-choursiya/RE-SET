import { useEffect, useId, useMemo, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { OptionPickerField } from '@/components/ui/OptionPickerField';
import { DatePickerField } from '@/components/ui/DatePickerField';
import type { GrowthTrack, StudySession } from '@/types/domain';

interface StudySessionModalProps {
  open: boolean;
  tracks: GrowthTrack[];
  initialTrackId: string;
  todayKey: string;
  onClose: () => void;
  onAdd: (session: Omit<StudySession, 'id' | 'createdAt'>) => void;
}

export function StudySessionModal({
  open,
  tracks,
  initialTrackId,
  todayKey,
  onClose,
  onAdd,
}: StudySessionModalProps) {
  const formId = useId();
  const [trackId, setTrackId] = useState(initialTrackId);
  const [milestoneId, setMilestoneId] = useState('');
  const [date, setDate] = useState(todayKey);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [accomplished, setAccomplished] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setTrackId(initialTrackId || tracks[0]?.id || 'uncategorized');
    setMilestoneId('');
    setDate(todayKey);
    setDurationMinutes(45);
    setTopic('');
    setNotes('');
    setAccomplished('');
    setNextSteps('');
  }, [open, initialTrackId, tracks, todayKey]);

  const activeTrack = useMemo(
    () => tracks.find((t) => t.id === trackId),
    [tracks, trackId]
  );
  const milestones = activeTrack?.milestones ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Add a topic describing what you worked on.');
      return;
    }
    onAdd({
      trackId: trackId || 'uncategorized',
      milestoneId: milestoneId || undefined,
      date,
      durationMinutes: Math.max(5, Math.min(720, Number(durationMinutes) || 30)),
      topic: topic.trim(),
      notes: notes.trim() || undefined,
      accomplished: accomplished.trim() || undefined,
      nextSteps: nextSteps.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Learning Session"
      subtitle="Feeds directly into your category progress and Insights charts."
      footer={
        <div className="space-y-2">
          {error && <p className="text-xs text-[#df968f]">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary">
              Save session
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <div className="block">
          <span className="text-xs text-text-secondary block mb-1">Category</span>
          <OptionPickerField
            value={trackId}
            title="Learning category"
            eyebrow="Growth"
            options={[
              ...tracks.map((t) => ({ value: t.id, label: t.title })),
              { value: 'uncategorized', label: 'Uncategorized' },
            ]}
            onChange={(val) => {
              setTrackId(val);
              setMilestoneId('');
            }}
            className="rounded-[12px] px-3.5 py-2.5 text-sm"
          />
        </div>

        {milestones.length > 0 && (
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">
              Milestone (optional)
            </span>
            <OptionPickerField
              value={milestoneId}
              title="Select milestone"
              eyebrow="Topic"
              options={[
                { value: '', label: 'General / custom topic' },
                ...milestones.map((m) => ({ value: m.id, label: m.title })),
              ]}
              onChange={(val) => {
                setMilestoneId(val);
                const ms = milestones.find((m) => m.id === val);
                if (ms && !topic.trim()) setTopic(ms.title);
              }}
              className="rounded-[12px] px-3.5 py-2.5 text-sm"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-text-secondary">Time spent (min)</span>
            <input
              type="number"
              inputMode="numeric"
              min={5}
              max={720}
              step={5}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary font-mono"
            />
          </label>
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Date</span>
            <DatePickerField
              value={date}
              max={todayKey}
              allowClear={false}
              label="Session date"
              onChange={setDate}
              className="w-full rounded-[12px] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <label className="block">
          <span className="text-xs text-text-secondary">Topic / focus</span>
          <input
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              if (error) setError(null);
            }}
            placeholder="What did you study or practice?"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">
            What I accomplished (optional)
          </span>
          <input
            value={accomplished}
            onChange={(e) => setAccomplished(e.target.value)}
            placeholder="Completed exercise, drafted notes, finished chapter…"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">Next steps (optional)</span>
          <input
            value={nextSteps}
            onChange={(e) => setNextSteps(e.target.value)}
            placeholder="What to pick up in the next session…"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">
            Learning notes (optional)
          </span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key takeaways or questions…"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted resize-none"
          />
        </label>
      </form>
    </Modal>
  );
}
