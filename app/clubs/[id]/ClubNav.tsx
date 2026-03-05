import Link from 'next/link';

interface ClubNavProps {
  clubId: string;
}

const links = [
  { href: 'dashboard', label: 'Dashboard' },
  { href: 'intelligence', label: 'Intelligence' },
  { href: 'imports', label: 'Imports' },
  { href: 'players', label: 'Players' },
  { href: 'bookings', label: 'Bookings' },
  { href: 'goals', label: 'Goals' },
  { href: 'lifecycle', label: 'Lifecycle' },
  { href: 'benchmarks', label: 'Benchmarks' },
  { href: 'ai', label: 'AI Center' },
  { href: 'programs', label: 'Programs' },
  { href: 'reports', label: 'Reports' },
  { href: 'models', label: 'Models' },
];

export default function ClubNav({ clubId }: ClubNavProps) {
  return (
    <nav className="flex flex-wrap gap-2">
      {links.map((link) => (
        <Link key={link.href} href={`/clubs/${clubId}/${link.href}`} className="ops-btn ops-btn-secondary !py-1.5 text-xs">
          {link.label}
        </Link>
      ))}
      <Link href="/clubs" className="ops-btn ops-btn-secondary !py-1.5 text-xs">
        All Clubs
      </Link>
    </nav>
  );
}
