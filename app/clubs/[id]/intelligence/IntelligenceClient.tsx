'use client';

import IntelligencePanel from '@/components/IntelligencePanel';

interface IntelligenceClientProps {
  clubId: string;
}

export default function IntelligenceClient({ clubId }: IntelligenceClientProps) {
  if (!clubId) {
    return (
      <div className="p-8">
        <div className="bg-red-950 border border-red-700 rounded p-4 text-red-200">
          Club ID not found
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Waitlist Intelligence</h1>
        <p className="text-slate-400 mt-2">
          Analyze waitlist demand, discover revenue opportunities, and optimize your programming
        </p>
      </div>

      {/* Main Intelligence Panel */}
      <IntelligencePanel clubId={clubId} />

      {/* How It Works Section */}
      <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 mt-8">
        <h3 className="text-lg font-semibold text-white mb-4">How Waitlist Intelligence Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold text-sm">
                1
              </div>
              <h4 className="text-white font-medium">Analyze</h4>
            </div>
            <p className="text-slate-400 text-sm">
              We examine all waitlisted players, demand patterns, and fill rates across your programs to identify opportunities.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold text-sm">
                2
              </div>
              <h4 className="text-white font-medium">Recommend</h4>
            </div>
            <p className="text-slate-400 text-sm">
              We generate actionable recommendations ranked by revenue impact: price optimization, schedule expansion, VIP tiers, referral programs, and alternatives.
            </p>
          </div>

          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-full bg-cyan-600 text-white flex items-center justify-center font-bold text-sm">
                3
              </div>
              <h4 className="text-white font-medium">Execute (Coming Soon)</h4>
            </div>
            <p className="text-slate-400 text-sm">
              Enable automation rules to adjust pricing, capacity, and schedules based on real-time demand signals.
            </p>
          </div>
        </div>
      </div>

      {/* Tips Section */}
      <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Tips for Success</h3>
        <ul className="space-y-2 text-slate-300 text-sm">
          <li className="flex gap-3">
            <span className="text-cyan-400 font-bold">→</span>
            <span>
              <strong>Priority:</strong> Focus on &quot;Critical&quot; and &quot;High&quot; urgency programs first
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-cyan-400 font-bold">→</span>
            <span>
              <strong>Revenue:</strong> Implement the recommendation with highest estimated revenue impact
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-cyan-400 font-bold">→</span>
            <span>
              <strong>Timing:</strong> Start with &quot;Easy&quot; implementations (price changes, referral programs)
            </span>
          </li>
          <li className="flex gap-3">
            <span className="text-cyan-400 font-bold">→</span>
            <span>
              <strong>Segmentation:</strong> Consider player loyalty when implementing price increases
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
