import { aqiReadingDate, relativeDayLabel } from './relative-time';

const ymd = (d: Date) => [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe('aqiReadingDate', () => {
  it('uses reading_date when the export has one', () => {
    const meta = { generated_at: '2026-12-24T02:00:00+00:00', reading_date: '2026-12-22' };
    expect(ymd(aqiReadingDate(meta))).toEqual([2026, 12, 22]);
  });

  it('falls back to the UTC day before generated_at', () => {
    expect(ymd(aqiReadingDate({ generated_at: '2026-12-23T18:22:25+00:00' }))).toEqual([2026, 12, 22]);
  });

  it('labels by calendar day', () => {
    const reading = new Date(2026, 11, 22);
    expect(relativeDayLabel(reading, new Date(2026, 11, 23, 0, 5))).toBe('yesterday');
    expect(relativeDayLabel(reading, new Date(2026, 11, 24, 23, 0))).toBe('2 days ago');
  });
});
