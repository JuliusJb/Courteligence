'use client';

import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { loginSchema } from '@/lib/schemas/auth';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { pushToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(parsed.error.issues.map((issue) => issue.message));
      return;
    }

    setErrors([]);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setErrors([error.message]);
      setLoading(false);
      return;
    }

    // Resolve the user's club via /api/auth/me
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const { club } = await res.json();
      pushToast('Signed in successfully', 'success');
      const redirect = searchParams.get('redirect');
      router.push(redirect || `/clubs/${club.id}/dashboard`);
    } else {
      pushToast('Signed in — redirecting...', 'success');
      router.push('/clubs');
    }

    setLoading(false);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(0,212,255,0.18),transparent_36%),radial-gradient(circle_at_80%_70%,rgba(17,209,154,0.12),transparent_34%)]" />

      <div className="relative z-10 grid w-full max-w-5xl gap-4 lg:grid-cols-2">
        <Card variant="elevated" className="hidden lg:block">
          <CardHeader>
            <CardTitle>Courtelligence Performance Ops</CardTitle>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Racquet-sports intelligence with a real-time operations lens.
            </p>
          </CardHeader>
          <CardBody className="space-y-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Avg Court Utilization</p>
              <p className="kpi-value mt-2 text-2xl text-[var(--text-primary)]">78.4%</p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">Weekly Revenue Velocity</p>
              <p className="kpi-value mt-2 text-2xl text-[var(--text-primary)]">$42.8K</p>
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)] p-3">
              <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--text-muted)]">No-Show Containment</p>
              <p className="kpi-value mt-2 text-2xl text-[var(--success)]">-18.2%</p>
            </div>
          </CardBody>
        </Card>

        <Card variant="elevated" className="animate-[slideUp_220ms_ease-out]">
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <p className="mt-1 text-xs uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Enter your club credentials
            </p>
          </CardHeader>
          <CardBody>
            <form className="space-y-3" onSubmit={onSubmit}>
              <label className="block space-y-1 text-sm">
                <span className="text-[var(--text-muted)]">Email</span>
                <input
                  type="email"
                  className="ops-control"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@yourclub.com"
                />
              </label>

              <label className="block space-y-1 text-sm">
                <span className="text-[var(--text-muted)]">Password</span>
                <input
                  type="password"
                  className="ops-control"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                />
              </label>

              {errors.length > 0 ? (
                <div className="rounded-lg border border-[color:rgba(255,92,122,0.35)] bg-[color:rgba(255,92,122,0.14)] px-3 py-2 text-sm text-[var(--danger)]">
                  {errors.join(', ')}
                </div>
              ) : null}

              <button type="submit" className="ops-btn ops-btn-primary w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>

              <p className="text-center text-xs text-[var(--text-muted)]">
                No account?{' '}
                <Link href="/onboarding" className="text-[var(--accent)] hover:underline">
                  Start your free 14-day trial
                </Link>
              </p>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
