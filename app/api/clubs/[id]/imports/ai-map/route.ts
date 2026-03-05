import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export interface AiMappingResult {
  detectedType: 'players' | 'bookings' | 'mixed' | 'unknown';
  detectedTypeReason: string;
  mapping: Record<string, string>; // canonicalField → csvHeader (or '' if not found)
  confidence: Record<string, 'high' | 'medium' | 'low' | 'none'>;
  notes: string;
  cleaningNotes: string[];
}

// All canonical fields we care about
const PLAYER_FIELDS = [
  'first_name',
  'last_name',
  'email',
  'phone',
  'member_status',
  'skill_rating',
  'joined_at',
];

const BOOKING_FIELDS = [
  'player_email',
  'booking_type',
  'program_name',
  'start_at',
  'end_at',
  'court_number',
  'capacity',
  'enrolled',
  'waitlist',
  'price',
  'status',
  'is_prime_time',
];

const ALL_CANONICAL = [...PLAYER_FIELDS, ...BOOKING_FIELDS];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await params; // unused but required to satisfy Next.js route

  try {
    const { headers, sampleRows } = await request.json() as {
      headers: string[];
      sampleRows: Record<string, string>[];
    };

    if (!headers || !Array.isArray(headers) || headers.length === 0) {
      return NextResponse.json({ error: 'headers array is required' }, { status: 400 });
    }

    // Format sample data for Claude
    const sampleText = sampleRows
      .slice(0, 5)
      .map((row, i) =>
        `Row ${i + 1}: ${headers.map((h) => `${h}="${row[h] ?? ''}"`).join(', ')}`
      )
      .join('\n');

    const prompt = `You are an expert data engineer helping a sports club manager import their CSV data into a club management system.

**The CSV file has these column headers:**
${headers.map((h) => `- "${h}"`).join('\n')}

**Sample data (first ${Math.min(sampleRows.length, 5)} rows):**
${sampleText}

**Your task:**
1. Detect whether this CSV contains player data, booking/session data, or both (mixed)
2. Map each CSV column to the correct canonical field (or leave unmapped if irrelevant)
3. Note any data quality issues you see (date formats, missing required fields, merged name columns, etc.)

**Canonical fields for PLAYERS:**
${PLAYER_FIELDS.map((f) => `- ${f}`).join('\n')}

**Canonical fields for BOOKINGS:**
${BOOKING_FIELDS.map((f) => `- ${f}`).join('\n')}

**Mapping rules:**
- first_name / last_name: if you see a single "name" or "full_name" column, map it to first_name and note that it needs splitting
- email: any column containing email addresses
- member_status: columns like "membership_type", "member_type", "status", "tier" that indicate member vs non-member vs drop-in
- booking_type: columns like "session_type", "activity", "class_type", "category"
- start_at / end_at: any date/time columns for when sessions start/end
- price: any revenue, cost, fee, or amount column
- is_prime_time: rarely explicit — note if you can infer it from time data
- Ignore: row numbers, internal IDs, columns clearly irrelevant to players or bookings

**Respond ONLY with valid JSON in exactly this format:**
{
  "detectedType": "players" | "bookings" | "mixed" | "unknown",
  "detectedTypeReason": "one sentence explaining why",
  "mapping": {
    "first_name": "<csv header or empty string>",
    "last_name": "<csv header or empty string>",
    "email": "<csv header or empty string>",
    "phone": "<csv header or empty string>",
    "member_status": "<csv header or empty string>",
    "skill_rating": "<csv header or empty string>",
    "joined_at": "<csv header or empty string>",
    "player_email": "<csv header or empty string>",
    "booking_type": "<csv header or empty string>",
    "program_name": "<csv header or empty string>",
    "start_at": "<csv header or empty string>",
    "end_at": "<csv header or empty string>",
    "court_number": "<csv header or empty string>",
    "capacity": "<csv header or empty string>",
    "enrolled": "<csv header or empty string>",
    "waitlist": "<csv header or empty string>",
    "price": "<csv header or empty string>",
    "status": "<csv header or empty string>",
    "is_prime_time": "<csv header or empty string>"
  },
  "confidence": {
    "first_name": "high" | "medium" | "low" | "none",
    "last_name": "high" | "medium" | "low" | "none",
    "email": "high" | "medium" | "low" | "none",
    "phone": "high" | "medium" | "low" | "none",
    "member_status": "high" | "medium" | "low" | "none",
    "skill_rating": "high" | "medium" | "low" | "none",
    "joined_at": "high" | "medium" | "low" | "none",
    "player_email": "high" | "medium" | "low" | "none",
    "booking_type": "high" | "medium" | "low" | "none",
    "program_name": "high" | "medium" | "low" | "none",
    "start_at": "high" | "medium" | "low" | "none",
    "end_at": "high" | "medium" | "low" | "none",
    "court_number": "high" | "medium" | "low" | "none",
    "capacity": "high" | "medium" | "low" | "none",
    "enrolled": "high" | "medium" | "low" | "none",
    "waitlist": "high" | "medium" | "low" | "none",
    "price": "high" | "medium" | "low" | "none",
    "status": "high" | "medium" | "low" | "none",
    "is_prime_time": "high" | "medium" | "low" | "none"
  },
  "notes": "overall summary of what this file contains and any caveats",
  "cleaningNotes": [
    "specific data quality issue or transformation needed",
    "another issue"
  ]
}`;

    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '';

    // Extract JSON from the response (Claude may wrap it in ```json ... ```)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: 'AI returned invalid response' }, { status: 500 });
    }

    const result = JSON.parse(jsonMatch[0]) as AiMappingResult;

    // Ensure all canonical fields are present in the mapping
    ALL_CANONICAL.forEach((field) => {
      if (!(field in result.mapping)) result.mapping[field] = '';
      if (!(field in result.confidence)) result.confidence[field] = 'none';
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('[POST /api/clubs/[id]/imports/ai-map]', error);
    return NextResponse.json({ error: 'AI mapping failed' }, { status: 500 });
  }
}
