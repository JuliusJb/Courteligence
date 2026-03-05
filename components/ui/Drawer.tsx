'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

export function Drawer({ open, onClose, title, children, className }: DrawerProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#020812]/70 backdrop-blur-[1px] animate-[fadeIn_180ms_ease-out]">
      <div
        className={cn(
          'h-full w-full max-w-md border-l border-[var(--border-subtle)] bg-[var(--bg-elev-1)] shadow-[0_0_0_1px_rgba(0,212,255,0.12),0_30px_60px_rgba(0,0,0,0.55)] animate-[slideInRight_200ms_ease-out]',
          className
        )}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <h3 className="text-sm font-semibold tracking-[0.01em] text-[var(--text-primary)]">{title}</h3>
          <button className="ops-btn ops-btn-secondary !px-2.5 !py-1.5 text-xs" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="h-[calc(100%-57px)] overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
