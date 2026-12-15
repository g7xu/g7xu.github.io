/**
 * `isoDate` is a calendar day (`YYYY-MM-DD`). JavaScript reads that form as
 * midnight UTC, so formatting in any zone west of UTC would print the day before.
 */
export function formatDate(isoDate: string, month: 'short' | 'long'): string {
  return new Date(isoDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month,
    day: 'numeric',
    timeZone: 'UTC',
  });
}
