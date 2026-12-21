import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'olive';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-accent-beige text-bg-base hover:bg-[#e2d8c8] active:scale-[0.985] font-medium shadow-[0_1px_0_rgba(255,255,255,0.2)_inset]',
  secondary:
    'bg-bg-elevated text-text-primary border border-border-default hover:border-border-strong hover:bg-[#2c2b27] active:scale-[0.985]',
  olive:
    'bg-accent-olive/20 text-accent-olive-soft border border-accent-olive/35 hover:bg-accent-olive/30 active:scale-[0.985]',
  ghost:
    'text-text-secondary hover:text-text-primary hover:bg-white/[0.04] active:scale-[0.985]',
  danger:
    'bg-danger/15 text-[#df968f] border border-danger/30 hover:bg-danger/25 active:scale-[0.985]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-full gap-1.5',
  md: 'h-10 px-4 text-sm rounded-full gap-2',
  lg: 'h-11 px-5 text-sm rounded-full gap-2',
  icon: 'h-9 w-9 rounded-full justify-center',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap transition-all duration-200 cursor-pointer disabled:opacity-45 disabled:pointer-events-none select-none',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
