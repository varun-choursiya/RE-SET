import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-7',
};

export function Card({
  children,
  interactive = false,
  padding = 'md',
  className,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'card-surface',
        interactive && 'card-surface-interactive',
        paddingMap[padding],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({
  eyebrow,
  title,
  subtitle,
  action,
  className,
}: CardHeaderProps) {
  return (
    <div className={cn('flex flex-wrap sm:flex-nowrap items-start justify-between gap-3 mb-4', className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10.5px] uppercase tracking-[0.14em] text-text-muted font-medium mb-1">
            {eyebrow}
          </p>
        )}
        <h3 className="text-[15px] font-medium text-text-primary leading-snug tracking-[-0.01em]">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
