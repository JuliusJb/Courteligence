import { NextRequest, NextResponse } from 'next/server';

const CSV_TEMPLATES = {
  players: `name,email,phone
John Doe,john@example.com,555-0101
Jane Smith,jane@example.com,555-0102
Bob Johnson,bob@example.com,555-0103`,
  bookings: `player_name,player_email,date,time,duration_hours,booking_type,price
John Doe,john@example.com,2024-01-15,18:00,1.5,lesson,60
Jane Smith,jane@example.com,2024-01-16,09:00,2,open_play,20
Bob Johnson,bob@example.com,2024-01-17,19:30,1,league,45`,
};

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { type = 'players' } = Object.fromEntries(request.nextUrl.searchParams);

  const template = CSV_TEMPLATES[type as keyof typeof CSV_TEMPLATES] || CSV_TEMPLATES.players;

  const headers = new Headers();
  headers.set('Content-Type', 'text/csv');
  headers.set('Content-Disposition', `attachment; filename="${type}-template.csv"`);

  return new NextResponse(template, {
    status: 200,
    headers,
  });
}
