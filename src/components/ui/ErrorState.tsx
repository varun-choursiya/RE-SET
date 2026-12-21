import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  onResetSample?: () => void;
}

export function ErrorState({
  title = 'Something interrupted your sanctuary',
  message,
  onRetry,
  onResetSample,
}: ErrorStateProps) {
  return (
    <div className="min-h-[60dvh] flex items-center justify-center px-6">
      <div className="card-surface max-w-md w-full p-7 text-center">
        <div className="w-12 h-12 rounded-full bg-danger/15 border border-danger/30 text-[#df968f] flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-5 h-5" />
        </div>
        <h2 className="font-editorial text-2xl text-text-primary">{title}</h2>
        <p className="text-sm text-text-secondary mt-2 leading-relaxed">{message}</p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
          {onRetry && (
            <Button variant="primary" onClick={onRetry}>
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </Button>
          )}
          {onResetSample && (
            <Button variant="secondary" onClick={onResetSample}>
              Restore sample workspace
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
