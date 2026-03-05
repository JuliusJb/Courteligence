import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// Normalise a raw booking type string to a Prisma enum value
function normaliseBookingType(raw: string | undefined): string {
  if (!raw) return 'open_play';
  const s = raw.toLowerCase().replace(/[\s\-]/g, '_');
  const valid = ['open_play', 'league', 'lesson', 'clinic', 'private_lesson', 'tournament', 'court_rental', 'membership'];
  return valid.includes(s) ? s : 'open_play';
}

function normaliseMemberStatus(raw: string | undefined): 'member' | 'non_member' | 'dropin' {
  if (!raw) return 'non_member';
  const s = raw.toLowerCase();
  if (s.includes('member') && !s.includes('non') && !s.includes('drop')) return 'member';
  if (s.includes('drop') || s.includes('walk')) return 'dropin';
  return 'non_member';
}

function parseDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const d = new Date(raw);
  return isNaN(d.getTime()) ? null : d;
}

function getField(row: Record<string, string>, mapping: Record<string, string>, canonical: string): string {
  const header = mapping[canonical];
  return header ? (row[header] ?? '') : '';
}

export async function POST(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id: clubId } = await props.params;

  try {
    const body = await request.json() as {
      rows: Record<string, string>[];
      mapping: Record<string, string>;
      type: 'players' | 'bookings';
    };

    const { rows, mapping, type } = body;

    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ message: 'No data rows provided' }, { status: 400 });
    }

    let importedCount = 0;

    if (type === 'players') {
      for (const row of rows) {
        try {
          const email = getField(row, mapping, 'email').trim().toLowerCase() || undefined;
          let firstName = getField(row, mapping, 'first_name').trim();
          let lastName = getField(row, mapping, 'last_name').trim();

          // Handle combined name column
          if (!firstName || !lastName) {
            const fullName = (row['name'] ?? row['full_name'] ?? '').trim();
            if (fullName) {
              const parts = fullName.split(/\s+/);
              firstName = firstName || parts[0] || 'Unknown';
              lastName = lastName || parts.slice(1).join(' ');
            }
          }
          firstName = firstName || 'Unknown';

          const skillRatingRaw = getField(row, mapping, 'skill_rating');
          const skillRating = skillRatingRaw ? parseFloat(skillRatingRaw) || null : null;
          const memberStatus = normaliseMemberStatus(getField(row, mapping, 'member_status'));
          const phone = getField(row, mapping, 'phone').trim() || null;

          if (email) {
            await prisma.player.upsert({
              where: { clubId_email: { clubId, email } },
              create: {
                clubId,
                firstName,
                lastName,
                email,
                phone,
                skillRating,
                memberStatus,
                sourceSystem: 'csv_import',
              },
              update: { firstName, lastName, phone, skillRating, memberStatus },
            });
          } else {
            await prisma.player.create({
              data: {
                clubId,
                firstName,
                lastName,
                phone,
                skillRating,
                memberStatus,
                sourceSystem: 'csv_import',
              },
            });
          }
          importedCount++;
        } catch {
          // skip bad rows
        }
      }
    } else if (type === 'bookings') {
      for (const row of rows) {
        try {
          const startAt = parseDate(getField(row, mapping, 'start_at'));
          if (!startAt) continue; // startAt required

          const endAtRaw = parseDate(getField(row, mapping, 'end_at'));
          const endAt = endAtRaw ?? new Date(startAt.getTime() + 60 * 60 * 1000); // default +1h

          const bookingType = normaliseBookingType(getField(row, mapping, 'booking_type'));
          const price = parseFloat(getField(row, mapping, 'price')) || 0;
          const isPrimeTime = getField(row, mapping, 'is_prime_time').toLowerCase() === 'true';
          const programName = getField(row, mapping, 'program_name').trim() || null;
          const courtNumber = getField(row, mapping, 'court_number').trim() || null;
          const capacity = parseInt(getField(row, mapping, 'capacity')) || null;
          const enrolled = parseInt(getField(row, mapping, 'enrolled')) || null;
          const waitlist = parseInt(getField(row, mapping, 'waitlist')) || null;

          // Optionally link to player by email
          let playerId: string | undefined;
          const playerEmail = getField(row, mapping, 'player_email').trim().toLowerCase();
          if (playerEmail) {
            const player = await prisma.player.findUnique({ where: { clubId_email: { clubId, email: playerEmail } } });
            playerId = player?.id;
          }

          await prisma.booking.create({
            data: {
              clubId,
              bookingType: bookingType as any,
              startAt,
              endAt,
              price,
              revenueEstimate: price,
              isPrimeTime,
              programName,
              courtNumber,
              capacity,
              enrolled,
              waitlist,
              playerId,
              sourceSystem: 'csv_import',
            },
          });
          importedCount++;
        } catch {
          // skip bad rows
        }
      }
    }

    return NextResponse.json({
      success: true,
      importedCount,
      message: `Successfully imported ${importedCount} ${type}`,
    });
  } catch (error) {
    console.error('[POST /api/clubs/[id]/import]', error);
    return NextResponse.json({ message: 'Import failed. Check your database connection.' }, { status: 500 });
  }
}
