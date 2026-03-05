'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import StepEmailVerification from './onboarding/StepEmailVerification';
import StepClubInfo from './onboarding/StepClubInfo';
import StepComplete from './onboarding/StepComplete';

export type OnboardingStep = 1 | 2 | 3;

export interface OnboardingData {
  email: string;
  clubName: string;
  password: string;
  supabaseId: string;
  city: string;
  country: string;
  timezone: string;
  totalCourts: number;
  sport: string;
  subscriptionTier: 'starter' | 'professional' | 'enterprise';
}

export function OnboardingFlow() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [data, setData] = useState<Partial<OnboardingData>>({
    subscriptionTier: 'professional', // default, chosen later at upgrade
  });

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const goToNextStep = () => {
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as OnboardingStep);
      window.scrollTo(0, 0);
    }
  };

  const goToPreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as OnboardingStep);
      window.scrollTo(0, 0);
    }
  };

  const completeOnboarding = async (clubId: string) => {
    router.push(`/clubs/${clubId}/dashboard`);
  };

  const stepLabels = [
    { step: 1, label: 'Account' },
    { step: 2, label: 'Club Info' },
    { step: 3, label: 'Done' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-slate-700 z-50">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300"
          style={{ width: `${(currentStep / 3) * 100}%` }}
        />
      </div>

      {/* Content */}
      <div className="flex items-stretch min-h-screen">
        {/* Sidebar Progress */}
        <div className="hidden lg:flex flex-col w-64 bg-slate-800 border-r border-slate-700 p-8">
          <h1 className="text-2xl font-bold text-white mb-12">Courteligence</h1>

          <div className="space-y-6 flex-1">
            {stepLabels.map((item) => (
              <div
                key={item.step}
                className={`flex items-center gap-3 p-3 rounded-lg transition ${
                  currentStep === item.step
                    ? 'bg-blue-600 text-white'
                    : currentStep > item.step
                    ? 'bg-green-600/20 text-green-400'
                    : 'text-slate-400'
                }`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  currentStep > item.step ? 'bg-green-500 text-white' : 'bg-slate-600 text-slate-300'
                }`}>
                  {currentStep > item.step ? '✓' : item.step}
                </div>
                <span className="text-sm font-semibold">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-700 pt-6">
            <p className="font-semibold mb-2">💡 Takes about 2 minutes</p>
            <p>No credit card required for your 14-day trial.</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <div className="w-full max-w-2xl">
            {currentStep === 1 && (
              <StepEmailVerification
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 2 && (
              <StepClubInfo
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 3 && (
              <StepComplete data={data as OnboardingData} onComplete={completeOnboarding} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
