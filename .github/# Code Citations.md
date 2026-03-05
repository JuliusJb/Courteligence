# Code Citations

## License: unknown
https://github.com/kakazaro/appmqtt_ui/blob/2d2e9c0b37e3f699e89b621b861f94774c403280/mobile_app/screen/userSetting/registerScreen.js

```
I'll create a complete mock onboarding flow so you can test the full signup experience as a club owner. Let me implement this step by step.

## 1. Create Onboarding Flow Component

Create file: `/Users/juliusjb/Courteligence/components/OnboardingFlow.tsx`

````typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import StepWelcome from './onboarding/StepWelcome';
import StepEmailVerification from './onboarding/StepEmailVerification';
import StepVerifyCode from './onboarding/StepVerifyCode';
import StepClubInfo from './onboarding/StepClubInfo';
import StepSubscription from './onboarding/StepSubscription';
import StepDataImport from './onboarding/StepDataImport';
import StepComplete from './onboarding/StepComplete';

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface OnboardingData {
  email: string;
  clubName: string;
  password: string;
  city: string;
  country: string;
  timezone: string;
  totalCourts: number;
  subscriptionTier: 'starter' | 'professional' | 'enterprise';
  importedPlayers: number;
  importedBookings: number;
}

export function OnboardingFlow() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [data, setData] = useState<Partial<OnboardingData>>({});

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const goToNextStep = () => {
    if (currentStep < 7) {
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
    try {
      const res = await fetch(`/api/clubs/${clubId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboardingComplete: true }),
      });

      if (res.ok) {
        router.push(`/clubs/${clubId}/dashboard`);
      }
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-slate-700">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300"
          style={{ width: `${(currentStep / 7) * 100}%` }}
        />
      </div>

      {/* Content */}
      <div className="flex items-stretch min-h-screen">
        {/* Sidebar Progress */}
        <div className="hidden lg:flex flex-col w-64 bg-slate-800 border-r border-slate-700 p-8">
          <h1 className="text-2xl font-bold text-white mb-12">Courteligence</h1>
          
          <div className="space-y-6 flex-1">
            {[
              { step: 1, label: 'Welcome', icon: '👋' },
              { step: 2, label: 'Email', icon: '📧' },
              { step: 3, label: 'Verify Code', icon: '✓' },
              { step: 4, label: 'Club Info', icon: '🏢' },
              { step: 5, label: 'Subscription', icon: '💳' },
              { step: 6, label: 'Import Data', icon: '📥' },
              { step: 7, label: 'Complete', icon: '🎉' },
            ].map((item) => (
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
                <span className="text-lg">{item.icon}</span>
                <div>
                  <div className="text-sm font-semibold">Step {item.step}</div>
                  <div className="text-xs opacity-75">{item.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-700 pt-6">
            <p className="font-semibold mb-2">💡 Pro Tip</p>
            <p>You can skip data import and add it later from the dashboard.</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <div className="w-full max-w-2xl">
            {currentStep === 1 && (
              <StepWelcome onNext={goToNextStep} />
            )}
            {currentStep === 2 && (
              <StepEmailVerification
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 3 && (
              <StepVerifyCode
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 4 && (
              <StepClubInfo
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 5 && (
              <StepSubscription
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 6 && (
              <StepDataImport
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 7 && (
              <StepComplete
                data={data as OnboardingData}
                onComplete={completeOnboarding}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
````

## 2. Create Onboarding Step Components

Create directory: `/Users/juliusjb/Courteligence/components/onboarding/`

### Step 1: Welcome

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepWelcome.tsx`

````typescript
'use client';

export default function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="space-y-8 max-w-xl">
      {/* Hero */}
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">Welcome to Courteligence</h1>
        <p className="text-xl text-slate-300">
          The intelligence platform for racquet sports facilities
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-2 gap-4">
        <FeatureCard
          icon="📊"
          title="Real-time Analytics"
          description="Understand your facility metrics instantly"
        />
        <FeatureCard
          icon="💡"
          title="Smart Recommendations"
          description="AI-powered insights to grow revenue"
        />
        <FeatureCard
          icon="👥"
          title="Player Intelligence"
          description="Segment and understand your players"
        />
        <FeatureCard
          icon="📈"
          title="Revenue Optimization"
          description="Maximize bookings and pricing"
        />
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Get Started in 7 Steps</h2>
        <p className="text-blue-100 mb-6">Takes about 15 minutes to set up your account</p>
        <button
          onClick={onNext}
          className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition"
        >
          Create Your Account →
        </button>
      </div>

      {/* Testimonial */}
      <div className="border border-slate-700 rounded-lg p-6">
        <p className="text-slate-300 italic mb-4">
          "Courteligence helped us identify a $50k revenue opportunity from our waitlist in just one month."
        </p>
        <p className="text-slate-400 font-semibold">— Sarah Chen, Club Owner</p>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <div className="text-3xl mb-2">{icon}</div>
      <h3 className="text-white font-semibold mb-1">{title}</h3>
      <p className="text-slate-400 text-sm">{description}</p>
    </div>
  );
}
````

### Step 2: Email Verification

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepEmailVerification.tsx`

````typescript
'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepEmailVerification({ data, onUpdate, onNext, onPrevious }: Props) {
  const [email, setEmail] = useState(data.email || '');
  const [clubName, setClubName] = useState(data.clubName || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!email || !clubName) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, clubName }),
      });

      if (res.ok) {
        onUpdate({ email, clubName });
        onNext();
      } else {
        const errorData = await res.json();
        setError(errorData.error || 'Failed to send verification code');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-md">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Set Up Your Account</h2>
        <p className="text-slate-400">Enter your email and club name to get started</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourclub.com"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            Club Name
          </label>
          <input
            type="text"
            value={clubName}
            onChange={(e) => setClubName(e.target.value)}
            placeholder="Downtown Tennis Club"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>
      </div>

      {error && <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          We'll send a 6-digit verification code to your email. The code expires in 10 minutes.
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
          onClick={handleSendCode}
          disabled={loading}
          className="flex-1 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition font-semibold"
        >
          {loading ? 'Sending...' : 'Send Code →'}
        </button>
      </div>
    </div>
  );
}
````

### Step 3: Verify Code

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepVerifyCode.tsx`

````typescript
'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepVerifyCode({ data, onUpdate, onNext, onPrevious }: Props) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    if (!code || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
```


## License: unknown
https://github.com/kakazaro/appmqtt_ui/blob/2d2e9c0b37e3f699e89b621b861f94774c403280/mobile_app/screen/userSetting/registerScreen.js

```
I'll create a complete mock onboarding flow so you can test the full signup experience as a club owner. Let me implement this step by step.

## 1. Create Onboarding Flow Component

Create file: `/Users/juliusjb/Courteligence/components/OnboardingFlow.tsx`

````typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import StepWelcome from './onboarding/StepWelcome';
import StepEmailVerification from './onboarding/StepEmailVerification';
import StepVerifyCode from './onboarding/StepVerifyCode';
import StepClubInfo from './onboarding/StepClubInfo';
import StepSubscription from './onboarding/StepSubscription';
import StepDataImport from './onboarding/StepDataImport';
import StepComplete from './onboarding/StepComplete';

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface OnboardingData {
  email: string;
  clubName: string;
  password: string;
  city: string;
  country: string;
  timezone: string;
  totalCourts: number;
  subscriptionTier: 'starter' | 'professional' | 'enterprise';
  importedPlayers: number;
  importedBookings: number;
}

export function OnboardingFlow() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<OnboardingStep>(1);
  const [data, setData] = useState<Partial<OnboardingData>>({});

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const goToNextStep = () => {
    if (currentStep < 7) {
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
    try {
      const res = await fetch(`/api/clubs/${clubId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onboardingComplete: true }),
      });

      if (res.ok) {
        router.push(`/clubs/${clubId}/dashboard`);
      }
    } catch (error) {
      console.error('Failed to complete onboarding:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-slate-700">
        <div
          className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300"
          style={{ width: `${(currentStep / 7) * 100}%` }}
        />
      </div>

      {/* Content */}
      <div className="flex items-stretch min-h-screen">
        {/* Sidebar Progress */}
        <div className="hidden lg:flex flex-col w-64 bg-slate-800 border-r border-slate-700 p-8">
          <h1 className="text-2xl font-bold text-white mb-12">Courteligence</h1>
          
          <div className="space-y-6 flex-1">
            {[
              { step: 1, label: 'Welcome', icon: '👋' },
              { step: 2, label: 'Email', icon: '📧' },
              { step: 3, label: 'Verify Code', icon: '✓' },
              { step: 4, label: 'Club Info', icon: '🏢' },
              { step: 5, label: 'Subscription', icon: '💳' },
              { step: 6, label: 'Import Data', icon: '📥' },
              { step: 7, label: 'Complete', icon: '🎉' },
            ].map((item) => (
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
                <span className="text-lg">{item.icon}</span>
                <div>
                  <div className="text-sm font-semibold">Step {item.step}</div>
                  <div className="text-xs opacity-75">{item.label}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-700 pt-6">
            <p className="font-semibold mb-2">💡 Pro Tip</p>
            <p>You can skip data import and add it later from the dashboard.</p>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <div className="w-full max-w-2xl">
            {currentStep === 1 && (
              <StepWelcome onNext={goToNextStep} />
            )}
            {currentStep === 2 && (
              <StepEmailVerification
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 3 && (
              <StepVerifyCode
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 4 && (
              <StepClubInfo
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 5 && (
              <StepSubscription
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 6 && (
              <StepDataImport
                data={data}
                onUpdate={updateData}
                onNext={goToNextStep}
                onPrevious={goToPreviousStep}
              />
            )}
            {currentStep === 7 && (
              <StepComplete
                data={data as OnboardingData}
                onComplete={completeOnboarding}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
````

## 2. Create Onboarding Step Components

Create directory: `/Users/juliusjb/Courteligence/components/onboarding/`

### Step 1: Welcome

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepWelcome.tsx`

````typescript
'use client';

export default function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="space-y-8 max-w-xl">
      {/* Hero */}
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">Welcome to Courteligence</h1>
        <p className="text-xl text-slate-300">
          The intelligence platform for racquet sports facilities
        </p>
      </div>

      {/* Features */}
      <div className="grid grid-cols-2 gap-4">
        <FeatureCard
          icon="📊"
          title="Real-time Analytics"
          description="Understand your facility metrics instantly"
        />
        <FeatureCard
          icon="💡"
          title="Smart Recommendations"
          description="AI-powered insights to grow revenue"
        />
        <FeatureCard
          icon="👥"
          title="Player Intelligence"
          description="Segment and understand your players"
        />
        <FeatureCard
          icon="📈"
          title="Revenue Optimization"
          description="Maximize bookings and pricing"
        />
      </div>

      {/* CTA */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Get Started in 7 Steps</h2>
        <p className="text-blue-100 mb-6">Takes about 15 minutes to set up your account</p>
        <button
          onClick={onNext}
          className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition"
        >
          Create Your Account →
        </button>
      </div>

      {/* Testimonial */}
      <div className="border border-slate-700 rounded-lg p-6">
        <p className="text-slate-300 italic mb-4">
          "Courteligence helped us identify a $50k revenue opportunity from our waitlist in just one month."
        </p>
        <p className="text-slate-400 font-semibold">— Sarah Chen, Club Owner</p>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-slate-800 rounded-lg p-4 border border-slate-700">
      <div className="text-3xl mb-2">{icon}</div>
      <h3 className="text-white font-semibold mb-1">{title}</h3>
      <p className="text-slate-400 text-sm">{description}</p>
    </div>
  );
}
````

### Step 2: Email Verification

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepEmailVerification.tsx`

````typescript
'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepEmailVerification({ data, onUpdate, onNext, onPrevious }: Props) {
  const [email, setEmail] = useState(data.email || '');
  const [clubName, setClubName] = useState(data.clubName || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async () => {
    if (!email || !clubName) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/send-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, clubName }),
      });

      if (res.ok) {
        onUpdate({ email, clubName });
        onNext();
      } else {
        const errorData = await res.json();
        setError(errorData.error || 'Failed to send verification code');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-md">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Set Up Your Account</h2>
        <p className="text-slate-400">Enter your email and club name to get started</p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@yourclub.com"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">
            Club Name
          </label>
          <input
            type="text"
            value={clubName}
            onChange={(e) => setClubName(e.target.value)}
            placeholder="Downtown Tennis Club"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>
      </div>

      {error && <div className="bg-red-500/20 border border-red-500 text-red-300 px-4 py-3 rounded-lg text-sm">{error}</div>}

      <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
        <p className="text-sm text-blue-300">
          We'll send a 6-digit verification code to your email. The code expires in 10 minutes.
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
          onClick={handleSendCode}
          disabled={loading}
          className="flex-1 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition font-semibold"
        >
          {loading ? 'Sending...' : 'Send Code →'}
        </button>
      </div>
    </div>
  );
}
````

### Step 3: Verify Code

Create file: `/Users/juliusjb/Courteligence/components/onboarding/StepVerifyCode.tsx`

````typescript
'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function StepVerifyCode({ data, onUpdate, onNext, onPrevious }: Props) {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    if (!code || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }
```

