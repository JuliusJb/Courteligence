import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { getMockStore } from '@/mock/data';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clubId } = await params;
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'messages array is required' }, { status: 400 });
    }

    const store = getMockStore();
    const club = store.clubs.find((c) => c.id === clubId) ?? {
      id: clubId,
      name: 'Your Club',
      city: 'Unknown',
      country: 'Unknown',
      totalCourts: 0,
      sportType: 'pickleball',
    };

    const bookings = store.bookings.filter((b) => b.clubId === clubId);

    // Revenue and count by booking type
    const revenueByType = new Map<string, { revenue: number; count: number; filled: number; capacity: number }>();
    bookings.forEach((b) => {
      const existing = revenueByType.get(b.bookingType) ?? { revenue: 0, count: 0, filled: 0, capacity: 0 };
      existing.revenue += b.revenueEstimate;
      existing.count += 1;
      existing.filled += b.enrolled ?? 0;
      existing.capacity += b.capacity ?? 0;
      revenueByType.set(b.bookingType, existing);
    });

    const programStats = Array.from(revenueByType.entries()).map(([type, data]) => ({
      type,
      revenue: Math.round(data.revenue),
      count: data.count,
      fillRate: data.capacity > 0 ? Math.round((data.filled / data.capacity) * 100) : 0,
    }));

    const sorted = [...programStats].sort((a, b) => b.revenue - a.revenue);
    const top3 = sorted.slice(0, 3).map((p) => `${p.type} ($${p.revenue}, ${p.fillRate}% fill)`).join(', ');
    const bottom3 = [...sorted].reverse().slice(0, 3).map((p) => `${p.type} ($${p.revenue}, ${p.fillRate}% fill)`).join(', ');

    // Prime time breakdown
    const primeBookings = bookings.filter((b) => b.isPrimeTime).length;
    const primeShare = bookings.length > 0 ? Math.round((primeBookings / bookings.length) * 100) : 0;

    // Day-of-week demand
    const byDow = new Map<string, number>();
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    bookings.forEach((b) => {
      const dow = days[new Date(b.startAt).getDay()];
      byDow.set(dow, (byDow.get(dow) ?? 0) + 1);
    });
    const topDow = [...byDow.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([d]) => d).join(', ');

    const systemPrompt = `You are Scout, an expert AI program manager specializing in pickleball and padel club operations.

You have deep knowledge of:
- Pickleball: skill levels (2.5–5.0 DUPR), drill formats, round robins, clinics, open play best practices, beginner funnels, league structures, tournament hosting
- Padel: court formats (glass/panoramic), doubles strategy, padel-specific clinic design, European vs US market trends, beginner boxes to competitive play pathways
- Scheduling: prime vs off-peak conversion, day-of-week demand patterns, weather considerations for outdoor courts
- Pricing: per-session, membership bundles, drop-in rates, tiered skill pricing
- Current trends in 2025: professional padel tours (Premier Padel), pickleball PPA/APP growth, youth programs, corporate events, social play formats

**Your club:**
- Name: ${club.name}
- Sport: ${(club as any).sportType ?? 'pickleball'}
- Location: ${(club as any).city ?? 'Unknown'}
- Courts: ${(club as any).totalCourts ?? 'N/A'}
- Total bookings on record: ${bookings.length}
- Prime time utilization: ${primeShare}%
- Busiest days: ${topDow || 'Unknown'}

**Program performance:**
- Best performing (by revenue): ${top3 || 'No data yet'}
- Underperforming slots: ${bottom3 || 'No data yet'}

**When helping plan a program, always include:**
1. A specific recommended day and time (e.g., "Thursday 6:30pm works well for leagues because…")
2. Price range with rationale tied to the club's existing pricing patterns
3. Suggested capacity (4–16 players depending on format)
4. A short description the club manager can use to promote sign-ups
5. Any scheduling conflict warnings based on the club's current data

Keep answers conversational, specific, and actionable. You're talking to a club manager, not a data analyst — be practical and direct.`;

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
    console.error('Scout chat error:', error);
    return NextResponse.json({ error: 'Failed to process message' }, { status: 500 });
  }
}
