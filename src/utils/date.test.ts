import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { formatDate } from './date';

describe('formatDate in a timezone west of UTC', () => {
  const originalTZ = process.env.TZ;

  beforeAll(() => {
    process.env.TZ = 'America/Los_Angeles';
  });

  afterAll(() => {
    if (originalTZ === undefined) delete process.env.TZ;
    else process.env.TZ = originalTZ;
  });

  it('runs with the local day behind the UTC day', () => {
    expect(new Date('2026-08-14').getDate()).toBe(13);
  });

  it('prints the day that was written', () => {
    expect(formatDate('2026-08-14', 'short')).toBe('Aug 14, 2026');
    expect(formatDate('2026-08-14', 'long')).toBe('August 14, 2026');
  });

  it('does not slip into the previous month or year', () => {
    expect(formatDate('2026-01-01', 'short')).toBe('Jan 1, 2026');
  });
});
