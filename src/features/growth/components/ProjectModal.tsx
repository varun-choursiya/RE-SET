import { useEffect, useId, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { OptionPickerField } from '@/components/ui/OptionPickerField';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { createId } from '@/lib/id';
import type { GrowthProject, GrowthTrack, ProjectStatus } from '@/types/domain';

interface ProjectModalProps {
  open: boolean;
  initialProject: GrowthProject | null;
  categories: GrowthTrack[];
  onClose: () => void;
  onSave: (
    project: Omit<GrowthProject, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => void;
}

export function ProjectModal({
  open,
  initialProject,
  categories,
  onClose,
  onSave,
}: ProjectModalProps) {
  const formId = useId();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('uncategorized');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [dueDate, setDueDate] = useState('');
  const [milestones, setMilestones] = useState<GrowthProject['milestones']>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialProject) {
      setTitle(initialProject.title);
      setDescription(initialProject.description);
      setCategory(initialProject.category || 'uncategorized');
      setStatus(initialProject.status);
      setDueDate(initialProject.dueDate ?? '');
      setMilestones(initialProject.milestones.map((m) => ({ ...m })));
    } else {
      setTitle('');
      setDescription('');
      setCategory(categories[0]?.category ?? 'uncategorized');
      setStatus('active');
      setDueDate('');
      setMilestones([{ id: createId('ms'), title: '', completed: false }]);
    }
  }, [open, initialProject, categories]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Give this project a title.');
      return;
    }
    const cleanMilestones = milestones
      .map((m) => ({ ...m, title: m.title.trim() }))
      .filter((m) => m.title.length > 0);
    onSave({
      id: initialProject?.id,
      title: title.trim(),
      description: description.trim(),
      category: category || 'uncategorized',
      status,
      dueDate: dueDate || undefined,
      milestones: cleanMilestones,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialProject ? 'Edit Project' : 'New Project or Goal'}
      subtitle="Break meaningful personal goals into concrete milestones."
      footer={
        <div className="space-y-2">
          {error && <p className="text-xs text-[#df968f]">{error}</p>}
          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form={formId} variant="primary">
              {initialProject ? 'Save project' : 'Create project'}
            </Button>
          </div>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="text-xs text-text-secondary">Title</span>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Launch Personal Project, Pass Certification…"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2.5 text-sm text-text-primary placeholder:text-text-muted"
          />
        </label>

        <label className="block">
          <span className="text-xs text-text-secondary">Description</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What does completion look like?"
            className="mt-1 w-full rounded-[12px] bg-bg-input border border-border-default px-3.5 py-2 text-sm text-text-primary placeholder:text-text-muted resize-none"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Category</span>
            <OptionPickerField
              value={category}
              title="Project category"
              eyebrow="Growth"
              options={[
                ...categories.map((opt) => ({
                  value: opt.category,
                  label: opt.title,
                })),
                { value: 'uncategorized', label: 'Uncategorized' },
              ]}
              onChange={setCategory}
              className="rounded-[12px] px-3 py-2.5 text-xs"
            />
          </div>
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Status</span>
            <OptionPickerField
              value={status}
              title="Project status"
              eyebrow="Progress"
              options={[
                { value: 'planned', label: 'Planned' },
                { value: 'active', label: 'Active' },
                { value: 'paused', label: 'Paused' },
                { value: 'completed', label: 'Completed' },
              ]}
              onChange={(val) => setStatus(val as ProjectStatus)}
              className="rounded-[12px] px-3 py-2.5 text-xs"
            />
          </div>
          <div className="block">
            <span className="text-xs text-text-secondary block mb-1">Target date</span>
            <DatePickerField
              value={dueDate}
              label="Target date"
              placeholder="Optional"
              onChange={setDueDate}
              className="w-full rounded-[12px] px-3 py-2.5 text-xs"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-secondary">Milestones</span>
            <button
              type="button"
              onClick={() =>
                setMilestones((prev) => [
                  ...prev,
                  { id: createId('ms'), title: '', completed: false },
                ])
              }
              className="inline-flex items-center gap-1 text-xs text-accent-beige hover:text-text-primary cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add milestone
            </button>
          </div>
          <div className="space-y-2">
            {milestones.map((ms) => (
              <div key={ms.id} className="flex items-center gap-2">
                <input
                  value={ms.title}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((m) =>
                        m.id === ms.id ? { ...m, title: e.target.value } : m
                      )
                    )
                  }
                  placeholder="Concrete step…"
                  className="flex-1 min-w-0 rounded-[11px] bg-bg-input border border-border-default px-3 py-2 text-xs text-text-primary"
                />
                <button
                  type="button"
                  onClick={() =>
                    setMilestones((prev) => prev.filter((m) => m.id !== ms.id))
                  }
                  aria-label="Remove milestone"
                  className="p-1.5 text-text-muted hover:text-[#df968f] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
