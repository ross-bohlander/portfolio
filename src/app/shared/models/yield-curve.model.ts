export interface CurvePoint {
  curve_date: string;
  maturity_label: string;
  maturity_months: number;
  yield_pct: number;
}

// One entry per date; yields line up with maturities, null where none was published.
export interface CurveHistory {
  maturities: { label: string; months: number }[];
  rows: [date: string, ...yields: (number | null)[]][];
}

export interface SpreadRow {
  curve_date: string;
  yield_3m: number | null;
  yield_2y: number;
  yield_10y: number;
  spread_10y_2y: number;
  spread_10y_3m: number | null;
}
