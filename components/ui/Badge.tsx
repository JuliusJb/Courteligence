import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-[#0f1b2d] text-[#a4b8d4] border-[#27384f]',
  success: 'bg-[color:rgba(17,209,154,0.12)] text-[var(--success)] border-[color:rgba(17,209,154,0.35)]',
  warning: 'bg-[color:rgba(255,182,72,0.12)] text-[var(--warning)] border-[color:rgba(255,182,72,0.35)]',
  danger: 'bg-[color:rgba(255,92,122,0.12)] text-[var(--danger)] border-[color:rgba(255,92,122,0.35)]',
  info: 'bg-[color:rgba(0,212,255,0.12)] text-[var(--accent-cyan)] border-[color:rgba(0,212,255,0.35)]',
};

export function Badge({ children, variant = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] transition-all duration-200 ease-out',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
