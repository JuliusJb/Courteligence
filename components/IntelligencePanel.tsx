'use client';

import { useEffect, useState } from 'react';
import { WaitlistInsight, Recommendation } from '@/lib/intelligence/waitlist-analyzer';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

interface IntelligencePanelProps {
  clubId: string;
}

interface DetailedProgram extends WaitlistInsight {
  recommendations: Recommendation[];
}

export default function IntelligencePanel({ clubId }: IntelligencePanelProps) {
  const [insights, setInsights] = useState<WaitlistInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProgram, setSelectedProgram] = useState<DetailedProgram | null>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    const fetchWaitlistData = async () => {
      try {
        const response = await fetch(`/api/clubs/${clubId}/intelligence?type=waitlist`);
        const data = await response.json();
        if (data.success) {
          setInsights(data.insights);
        }
      } catch (error) {
        console.error('Failed to fetch waitlist insights:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchWaitlistData();
  }, [clubId]);

  const handleProgramClick = (program: WaitlistInsight) => {
    setSelectedProgram(program as DetailedProgram);
    setShowModal(true);
  };

  const totalWaitlisted = insights.reduce((sum, p) => sum + p.waitlistCount, 0);
  const totalRevenueOpportunity = insights.reduce((sum, p) => sum + p.revenueOpportunity, 0);
  const criticalPrograms = insights.filter((p) => p.urgencyLevel === 'critical').length;

  const urgencyColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-950 border-red-700';
      case 'high':
        return 'bg-amber-950 border-amber-700';
      case 'medium':
        return 'bg-slate-800 border-slate-700';
      default:
        return 'bg-slate-900 border-slate-700';
    }
  };

  const urgencyBadgeColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-600 text-white';
      case 'high':
        return 'bg-amber-600 text-white';
      case 'medium':
        return 'bg-slate-600 text-white';
      default:
        return 'bg-slate-700 text-slate-300';
    }
  };

  if (loading) {
    return (
      <Card className="p-8">
        <div className="flex items-center justify-center">
          <div className="text-slate-400">Loading waitlist intelligence...</div>
        </div>
      </Card>
    );
  }

  if (insights.length === 0) {
    return (
      <Card className="p-8">
        <div className="flex items-center justify-center">
          <div className="text-slate-400">No waitlist data available</div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-6">
        {/* Summary KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 border-slate-700">
            <div className="text-slate-400 text-sm font-medium">Waitlisted Players</div>
            <div className="text-3xl font-bold mt-2 text-white">{totalWaitlisted}</div>
            <div className="text-slate-500 text-xs mt-1">Across {insights.length} programs</div>
          </Card>

          <Card className="p-4 border-slate-700">
            <div className="text-slate-400 text-sm font-medium">Revenue Opportunity</div>
            <div className="text-3xl font-bold mt-2 text-green-400">
              ${totalRevenueOpportunity.toFixed(0)}
            </div>
            <div className="text-slate-500 text-xs mt-1">Potential monthly revenue</div>
          </Card>

          <Card className="p-4 border-slate-700">
            <div className="text-slate-400 text-sm font-medium">Critical Programs</div>
            <div className="text-3xl font-bold mt-2 text-red-400">{criticalPrograms}</div>
            <div className="text-slate-500 text-xs mt-1">Urgent action needed</div>
          </Card>

          <Card className="p-4 border-slate-700">
            <div className="text-slate-400 text-sm font-medium">Avg Fill Rate</div>
            <div className="text-3xl font-bold mt-2 text-cyan-400">
              {(insights.reduce((sum, p) => sum + p.fillRate, 0) / insights.length).toFixed(0)}%
            </div>
            <div className="text-slate-500 text-xs mt-1">Across all programs</div>
          </Card>
        </div>

        {/* Program Cards */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-white">Programs by Revenue Opportunity</h3>
          {insights.map((program) => (
            <div
              key={program.programId}
              onClick={() => handleProgramClick(program)}
              className={`border rounded-lg p-4 cursor-pointer transition-all hover:shadow-lg hover:border-slate-500 ${urgencyColor(program.urgencyLevel)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h4 className="text-base font-semibold text-white">{program.programName}</h4>
                    <Badge className={urgencyBadgeColor(program.urgencyLevel)}>
                      {program.urgencyLevel.toUpperCase()}
                    </Badge>
                  </div>

                  <div className="text-xs text-slate-400 mt-1">{program.bookingType}</div>

                  {/* Demand Gauge */}
                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Demand Score</span>
                      <span className="text-slate-300 font-medium">
                        {program.highDemandScore.toFixed(0)}/100
                      </span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${
                          program.highDemandScore > 80
                            ? 'bg-red-500'
                            : program.highDemandScore > 60
                              ? 'bg-amber-500'
                              : 'bg-cyan-500'
                        }`}
                        style={{ width: `${Math.min(100, program.highDemandScore)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="text-right ml-4">
                  <div className="text-lg font-bold text-green-400">
                    ${program.revenueOpportunity.toFixed(0)}
                  </div>
                  <div className="text-xs text-slate-400">revenue opportunity</div>

                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Waitlist:</span>
                      <span className="text-red-400 font-medium">{program.waitlistCount}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-slate-400">Fill Rate:</span>
                      <span className="text-cyan-400 font-medium">{program.fillRate.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed View Modal */}
      {selectedProgram && (
        <Modal open={showModal} onClose={() => setShowModal(false)} title={selectedProgram.programName}>
          <div className="space-y-6 max-h-96 overflow-y-auto">
            {/* Program Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-slate-800 rounded p-3">
                <div className="text-xs text-slate-400">Waitlist</div>
                <div className="text-2xl font-bold text-red-400">
                  {selectedProgram.waitlistCount}
                </div>
              </div>
              <div className="bg-slate-800 rounded p-3">
                <div className="text-xs text-slate-400">Fill Rate</div>
                <div className="text-2xl font-bold text-cyan-400">
                  {selectedProgram.fillRate.toFixed(0)}%
                </div>
              </div>
              <div className="bg-slate-800 rounded p-3">
                <div className="text-xs text-slate-400">Capacity</div>
                <div className="text-2xl font-bold text-white">
                  {selectedProgram.currentEnrolled}/{selectedProgram.totalCapacity}
                </div>
              </div>
            </div>

            {/* Recommendations */}
            <div>
              <h4 className="font-semibold text-white mb-3 text-sm">Top Recommendations</h4>
              {selectedProgram.recommendations.slice(0, 3).map((rec, idx) => (
                <div key={rec.id} className="bg-slate-800 rounded p-3 mb-2">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="font-medium text-white text-sm">{rec.title}</div>
                      <div className="text-xs text-slate-400 mt-1">{rec.description}</div>
                    </div>
                    <div className="text-right ml-2">
                      <div className="text-green-400 font-bold text-sm">
                        ${rec.estimatedRevenueImpact.toFixed(0)}
                      </div>
                      <div className="text-xs text-slate-500">revenue impact</div>
                    </div>
                  </div>

                  {/* Action Steps (collapsed) */}
                  <div className="border-t border-slate-700 pt-2 mt-2">
                    <div className="text-xs font-medium text-slate-300 mb-2">Action Steps:</div>
                    <ul className="text-xs text-slate-400 space-y-1">
                      {rec.actionSteps.slice(0, 2).map((step, stepIdx) => (
                        <li key={stepIdx} className="flex gap-2">
                          <span>•</span>
                          <span>{step}</span>
                        </li>
                      ))}
                      {rec.actionSteps.length > 2 && (
                        <li className="text-slate-500 italic">+ {rec.actionSteps.length - 2} more steps</li>
                      )}
                    </ul>
                  </div>

                  <div className="flex gap-2 mt-2 text-xs">
                    <Badge className="bg-slate-700 text-slate-300">
                      {rec.implementationDifficulty}
                    </Badge>
                    <Badge className="bg-slate-700 text-slate-300">
                      {rec.timelineWeeks} weeks
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowModal(false)}
              className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-medium py-2 rounded transition-colors"
            >
              Close
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
