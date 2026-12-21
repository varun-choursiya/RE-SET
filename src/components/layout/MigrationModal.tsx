import { Cloud, GitMerge, HardDriveDownload, Sparkles } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

export type MigrationChoice = 'merge' | 'use-cloud' | 'upload-local' | 'start-fresh';

interface MigrationModalProps {
  open: boolean;
  hasRemote: boolean;
  localIsSample: boolean;
  busy: boolean;
  onChoose: (choice: MigrationChoice) => void;
  onExportBackup: () => void;
}

export function MigrationModal({
  open,
  hasRemote,
  localIsSample,
  busy,
  onChoose,
  onExportBackup,
}: MigrationModalProps) {
  return (
    <Modal
      open={open}
      onClose={() => {}}
      title="Sync Your Workspace"
      subtitle="Choose how to initialize your RE:SET cloud account safely without losing data."
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        {hasRemote ? (
          <p className="text-xs text-text-secondary leading-relaxed">
            Both this device and your Firebase account contain saved records. Choose how to combine them — you can export a local JSON backup first.
          </p>
        ) : localIsSample ? (
          <p className="flex items-start gap-2 text-xs text-accent-beige leading-relaxed rounded-[12px] border border-accent-beige/25 bg-accent-beige/[0.06] p-3">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              This device currently holds <strong>Sample Preview Data</strong>. To keep your real cloud account clean, we recommend starting fresh.
            </span>
          </p>
        ) : (
          <p className="text-xs text-text-secondary leading-relaxed">
            Your Firebase account is empty. Upload your local IndexedDB history to Cloud Firestore, or start fresh.
          </p>
        )}

        <div className="space-y-2">
          {hasRemote ? (
            <>
              <Button
                variant="primary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('merge')}
              >
                <GitMerge className="w-4 h-4" />
                Merge safely (union check-ins + latest edits)
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('use-cloud')}
              >
                <Cloud className="w-4 h-4" />
                Use cloud workspace on this device
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start"
                disabled={busy}
                onClick={onExportBackup}
              >
                <HardDriveDownload className="w-4 h-4" />
                Export local JSON backup first
              </Button>
            </>
          ) : localIsSample ? (
            <>
              <Button
                variant="primary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('start-fresh')}
              >
                <Cloud className="w-4 h-4" />
                Start fresh in cloud (recommended)
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('upload-local')}
              >
                <Sparkles className="w-4 h-4" />
                Import sample preview data anyway
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="primary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('upload-local')}
              >
                <Cloud className="w-4 h-4" />
                Upload local data to cloud
              </Button>
              <Button
                variant="secondary"
                className="w-full justify-start"
                disabled={busy}
                onClick={() => onChoose('start-fresh')}
              >
                Start fresh in cloud
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
