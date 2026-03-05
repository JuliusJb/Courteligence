import { toSnapshotType, toSportType } from '@/lib/server/expansion';

describe('snapshot and sport mapping helpers', () => {
  it('maps known values and defaults safely', () => {
    expect(toSnapshotType('monthly')).toBe('monthly');
    expect(toSnapshotType(undefined)).toBe('weekly');

    expect(toSportType('padel')).toBe('padel');
    expect(toSportType(undefined)).toBe('pickleball');
  });
});
