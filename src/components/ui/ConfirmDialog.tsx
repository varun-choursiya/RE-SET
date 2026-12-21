import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onCancel}
      title={title}
      maxWidthClass="max-w-sm"
      zIndexClass="z-[60]"
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={onCancel}
            className="flex-1 sm:flex-none"
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'danger' : 'primary'}
            disabled={busy}
            onClick={async () => {
              await onConfirm();
              onCancel();
            }}
            className="flex-1 sm:flex-none"
          >
            {busy ? 'Please wait…' : confirmLabel}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-text-secondary leading-relaxed">{description}</p>
    </Modal>
  );
}
