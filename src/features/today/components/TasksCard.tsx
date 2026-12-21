import { useState } from 'react';
import { Check, CheckSquare, Clock, Plus, Star, Trash2 } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { TimePickerField } from '@/components/ui/TimePickerField';
import { cn } from '@/lib/cn';
import { formatTimeLabel } from '@/lib/date';
import type { TaskItem } from '@/types/domain';

interface TasksCardProps {
  tasks: TaskItem[];
  onAddTask: (
    title: string,
    options?: { isTopPriority?: boolean; dueTime?: string }
  ) => void;
  onToggleTask: (taskId: string) => void;
  onTogglePriority: (taskId: string) => void;
  onUpdateDueTime: (taskId: string, dueTime?: string) => void;
  onDeleteTask: (taskId: string) => void;
}

export function TasksCard({
  tasks,
  onAddTask,
  onToggleTask,
  onTogglePriority,
  onUpdateDueTime,
  onDeleteTask,
}: TasksCardProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDueTime, setQuickDueTime] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');

  const completedCount = tasks.filter((t) => t.completed).length;
  const remainingCount = tasks.length - completedCount;

  const filtered = tasks.filter((task) => {
    if (filter === 'active') return !task.completed;
    if (filter === 'done') return task.completed;
    return true;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    onAddTask(quickTitle, { dueTime: quickDueTime || undefined });
    setQuickTitle('');
    setQuickDueTime('');
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader
        eyebrow="Intentional Actions"
        title="Today's tasks"
        subtitle={`${completedCount} done · ${remainingCount} remaining`}
        action={
          <div className="flex items-center rounded-full border border-border-subtle bg-bg-input p-0.5 text-[11px]">
            {(['all', 'active', 'done'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'px-2.5 py-1 rounded-full capitalize transition-colors cursor-pointer',
                  filter === tab
                    ? 'bg-bg-elevated text-text-primary'
                    : 'text-text-muted hover:text-text-secondary'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        }
      />

      {/* Quick-Add Input */}
      <form onSubmit={handleSubmit} className="flex flex-wrap sm:flex-nowrap gap-2 mb-4">
        <input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick-add a task for today…"
          className="flex-1 min-w-[160px] rounded-full bg-bg-input border border-border-default px-4 py-2.5 text-[13px] text-text-primary placeholder:text-text-muted focus:border-accent-beige/55 transition-colors"
        />
        <TimePickerField
          value={quickDueTime}
          onChange={setQuickDueTime}
          placeholder="Due"
          label="Task deadline"
          ariaLabel="Optional task deadline time"
          className="rounded-full px-3 py-2 shrink-0"
        />
        <button
          type="submit"
          disabled={!quickTitle.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent-beige text-bg-base px-4 py-2.5 text-xs font-medium hover:bg-[#e3d9ca] disabled:opacity-35 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </button>
      </form>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-4 h-4" />}
          title={
            tasks.length === 0
              ? 'A clear slate'
              : filter === 'active'
                ? 'Everything is complete'
                : 'No completed tasks yet'
          }
          description={
            tasks.length === 0
              ? 'Add a calm, achievable action above to shape today.'
              : 'Switch filters to view all of today’s tasks.'
          }
          className="py-7"
        />
      ) : (
        <ul className="space-y-2 flex-1">
          {filtered.map((task) => (
            <li
              key={task.id}
              className={cn(
                'group flex items-center gap-3 rounded-[14px] border px-3.5 py-2.5 transition-all duration-200',
                task.completed
                  ? 'border-border-subtle bg-white/[0.015]'
                  : 'border-border-subtle bg-bg-input/50 hover:border-border-default'
              )}
            >
              <button
                type="button"
                onClick={() => onToggleTask(task.id)}
                aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                className={cn(
                  'h-5 w-5 rounded-[7px] border flex items-center justify-center shrink-0 transition-all cursor-pointer',
                  task.completed
                    ? 'bg-accent-olive border-accent-olive text-bg-base'
                    : 'border-border-strong hover:border-accent-beige'
                )}
              >
                {task.completed && <Check className="w-3 h-3" strokeWidth={2.6} />}
              </button>

              <div className="flex-1 min-w-0">
                <span
                  className={cn(
                    'block text-[13.5px] leading-snug truncate transition-colors',
                    task.completed
                      ? 'text-text-muted line-through'
                      : 'text-text-primary'
                  )}
                >
                  {task.title}
                </span>
                {task.dueTime && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-mono text-accent-beige/80 mt-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    Due {formatTimeLabel(task.dueTime)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <TimePickerField
                  value={task.dueTime ?? ''}
                  onChange={(val) => onUpdateDueTime(task.id, val || undefined)}
                  placeholder="Time"
                  label={`Deadline · ${task.title}`}
                  ariaLabel={`Set deadline time for ${task.title}`}
                  className="hidden sm:inline-flex rounded-full border-border-subtle px-2.5 py-1 text-[10.5px]"
                />
                <button
                  type="button"
                  onClick={() => onTogglePriority(task.id)}
                  aria-label={
                    task.isTopPriority
                      ? 'Unpin from top priorities'
                      : 'Pin to top priorities'
                  }
                  title={
                    task.isTopPriority
                      ? 'Pinned to top three'
                      : 'Pin to top three'
                  }
                  className={cn(
                    'p-1.5 rounded-full transition-colors cursor-pointer',
                    task.isTopPriority
                      ? 'text-accent-beige'
                      : 'text-text-muted hover:text-accent-beige'
                  )}
                >
                  <Star
                    className={cn(
                      'w-3.5 h-3.5',
                      task.isTopPriority && 'fill-current'
                    )}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTask(task.id)}
                  aria-label="Delete task"
                  className="p-1.5 rounded-full text-text-muted hover:text-[#df968f] transition-colors cursor-pointer opacity-70 sm:opacity-0 sm:group-hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
