import { parseGoalStatus } from '@/lib/server/expansion';

describe('goal status logic', () => {
  it('marks goal on_track when value is close to target', () => {
    expect(parseGoalStatus(0.91, 0.5, 0.95)).toBe('on_track');
  });

  it('marks goal at_risk for moderate progress', () => {
    expect(parseGoalStatus(0.8, 0.5, 0.95)).toBe('at_risk');
  });

  it('marks goal off_track when progress is weak', () => {
    expect(parseGoalStatus(0.58, 0.5, 0.95)).toBe('off_track');
  });
});
