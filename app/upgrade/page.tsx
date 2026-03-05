'use client';

import Link from 'next/link';

const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 99,
    description: 'Perfect for small clubs',
    features: ['Up to 500 players', 'Basic analytics', 'Monthly revenue dashboard', 'Email support', '1 admin user'],
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 299,
    description: 'For growing facilities',
    features: [
      'Unlimited players',
      'Advanced analytics',
      'AI recommendations',
      'Waitlist Intelligence',
      'Player segmentation',
      'Up to 5 admin users',
      'Priority support',
    ],
    recommended: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 799,
    description: 'For multi-location operators',
    features: ['Everything in Professional', 'Unlimited locations', 'Unlimited admin users', 'API access', 'Custom integrations'],
  },
] as const;

export default function UpgradePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 mb-2">
            <span className="text-3xl">⏱</span>
          </div>
          <h1 className="text-4xl font-bold text-white">Your free trial has ended</h1>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            Choose a plan to continue accessing your club intelligence dashboard and AI-powered insights.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-xl border-2 p-6 transition ${
                plan.recommended ? 'border-blue-500 bg-blue-500/5' : 'border-slate-600 bg-slate-800/50'
              }`}
            >
              {plan.recommended && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                  Most Popular
                </div>
              )}

              <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
              <p className="text-slate-400 text-sm mb-4">{plan.description}</p>

              <div className="mb-6">
                <span className="text-3xl font-bold text-white">${plan.price}</span>
                <span className="text-sm text-slate-400 font-normal">/month</span>
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-300">
                    <span className="text-green-500 mt-0.5">✓</span>
                    {f}
                  </li>
                ))}
              </ul>

              <a
                href={`mailto:sales@courtelligence.ai?subject=Upgrade%20to%20${plan.name}%20Plan`}
                className={`block w-full text-center px-4 py-3 rounded-lg font-semibold transition ${
                  plan.recommended
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'border border-slate-500 text-white hover:bg-slate-700'
                }`}
              >
                Get {plan.name}
              </a>
            </div>
          ))}
        </div>

        <p className="text-center text-sm text-slate-500">
          Questions?{' '}
          <a href="mailto:support@courtelligence.ai" className="text-blue-400 hover:underline">
            Contact our team
          </a>
          {' · '}
          <Link href="/login" className="text-blue-400 hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
