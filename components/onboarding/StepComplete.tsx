'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: OnboardingData;
  onComplete: (clubId: string) => Promise<void>;
}

export default function StepComplete({ data, onComplete }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGetStarted = async () => {
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          supabaseId: data.supabaseId,
          email: data.email,
          clubName: data.clubName,
          city: data.city,
          country: data.country,
          timezone: data.timezone,
          totalCourts: data.totalCourts,
          subscriptionTier: data.subscriptionTier,
        }),
      });

      if (!res.ok) {
        const body = await res.json();
        setError(body.error || 'Signup failed. Please try again.');
        setLoading(false);
        return;
      }

      const { clubId } = await res.json();
      await onComplete(clubId);
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-xl text-center">
      <div className="flex justify-center mb-8">
        <div className="relative">
          <div className="absolute inset-0 bg-green-500 rounded-full animate-pulse opacity-75" />
          <div className="relative bg-green-500 rounded-full p-8">
            <div className="text-5xl">✓</div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-4xl font-bold text-white mb-3">You&apos;re All Set!</h2>
        <p className="text-xl text-slate-300">Welcome to Courtelligence, {data.clubName}</p>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 space-y-4 text-left">
        <div className="flex justify-between items-center pb-4 border-b border-slate-700">
          <span className="text-slate-400">Club Name</span>
          <span className="text-white font-semibold">{data.clubName}</span>
        </div>
        <div className="flex justify-between items-center pb-4 border-b border-slate-700">
          <span className="text-slate-400">Location</span>
          <span className="text-white font-semibold">
            {data.city}, {data.country}
          </span>
        </div>
        <div className="flex justify-between items-center pb-4 border-b border-slate-700">
          <span className="text-slate-400">Courts</span>
          <span className="text-white font-semibold">{data.totalCourts}</span>
        </div>
        <div className="flex justify-between items-center pb-4 border-b border-slate-700">
          <span className="text-slate-400">Plan</span>
          <span className="text-white font-semibold capitalize">{data.subscriptionTier}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Trial</span>
          <span className="text-green-400 font-semibold">14 days free — starts now</span>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-slate-700 rounded-lg p-6 text-left">
        <h3 className="text-white font-semibold mb-3">What&apos;s Next?</h3>
        <ol className="space-y-2 text-sm text-slate-300 list-decimal list-inside">
          <li>Connect your booking platform or upload a CSV</li>
          <li>We&apos;ll run a full diagnostic on your club operations</li>
          <li>Review your AI-generated health report and uplift plan</li>
          <li>Implement recommendations to grow revenue and retention</li>
        </ol>
      </div>

      {error && (
        <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <button
        onClick={handleGetStarted}
        disabled={loading}
        className="w-full px-8 py-4 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white text-lg font-bold hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 transition"
      >
        {loading ? 'Setting up your account...' : 'Go to Dashboard →'}
      </button>

      <div className="text-center text-sm text-slate-400">
        <p>Need help? Contact support@courtelligence.ai</p>
      </div>
    </div>
  );
}
