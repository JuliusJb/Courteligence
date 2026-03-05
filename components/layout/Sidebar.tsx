'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

interface SidebarProps {
  clubId?: string;
}

const sectionLinks = [
  { segment: 'dashboard', label: 'Dashboard' },
  { segment: 'programs', label: 'Programs' },
  { segment: 'players', label: 'Players' },
  { segment: 'imports', label: 'Imports' },
];

export function Sidebar({ clubId }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-elev-1)] lg:block">
      <div className="border-b border-[var(--border-subtle)] px-5 py-6">
        <Link href="/clubs" className="text-lg font-semibold tracking-[0.01em] text-[var(--text-primary)]">
          Courteligence
        </Link>
      </div>

      <nav className="px-3 py-5">
        {clubId ? (
          <ul className="space-y-1">
            {sectionLinks.map((item) => {
              const href = `/clubs/${clubId}/${item.segment}`;
              const active = pathname === href || pathname.startsWith(`${href}/`);

              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn(
                      'relative block rounded-lg border border-transparent px-3 py-2 text-sm text-[var(--text-muted)] transition-all duration-200 ease-out hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--text-primary)]',
                      active &&
                        'border-[color:rgba(0,212,255,0.35)] bg-[color:rgba(0,212,255,0.12)] text-[var(--text-primary)] shadow-[inset_3px_0_0_var(--accent-cyan)]'
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Link
            href="/clubs"
            className={cn(
              'relative block rounded-lg border border-transparent px-3 py-2 text-sm text-[var(--text-muted)] transition-all duration-200 ease-out hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--text-primary)]',
              pathname === '/clubs' &&
                'border-[color:rgba(0,212,255,0.35)] bg-[color:rgba(0,212,255,0.12)] text-[var(--text-primary)] shadow-[inset_3px_0_0_var(--accent-cyan)]'
            )}
          >
            Clubs
          </Link>
        )}
      </nav>
    </aside>
  );
}
