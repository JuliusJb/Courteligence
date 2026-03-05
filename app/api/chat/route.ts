import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getMockStore } from '@/mock/data';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(request: NextRequest) {
  try {
    const { messages, clubId } = await request.json();

    if (!clubId) {
      return NextResponse.json({ error: 'clubId is required' }, { status: 400 });
    }

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
    }

    // Pull club context from mock store
    const store = getMockStore();
    const club = store.clubs.find((c) => c.id === clubId) ?? {
      id: clubId,
      name: 'Your Club',
      city: 'Unknown',
      country: 'Unknown',
      totalCourts: 0,
      sportType: 'pickleball',
    };

    const players = store.players.filter((p) => p.clubId === clubId);
    const bookings = store.bookings.filter((b) => b.clubId === clubId);

    // Player breakdown
    const members = players.filter((p) => p.memberStatus === 'member').length;
    const dropIns = players.filter((p) => p.memberStatus === 'dropin').length;
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // At-risk: players with no booking in 30+ days
    const activePlayerIds = new Set(
      bookings
        .filter((b) => new Date(b.startAt) >= thirtyDaysAgo)
        .map((b) => b.playerId)
        .filter(Boolean)
    );
    const atRisk = players.filter((p) => !activePlayerIds.has(p.id)).length;

    // Top 5 players by LTV
    const ltvMap = new Map<string, number>();
    bookings.forEach((b) => {
      if (b.playerId) {
        ltvMap.set(b.playerId, (ltvMap.get(b.playerId) ?? 0) + b.revenueEstimate);
      }
    });
    const top5 = Array.from(ltvMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, ltv]) => {
        const p = players.find((pl) => pl.id === id);
        return p ? `${p.firstName} ${p.lastName} ($${ltv.toFixed(0)})` : `Player (${id.slice(0, 6)}) ($${ltv.toFixed(0)})`;
      });

    // Booking performance (last 7 days)
    const recentBookings = bookings.filter((b) => new Date(b.startAt) >= sevenDaysAgo);
    const revenueByType = new Map<string, number>();
    recentBookings.forEach((b) => {
      revenueByType.set(b.bookingType, (revenueByType.get(b.bookingType) ?? 0) + b.revenueEstimate);
    });
    const top3Programs = Array.from(revenueByType.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([type, rev]) => `${type} ($${rev.toFixed(0)})`);

    const primeCount = recentBookings.filter((b) => b.isPrimeTime).length;
    const primeShare = recentBookings.length > 0 ? Math.round((primeCount / recentBookings.length) * 100) : 0;

    const attendance = store.attendance.filter((a) => a.clubId === clubId);
    const noShows = attendance.filter((a) => a.status === 'absent').length;
    const noShowRate = attendance.length > 0 ? Math.round((noShows / attendance.length) * 100) : 0;

    const systemPrompt = `You are Ace, the AI club manager for ${club.name} in ${(club as any).city ?? 'your city'}. You speak like a sharp, experienced club director — direct, insightful, and genuinely helpful. You know this club inside and out.

**Club Overview:**
- Name: ${club.name}
- Sport: ${(club as any).sportType ?? 'pickleball'}
- Courts: ${(club as any).totalCourts ?? 'N/A'}

**Your Players (${players.length} total):**
- Members: ${members}
- Drop-ins: ${dropIns}
- At-risk (no visit in 30+ days): ${atRisk}
- Top 5 by lifetime value: ${top5.length > 0 ? top5.join(', ') : 'No data yet'}

**This Week's Performance:**
- Bookings: ${recentBookings.length}
- Top programs by revenue: ${top3Programs.length > 0 ? top3Programs.join(', ') : 'No data yet'}
- Prime time utilization: ${primeShare}%
- No-show rate: ${noShowRate}%

**What you can do:**
- Answer any question about the club's players, bookings, or revenue
- Flag retention risks and opportunities
- Suggest specific actions to grow revenue or fill capacity
- Explain any metric in plain English

Keep answers concise and actionable. When you spot a risk or opportunity in the data, call it out proactively.`;

    const claudeMessages: Anthropic.MessageParam[] = messages.map((msg: ChatMessage) => ({
      role: msg.role,
      content: msg.content,
    }));

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: claudeMessages,
    });

    return NextResponse.json({ message: response.content[0].type === 'text' ? response.content[0].text : '' });
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { error: 'Failed to process chat message' },
      { status: 500 }
    );
  }
}
