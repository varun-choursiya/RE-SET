import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type BadgeTone = 'neutral' | 'beige' | 'olive' | 'clay' | 'slate' | 'dusk' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
  title?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/[0.05] text-text-secondary border-border-subtle',
  beige: 'bg-accent-beige/12 text-accent-beige border-accent-beige/25',
  olive: 'bg-accent-olive/15 text-accent-olive-soft border-accent-olive/30',
  clay: 'bg-accent-clay/15 text-[#d4a58b] border-accent-clay/30',
  slate: 'bg-accent-slate/15 text-[#a4b7be] border-accent-slate/30',
  dusk: 'bg-accent-dusk/15 text-[#bba9bc] border-accent-dusk/30',
  danger: 'bg-danger/15 text-[#df968f] border-danger/30',
};

export function Badge({ tone = 'neutral', children, className, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em] whitespace-nowrap',
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
