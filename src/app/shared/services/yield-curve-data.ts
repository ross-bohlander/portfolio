import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';

import { CurveHistory, CurvePoint, SpreadRow } from '../models/yield-curve.model';
import { toCurveHistory } from '../utils/curve-history';

const DATA_URL = '/data';

@Service()
export class YieldCurveData {
  private readonly http = inject(HttpClient);

  getCurrentCurve() {
    return this.http.get<CurvePoint[]>(`${DATA_URL}/mart_current_curve.json`);
  }

  getYieldHistory() {
    return this.http
      .get<CurveHistory | CurvePoint[]>(`${DATA_URL}/mart_yield_history.json`)
      .pipe(map(toCurveHistory));
  }

  getSpread() {
    return this.http.get<SpreadRow[]>(`${DATA_URL}/mart_spread_10y_2y.json`);
  }
}
