import { useEffect, useState } from 'react';
import { Archive, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { GrowthTrack } from '@/types/domain';

interface DeleteCategoryModalProps {
  open: boolean;
  category: GrowthTrack | null;
  otherCategories: GrowthTrack[];
  sessionCount: number;
  onClose: () => void;
  onArchiveInstead: (trackId: string) => void;
  onDelete: (
    trackId: string,
    options: { mode: 'move' | 'uncategorized'; targetTrackId?: string }
  ) => void;
}

export function DeleteCategoryModal({
  open,
  category,
  otherCategories,
  sessionCount,
  onClose,
  onArchiveInstead,
  onDelete,
}: DeleteCategoryModalProps) {
  const [mode, setMode] = useState<'uncategorized' | 'move'>('uncategorized');
  const [targetTrackId, setTargetTrackId] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode('uncategorized');
    setTargetTrackId(otherCategories[0]?.id ?? '');
  }, [open, otherCategories]);

  if (!category) return null;
  const milestoneCount = category.milestones?.length ?? 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Delete category?"
      subtitle={`Decide how to handle history linked to “${category.title}”.`}
      maxWidthClass="max-w-md"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              onArchiveInstead(category.id);
              onClose();
            }}
          >
            <Archive className="w-3.5 h-3.5" />
            Archive instead
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onDelete(category.id, {
                mode,
                targetTrackId: mode === 'move' ? targetTrackId : undefined,
              });
              onClose();
            }}
          >
            Delete category
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-[12px] border border-accent-clay/35 bg-accent-clay/10 p-3 text-xs text-text-secondary leading-relaxed">
          <AlertTriangle className="w-4 h-4 text-[#e0b298] shrink-0 mt-0.5" />
          <span>
            This category has <strong>{sessionCount}</strong> learning session{sessionCount === 1 ? '' : 's'} and{' '}
            <strong>{milestoneCount}</strong> milestone{milestoneCount === 1 ? '' : 's'}. Historical sessions are{' '}
            <strong>never silently deleted</strong>.
          </span>
        </div>

        {sessionCount > 0 && (
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-text-primary">
              Where should existing learning sessions go?
            </p>
            <label className="flex items-start gap-2.5 rounded-[12px] border border-border-subtle bg-bg-input p-3 text-xs cursor-pointer">
              <input
                type="radio"
                checked={mode === 'uncategorized'}
                onChange={() => setMode('uncategorized')}
                className="mt-0.5"
              />
              <span>
                <strong className="text-text-primary block">
                  Keep in Uncategorized Archive
                </strong>
                <span className="text-text-muted">
                  Preserves dates, hours, and notes safely in your study log.
                </span>
              </span>
            </label>

            {otherCategories.length > 0 && (
              <label className="flex items-start gap-2.5 rounded-[12px] border border-border-subtle bg-bg-input p-3 text-xs cursor-pointer">
                <input
                  type="radio"
                  checked={mode === 'move'}
                  onChange={() => setMode('move')}
                  className="mt-0.5"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <strong className="text-text-primary block">
                    Move sessions to another category
                  </strong>
                  {mode === 'move' && (
                    <select
                      value={targetTrackId}
                      onChange={(e) => setTargetTrackId(e.target.value)}
                      className="w-full rounded-[9px] bg-bg-card border border-border-default px-2.5 py-1.5 text-xs text-text-primary"
                    >
                      {otherCategories.map((c) => (
                        <option key={c.id} value={c.id} className="bg-[#191917]">
                          {c.title}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </label>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
