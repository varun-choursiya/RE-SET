import type { ReactNode } from 'react';

interface PageHeaderProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, action }: PageHeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8 animate-fade-in">
      <div>
        <p className="text-[11px] uppercase tracking-[0.18em] text-text-muted font-medium mb-1.5">
          {eyebrow}
        </p>
        <h1 className="font-editorial text-[34px] sm:text-[42px] leading-[1.06] text-text-primary font-normal tracking-[-0.015em]">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-text-secondary mt-1.5 max-w-xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </header>
  );
}
