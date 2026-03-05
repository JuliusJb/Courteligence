import { validateProgramCsv } from '@/lib/server/expansion';

describe('program import validation', () => {
  it('validates required canonical program columns and parses rows', async () => {
    const csv = [
      'program_name,program_type,day_time,capacity,enrolled,status,price,is_prime_time,repeat_rate,total_bookings,member_percentage,prime_percentage',
      'Beginner Ladder,league,2026-02-01T18:00:00Z,12,10,completed,38,true,0.42,34,0.58,0.74',
    ].join('\n');

    const result = await validateProgramCsv(csv);

    expect(result.errors).toHaveLength(0);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].programName).toBe('Beginner Ladder');
    expect(result.rows[0].fillRate).toBeCloseTo(10 / 12, 2);
  });

  it('returns row-level errors when required columns are missing', async () => {
    const csv = [
      'program_name,program_type,day_time,capacity,enrolled,status,price,is_prime_time,repeat_rate,total_bookings,member_percentage',
      'Prime Clinic,clinic,2026-02-04T19:00:00Z,8,8,completed,44,true,0.55,22,0.61',
    ].join('\n');

    const result = await validateProgramCsv(csv);

    expect(result.rows).toHaveLength(0);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.some((error) => error.field === 'prime_percentage')).toBe(true);
  });
});
