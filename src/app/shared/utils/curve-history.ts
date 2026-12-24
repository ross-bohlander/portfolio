import { CurveHistory, CurvePoint } from '../models/yield-curve.model';

export const EMPTY_HISTORY: CurveHistory = { maturities: [], rows: [] };

// The pipeline used to export one object per (date, maturity). Accept that shape until the
// first run after the compact export lands, so deploy order doesn't matter.
export function toCurveHistory(data: CurveHistory | CurvePoint[]): CurveHistory {
  if (!Array.isArray(data)) return data;

  const monthsByLabel = new Map(data.map((point) => [point.maturity_label, point.maturity_months]));
  const maturities = [...monthsByLabel]
    .map(([label, months]) => ({ label, months }))
    .sort((a, b) => a.months - b.months);
  const column = new Map(maturities.map((maturity, i) => [maturity.label, i + 1]));

  const byDate = new Map<string, CurveHistory['rows'][number]>();
  for (const point of data) {
    let row = byDate.get(point.curve_date);
    if (!row) {
      row = [point.curve_date, ...maturities.map(() => null)];
      byDate.set(point.curve_date, row);
    }
    row[column.get(point.maturity_label)!] = point.yield_pct;
  }

  return { maturities, rows: [...byDate.values()].sort((a, b) => a[0].localeCompare(b[0])) };
}

export function curveAt(history: CurveHistory, index: number): CurvePoint[] {
  const row = history.rows[index];
  if (!row) return [];
  const [date, ...yields] = row;
  return history.maturities.flatMap((maturity, i) => {
    const yieldPct = yields[i];
    return yieldPct === null || yieldPct === undefined
      ? []
      : [{ curve_date: date, maturity_label: maturity.label, maturity_months: maturity.months, yield_pct: yieldPct }];
  });
}

// Index of the last published date on or before `date` (markets close on weekends and holidays).
export function indexOnOrBefore(history: CurveHistory, date: string): number {
  let low = 0;
  let high = history.rows.length - 1;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (history.rows[mid][0] <= date) low = mid;
    else high = mid - 1;
  }
  return low;
}
