import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
}

let activeModalCount = 0;

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  footer,
  children,
  maxWidthClass = 'max-w-lg',
  zIndexClass = 'z-50',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    activeModalCount += 1;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = '';
      }
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in',
        zIndexClass
      )}
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top, 0px))',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/74"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative z-10 w-full bg-[#191917] border border-border-default shadow-2xl overflow-hidden',
          'rounded-t-[26px] sm:rounded-[24px] max-h-[88dvh] sm:max-h-[86dvh] flex flex-col animate-slide-up',
          maxWidthClass
        )}
      >
        {/* Sticky Accessible Header */}
        <div className="shrink-0 flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-border-subtle bg-[#191917]">
          <div className="min-w-0">
            <h2 className="font-editorial text-2xl font-medium text-text-primary leading-tight">
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs text-text-secondary mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 rounded-full flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Independently Scrollable Body */}
        <div
          className={cn(
            'flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5',
            footer ? 'pb-6' : 'pb-[max(env(safe-area-inset-bottom,0px),1.25rem)] sm:pb-6'
          )}
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {children}
        </div>

        {/* Sticky Footer with Android / iOS Safe-Area Insets */}
        {footer && (
          <div className="shrink-0 border-t border-border-subtle bg-[#191917] px-5 sm:px-6 pt-3.5 pb-[max(env(safe-area-inset-bottom,0px),1rem)] sm:pb-4">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
