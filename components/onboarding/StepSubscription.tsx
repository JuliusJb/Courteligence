'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

interface Plan {
  id: 'starter' | 'professional' | 'enterprise';
  name: string;
  price: number;
  description: string;
  features: string[];
  recommended?: boolean;
}

const PLANS: Plan[] = [
  {
    id: 'starter',
    name: 'Starter',
    price: 99,
    description: 'Perfect for small clubs',
    features: [
      'Up to 500 players',
      'Basic analytics',
      'Monthly revenue dashboard',
      'Email support',
      '1 admin user',
    ],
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
    features: [
      'Everything in Professional',
      'Unlimited locations',
      'Unlimited admin users',
      'API access',
      'Custom integrations',
    ],
  },
];

export default function StepSubscription({ data, onUpdate, onNext, onPrevious }: Props) {
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'professional' | 'enterprise'>(
    data.subscriptionTier || 'professional'
  );

  const handleContinue = () => {
    onUpdate({ subscriptionTier: selectedPlan });
    onNext();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Choose Your Plan</h2>
        <p className="text-slate-400">Start with what you need. Upgrade or downgrade anytime.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => (
          <div
            key={plan.id}
            onClick={() => setSelectedPlan(plan.id)}
            className={`relative rounded-lg border-2 p-6 cursor-pointer transition ${
              selectedPlan === plan.id
                ? 'border-blue-500 bg-blue-500/5'
                : 'border-slate-600 hover:border-slate-500 bg-slate-800/50'
            }`}
          >
            {plan.recommended && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-semibold">
                Recommended
              </div>
            )}

            <h3 className="text-xl font-bold text-white mb-1">{plan.name}</h3>
            <p className="text-slate-400 text-sm mb-4">{plan.description}</p>

            <div className="mb-6">
              <div className="text-3xl font-bold text-white">
                ${plan.price}
                <span className="text-sm text-slate-400 font-normal">/month</span>
              </div>
            </div>

            <div className="space-y-3">
              {plan.features.map((feature, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="text-green-500 mt-0.5">✓</span>
                  <span className="text-slate-300 text-sm">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-4">
        <p className="text-sm text-slate-300">
          📌 <strong>Note:</strong> You&apos;ll have full access to all features during your free trial. No credit card required.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onPrevious}
          className="flex-1 px-4 py-3 rounded-lg border border-slate-600 text-white hover:bg-slate-700 transition font-semibold"
        >
          Back
        </button>
        <button
          onClick={handleContinue}
          className="flex-1 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition font-semibold"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}
