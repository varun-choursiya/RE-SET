import { useState } from 'react';
import { Check, Plus, Star } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/cn';
import type { TaskItem } from '@/types/domain';

interface TopPrioritiesCardProps {
  priorities: TaskItem[];
  onToggleTask: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
  onAddPriority: (title: string, estimatedMinutes?: number) => void;
}

export function TopPrioritiesCard({
  priorities,
  onToggleTask,
  onUnpin,
  onAddPriority,
}: TopPrioritiesCardProps) {
  const [draft, setDraft] = useState('');
  const [estMinutes, setEstMinutes] = useState('');
  const canAdd = priorities.length < 3;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !canAdd) return;
    const mins = Number(estMinutes);
    onAddPriority(
      draft,
      !Number.isNaN(mins) && mins > 0 ? Math.min(480, Math.round(mins)) : undefined
    );
    setDraft('');
    setEstMinutes('');
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader
        eyebrow="Essential Focus"
        title="Top three priorities"
        subtitle="If only these three move today, the day is well spent."
        action={
          <span className="font-mono text-xs text-accent-beige tabular-nums">
            {priorities.filter((p) => p.completed).length}/{priorities.length || 3}
          </span>
        }
      />

      {priorities.length === 0 ? (
        <EmptyState
          icon={<Star className="w-4 h-4" />}
          title="No priorities pinned yet"
          description="Add up to three intentional outcomes below, or star any task from your list."
          className="py-6"
        />
      ) : (
        <ul className="space-y-2.5 flex-1">
          {priorities.map((task, idx) => (
            <li
              key={task.id}
              className={cn(
                'group flex items-start gap-3 rounded-[14px] border px-3.5 py-3 transition-all duration-200',
                task.completed
                  ? 'border-accent-olive/20 bg-accent-olive/[0.06]'
                  : 'border-border-subtle bg-bg-input/60 hover:border-border-default'
              )}
            >
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                className={cn(
                  'mt-0.5 h-5 w-5 rounded-full border flex items-center justify-center shrink-0 transition-all cursor-pointer',
                  task.completed
                    ? 'bg-accent-olive border-accent-olive text-bg-base'
                    : 'border-border-strong hover:border-accent-beige'
                )}
              >
                {task.completed && <Check className="w-3 h-3" strokeWidth={2.5} />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-accent-beige/75">
                    0{idx + 1}
                  </span>
                  <span
                    className={cn(
                      'text-[13.5px] leading-snug transition-colors',
                      task.completed
                        ? 'text-text-muted line-through'
                        : 'text-text-primary'
                    )}
                  >
                    {task.title}
                  </span>
                </div>
                {task.estimatedMinutes && (
                  <p className="text-[11px] text-text-muted mt-1 ml-6 font-mono">
                    ~{task.estimatedMinutes} min
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onUnpin(task.id)}
                title="Remove from top three"
                aria-label="Remove from top three"
                className="text-accent-beige/70 hover:text-text-muted transition-colors p-1 cursor-pointer shrink-0"
              >
                <Star className="w-3.5 h-3.5 fill-current" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {canAdd && (
        <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`Add priority ${priorities.length + 1} of 3…`}
            className="flex-1 min-w-0 rounded-full bg-bg-input border border-border-default px-4 py-2 text-xs text-text-primary placeholder:text-text-muted focus:border-accent-beige/50"
          />
          <input
            type="number"
            min={5}
            max={480}
            step={5}
            value={estMinutes}
            onChange={(e) => setEstMinutes(e.target.value)}
            placeholder="min"
            aria-label="Estimated minutes"
            className="w-16 rounded-full bg-bg-input border border-border-default px-2.5 py-2 text-xs font-mono text-center text-text-primary placeholder:text-text-muted focus:border-accent-beige/50 shrink-0"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Add top priority"
            className="h-8.5 w-8.5 rounded-full bg-accent-beige text-bg-base flex items-center justify-center shrink-0 hover:bg-[#e4dacb] disabled:opacity-35 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      )}
    </Card>
  );
}
