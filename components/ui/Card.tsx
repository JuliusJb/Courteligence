import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

type CardVariant = 'default' | 'elevated' | 'subtle';

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: CardVariant;
  interactive?: boolean;
}

interface SectionProps {
  children: ReactNode;
  className?: string;
  compact?: boolean;
}

const cardVariantClasses: Record<CardVariant, string> = {
  default: 'bg-[var(--bg-elev-1)] border-[var(--border-subtle)]',
  elevated: 'bg-[var(--bg-elev-2)] border-[var(--border-subtle)]',
  subtle: 'bg-[#0b1727]/70 border-[#1a2f4a]',
};

export function Card({ children, className, variant = 'default', interactive = false }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-xl border backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] transition-all duration-200 ease-out',
        cardVariantClasses[variant],
        interactive &&
          'hover:-translate-y-0.5 hover:border-[color:var(--accent-cyan)]/60 hover:shadow-[0_0_0_1px_rgba(0,212,255,0.18),0_12px_24px_rgba(0,0,0,0.25)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className, compact = false }: SectionProps) {
  return (
    <div className={cn('border-b border-[var(--border-subtle)]', compact ? 'px-4 py-3' : 'px-5 py-4', className)}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className }: SectionProps) {
  return <h3 className={cn('text-sm font-semibold tracking-[0.01em] text-[var(--text-primary)]', className)}>{children}</h3>;
}

export function CardBody({ children, className, compact = false }: SectionProps) {
  return <div className={cn(compact ? 'px-4 py-3' : 'px-5 py-4', className)}>{children}</div>;
}
