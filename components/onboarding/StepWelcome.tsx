'use client';

export default function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="space-y-8 max-w-xl">
      <div className="text-center">
        <h1 className="text-5xl font-bold text-white mb-4">Welcome to Courteligence</h1>
        <p className="text-xl text-slate-300">The intelligence platform for racquet sports facilities</p>
      </div>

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

      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold text-white mb-2">Get Started in 5 Steps</h2>
        <p className="text-blue-100 mb-6">Takes about 5 minutes to set up your account</p>
        <button
          onClick={onNext}
          className="bg-white text-blue-600 px-8 py-3 rounded-lg font-semibold hover:bg-blue-50 transition"
        >
          Create Your Account →
        </button>
      </div>

      <div className="border border-slate-700 rounded-lg p-6">
        <p className="text-slate-300 italic mb-4">
          &quot;Courteligence helped us identify a $50k revenue opportunity from our waitlist in just one month.&quot;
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
