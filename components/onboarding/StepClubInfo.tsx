'use client';

import { useState } from 'react';
import { OnboardingData } from '../OnboardingFlow';

interface Props {
  data: Partial<OnboardingData>;
  onUpdate: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

const SPORTS = [
  { id: 'pickleball', label: 'Pickleball' },
  { id: 'padel', label: 'Padel' },
  { id: 'both', label: 'Both' },
] as const;

const COUNTRIES = [
  'United States', 'Canada', 'United Kingdom', 'Spain', 'Sweden',
  'Australia', 'France', 'Germany', 'Netherlands', 'Mexico',
  'Argentina', 'Brazil', 'UAE', 'Other',
];

const TIMEZONES = [
  { label: 'Eastern Time (ET)', value: 'America/New_York' },
  { label: 'Central Time (CT)', value: 'America/Chicago' },
  { label: 'Mountain Time (MT)', value: 'America/Denver' },
  { label: 'Pacific Time (PT)', value: 'America/Los_Angeles' },
  { label: 'Alaska (AKT)', value: 'America/Anchorage' },
  { label: 'Hawaii (HST)', value: 'Pacific/Honolulu' },
  { label: 'Toronto / Ottawa (ET)', value: 'America/Toronto' },
  { label: 'Vancouver (PT)', value: 'America/Vancouver' },
  { label: 'London (GMT/BST)', value: 'Europe/London' },
  { label: 'Madrid / Barcelona (CET)', value: 'Europe/Madrid' },
  { label: 'Stockholm (CET)', value: 'Europe/Stockholm' },
  { label: 'Paris / Amsterdam (CET)', value: 'Europe/Paris' },
  { label: 'Berlin / Frankfurt (CET)', value: 'Europe/Berlin' },
  { label: 'Sydney (AEST)', value: 'Australia/Sydney' },
  { label: 'Melbourne (AEST)', value: 'Australia/Melbourne' },
  { label: 'Buenos Aires (ART)', value: 'America/Argentina/Buenos_Aires' },
  { label: 'São Paulo (BRT)', value: 'America/Sao_Paulo' },
  { label: 'Mexico City (CST)', value: 'America/Mexico_City' },
  { label: 'Dubai (GST)', value: 'Asia/Dubai' },
];

export default function StepClubInfo({ data, onUpdate, onNext, onPrevious }: Props) {
  const [city, setCity] = useState(data.city || '');
  const [country, setCountry] = useState(data.country || 'United States');
  const [timezone, setTimezone] = useState(data.timezone || 'America/New_York');
  const [totalCourts, setTotalCourts] = useState(data.totalCourts?.toString() || '');
  const [sport, setSport] = useState<string>(data.sport || 'pickleball');

  const handleContinue = () => {
    if (!city || !totalCourts) return;
    onUpdate({ city, country, timezone, totalCourts: parseInt(totalCourts), sport });
    onNext();
  };

  const isValid = city && totalCourts && parseInt(totalCourts) > 0;

  return (
    <div className="space-y-6 max-w-md">
      <div>
        <h2 className="text-3xl font-bold text-white mb-2">Club Information</h2>
        <p className="text-slate-400">Tell us about your facility</p>
      </div>

      <div className="space-y-4">
        {/* Sport type */}
        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">Sport</label>
          <div className="flex gap-2">
            {SPORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSport(s.id)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold border transition ${
                  sport === s.id
                    ? 'border-blue-500 bg-blue-500/15 text-blue-300'
                    : 'border-slate-600 bg-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Miami"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">Country</label>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white focus:border-blue-500 outline-none transition"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">Timezone</label>
          <select
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white focus:border-blue-500 outline-none transition"
          >
            {TIMEZONES.map((tz) => (
              <option key={tz.value} value={tz.value}>{tz.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-300 mb-2">Total Courts</label>
          <input
            type="number"
            value={totalCourts}
            onChange={(e) => setTotalCourts(e.target.value)}
            placeholder="4"
            min="1"
            className="w-full px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 text-white placeholder-slate-500 focus:border-blue-500 outline-none transition"
          />
        </div>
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
          disabled={!isValid}
          className="flex-1 px-4 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition font-semibold"
        >
          Continue →
        </button>
      </div>
    </div>
  );
}
