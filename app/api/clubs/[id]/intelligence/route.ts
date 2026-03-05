import { NextRequest, NextResponse } from 'next/server';
import {
  analyzeWaitlist,
  analyzePlayerWaitlistBehavior,
  analyzeProgramDemandPattern,
} from '@/lib/intelligence/waitlist-analyzer';
import { evaluateAutomationRules, suggestAutomationRules } from '@/lib/intelligence/schedule-optimizer';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clubId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type') || 'waitlist';
    const programName = searchParams.get('program');
    const playerId = searchParams.get('playerId');

    switch (type) {
      case 'waitlist': {
        const insights = await analyzeWaitlist(clubId);
        return NextResponse.json({
          success: true,
          insights,
        });
      }

      case 'program_demand': {
        if (!programName) {
          return NextResponse.json(
            { success: false, error: 'program query parameter required' },
            { status: 400 }
          );
        }
        const pattern = await analyzeProgramDemandPattern(clubId, programName);
        return NextResponse.json({
          success: true,
          pattern,
        });
      }

      case 'player_behavior': {
        if (!playerId) {
          return NextResponse.json(
            { success: false, error: 'playerId query parameter required' },
            { status: 400 }
          );
        }
        const behavior = await analyzePlayerWaitlistBehavior(clubId, playerId);
        return NextResponse.json({
          success: true,
          behavior,
        });
      }

      case 'automation_rules': {
        const rules = await suggestAutomationRules(clubId);
        return NextResponse.json({
          success: true,
          rules,
        });
      }

      case 'automation_evaluation': {
        const actions = await evaluateAutomationRules(clubId);
        return NextResponse.json({
          success: true,
          executedActions: actions,
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: `Unknown type: ${type}` },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Intelligence API error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
