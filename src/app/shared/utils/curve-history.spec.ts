import { CurveHistory, CurvePoint } from '../models/yield-curve.model';
import { curveAt, indexOnOrBefore, toCurveHistory } from './curve-history';

const HISTORY: CurveHistory = {
  maturities: [
    { label: '1M', months: 1 },
    { label: '10Y', months: 120 },
  ],
  rows: [
    ['2026-01-02', null, 4.0],
    ['2026-01-05', 0, 4.1],
  ],
};

describe('curve history', () => {
  it('converts the legacy long format to the compact one', () => {
    const legacy: CurvePoint[] = [
      { curve_date: '2026-01-05', maturity_label: '10Y', maturity_months: 120, yield_pct: 4.1 },
      { curve_date: '2026-01-02', maturity_label: '10Y', maturity_months: 120, yield_pct: 4.0 },
      { curve_date: '2026-01-05', maturity_label: '1M', maturity_months: 1, yield_pct: 0 },
    ];
    expect(toCurveHistory(legacy)).toEqual(HISTORY);
    expect(toCurveHistory(HISTORY)).toBe(HISTORY);
  });

  it('skips unpublished maturities but keeps real zero yields', () => {
    expect(curveAt(HISTORY, 0).map((point) => point.maturity_label)).toEqual(['10Y']);
    expect(curveAt(HISTORY, 1).map((point) => point.yield_pct)).toEqual([0, 4.1]);
    expect(curveAt(HISTORY, 9)).toEqual([]);
  });

  it('snaps to the last published date on or before the request', () => {
    expect(indexOnOrBefore(HISTORY, '2026-01-04')).toBe(0);
    expect(indexOnOrBefore(HISTORY, '2026-01-05')).toBe(1);
    expect(indexOnOrBefore(HISTORY, '1980-01-01')).toBe(0);
    expect(indexOnOrBefore(HISTORY, '2030-01-01')).toBe(1);
  });
});
