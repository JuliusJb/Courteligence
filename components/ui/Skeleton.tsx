import { cn } from '@/lib/utils/cn';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)]',
        className
      )}
    >
      <div className="absolute inset-0 animate-[shimmer_1.3s_infinite] bg-[linear-gradient(90deg,transparent_0%,rgba(0,212,255,0.14)_50%,transparent_100%)]" />
    </div>
  );
}
