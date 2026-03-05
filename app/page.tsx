import Link from 'next/link';

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="text-center max-w-2xl w-full">
        <h1 className="text-5xl font-bold text-white mb-3">Courtelligence</h1>
        <p className="text-xl text-slate-400 mb-10">
          B2B intelligence & operations platform for padel & pickleball clubs
        </p>

        <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-8 space-y-4">
          <Link
            href="/onboarding"
            className="block w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-lg font-bold transition"
          >
            Start Free 14-Day Trial
          </Link>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-700" />
            <span className="text-xs text-slate-500 uppercase tracking-widest">or</span>
            <div className="flex-1 h-px bg-slate-700" />
          </div>

          <Link
            href="/login"
            className="block w-full py-4 rounded-xl border border-slate-600 hover:bg-slate-700 text-white text-lg font-semibold transition"
          >
            Sign In
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4 mt-10 text-left">
          <div className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl">
            <div className="text-2xl mb-2">📊</div>
            <h3 className="font-semibold text-white text-sm mb-1">Club Diagnostics</h3>
            <p className="text-slate-400 text-xs">AI-powered health reports on programs, pricing & retention</p>
          </div>
          <div className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl">
            <div className="text-2xl mb-2">🔌</div>
            <h3 className="font-semibold text-white text-sm mb-1">Platform Sync</h3>
            <p className="text-slate-400 text-xs">Connect CourtReserve, Playtomic, PodPlay or upload CSV</p>
          </div>
          <div className="bg-slate-800/40 border border-slate-700/50 p-5 rounded-xl">
            <div className="text-2xl mb-2">📈</div>
            <h3 className="font-semibold text-white text-sm mb-1">Uplift Plans</h3>
            <p className="text-slate-400 text-xs">Actionable recommendations to grow revenue & members</p>
          </div>
        </div>
      </div>
    </div>
  );
}
