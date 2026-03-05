'use client';

import { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
}

export function Modal({ open, onClose, title, children, className }: ModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020812]/75 p-4 backdrop-blur-[2px] animate-[fadeIn_180ms_ease-out]">
      <div
        className={cn(
          'w-full max-w-xl rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elev-1)] shadow-[0_0_0_1px_rgba(0,212,255,0.12),0_28px_48px_rgba(0,0,0,0.45)] animate-[slideUp_200ms_ease-out]',
          className
        )}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <h3 className="text-sm font-semibold tracking-[0.01em] text-[var(--text-primary)]">{title}</h3>
          <button className="ops-btn ops-btn-secondary !px-2.5 !py-1.5 text-xs" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
