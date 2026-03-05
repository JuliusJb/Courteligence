import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface BaseProps {
  children: ReactNode;
  className?: string;
  compact?: boolean;
}

export function Table({ children, className }: BaseProps) {
  return (
    <div className={cn('overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[#091526]', className)}>
      <table className="min-w-full text-sm">{children}</table>
    </div>
  );
}

export function THead({ children, className }: BaseProps) {
  return (
    <thead
      className={cn(
        'sticky top-0 z-[1] bg-[linear-gradient(180deg,#0d1c31_0%,#0b192c_100%)] text-left text-[11px] uppercase tracking-[0.07em] text-[var(--text-muted)]',
        className
      )}
    >
      {children}
    </thead>
  );
}

export function TH({ children, className, compact = false }: BaseProps) {
  return <th className={cn(compact ? 'px-2 py-1.5' : 'px-3 py-2', 'font-semibold', className)}>{children}</th>;
}

export function TBody({ children, className }: BaseProps) {
  return <tbody className={cn('divide-y divide-[var(--border-subtle)]', className)}>{children}</tbody>;
}

export function TR({ children, className }: BaseProps) {
  return (
    <tr
      className={cn(
        'transition-all duration-200 ease-out hover:bg-[color:rgba(0,212,255,0.06)] hover:shadow-[inset_3px_0_0_var(--accent-cyan)]',
        className
      )}
    >
      {children}
    </tr>
  );
}

export function TD({ children, className, compact = false }: BaseProps) {
  return (
    <td className={cn(compact ? 'px-2 py-1.5' : 'px-3 py-2', 'text-[color:var(--text-primary)]', className)}>{children}</td>
  );
}
