'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Props {
  clubId: string;
}

type Step = 2 | 3;

function storageKey(clubId: string) {
  return `gs-step-${clubId}`;
}

export function GettingStartedClient({ clubId }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>(2);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(5);

  // Restore saved step from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(storageKey(clubId));
    if (saved === '3') setStep(3);
  }, [clubId]);

  // Auto-redirect countdown when on step 3
  useEffect(() => {
    if (step !== 3) return;
    setCountdown(5);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          handleGoToDashboard();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function advance(next: Step) {
    localStorage.setItem(storageKey(clubId), String(next));
    setStep(next);
  }

  async function handleUpload(f: File) {
    setFile(f);
    setError('');
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', f);
      form.append('type', 'bookings');
      const res = await fetch(`/api/clubs/${clubId}/import`, {
        method: 'POST',
        body: form,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || body.error || 'Upload failed');
      }
      const { importedCount: count } = await res.json();
      setImportedCount(count);
      advance(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
      setUploading(false);
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handleUpload(f);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f && f.name.endsWith('.csv')) handleUpload(f);
  }

  function handleGoToDashboard() {
    localStorage.removeItem(storageKey(clubId));
    router.push(`/clubs/${clubId}/dashboard`);
  }

  const steps = [
    { num: 1, label: 'Account Created', done: true },
    { num: 2, label: 'Import Your Data', done: step === 3 },
    { num: 3, label: "You're Ready", done: false },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-white mb-2">Getting Started</h1>
          <p className="text-slate-400">Let&apos;s set up your club in 3 simple steps.</p>
        </div>

        {/* Progress tracker */}
        <div className="flex items-center mb-10">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center flex-1 last:flex-none">
              {/* Step circle */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                    s.done
                      ? 'bg-green-500 text-white'
                      : step === s.num
                      ? 'bg-blue-600 text-white ring-4 ring-blue-600/30'
                      : 'bg-slate-700 text-slate-400'
                  }`}
                >
                  {s.done ? '✓' : s.num}
                </div>
                <span
                  className={`mt-2 text-xs font-medium whitespace-nowrap ${
                    s.done
                      ? 'text-green-400'
                      : step === s.num
                      ? 'text-white'
                      : 'text-slate-500'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div
                  className={`flex-1 h-px mx-2 mb-5 transition-colors ${
                    s.done ? 'bg-green-500' : 'bg-slate-700'
                  }`}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step content card */}
        <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-8">
          {/* ── STEP 2: Import Data ── */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white mb-1">Import Your Data</h2>
                <p className="text-slate-400 text-sm">
                  Upload a CSV export from your booking platform. We&apos;ll use it to run your first
                  AI diagnostic and generate your club health report.
                </p>
              </div>

              {/* Drop zone */}
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragging
                    ? 'border-blue-500 bg-blue-500/10'
                    : 'border-slate-600 hover:border-slate-500'
                }`}
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={onFileChange}
                />
                {uploading ? (
                  <div className="space-y-2">
                    <div className="text-2xl animate-bounce">📤</div>
                    <p className="text-white font-medium">Uploading {file?.name}…</p>
                    <p className="text-slate-400 text-xs">This may take a moment</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-3xl">📂</div>
                    <p className="text-white font-medium">Drop your CSV here</p>
                    <p className="text-slate-400 text-sm">or click to browse</p>
                    <p className="text-slate-500 text-xs mt-2">Supports CourtReserve, Playtomic, PodPlay CSV exports</p>
                  </div>
                )}
              </div>

              {error && (
                <div className="bg-red-500/20 border border-red-500/50 text-red-300 text-sm px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-slate-700" />
                <span className="text-xs text-slate-500 uppercase tracking-widest">or</span>
                <div className="flex-1 h-px bg-slate-700" />
              </div>

              <button
                onClick={() => advance(3)}
                className="w-full py-3 rounded-xl border border-slate-600 text-slate-300 text-sm hover:bg-slate-700 transition"
              >
                Skip for now — I&apos;ll import data later
              </button>
            </div>
          )}

          {/* ── STEP 3: Ready ── */}
          {step === 3 && (
            <div className="space-y-6 text-center">
              <div className="flex justify-center">
                <div className="relative">
                  <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-30" />
                  <div className="relative bg-green-500 rounded-full w-16 h-16 flex items-center justify-center text-2xl">
                    ✓
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-white mb-2">Your club is set up!</h2>
                {importedCount !== null ? (
                  <p className="text-slate-300 text-sm">
                    <span className="text-green-400 font-semibold">{importedCount} rows imported.</span>{' '}
                    We&apos;ll run your first AI diagnostic automatically — it takes about 2 minutes.
                  </p>
                ) : (
                  <p className="text-slate-300 text-sm">
                    Head to your dashboard to explore. You can import data anytime from the Imports page.
                  </p>
                )}
              </div>

              <div className="bg-slate-700/50 rounded-xl p-4 text-left space-y-3">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">What&apos;s waiting for you</p>
                {[
                  { icon: '📊', text: 'Club health dashboard with KPIs' },
                  { icon: '🤖', text: 'AI-powered uplift recommendations' },
                  { icon: '👥', text: 'Player intelligence & retention insights' },
                  { icon: '💰', text: 'Revenue & pricing gap analysis' },
                ].map(({ icon, text }) => (
                  <div key={text} className="flex items-center gap-3 text-sm text-slate-300">
                    <span>{icon}</span>
                    <span>{text}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={handleGoToDashboard}
                className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold transition"
              >
                Go to Dashboard → <span className="text-blue-200 font-normal text-base">({countdown})</span>
              </button>

              {importedCount === null && (
                <button
                  onClick={() => { setFile(null); setError(''); setUploading(false); advance(2); }}
                  className="text-sm text-slate-400 hover:text-white underline transition"
                >
                  Go back and import data
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom skip link */}
        {step === 2 && (
          <div className="text-center mt-6">
            <Link
              href={`/clubs/${clubId}/dashboard`}
              className="text-xs text-slate-500 hover:text-slate-300 transition"
            >
              Skip setup — go straight to dashboard
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
