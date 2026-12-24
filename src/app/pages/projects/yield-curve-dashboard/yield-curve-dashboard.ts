import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatSliderModule } from '@angular/material/slider';

import { YieldCurveData } from '../../../shared/services/yield-curve-data';
import { CurvePoint, SpreadRow } from '../../../shared/models/yield-curve.model';
import { EMPTY_HISTORY, curveAt, indexOnOrBefore } from '../../../shared/utils/curve-history';
import { toLoadable } from '../../../shared/utils/loadable';
import { YieldCurveChart } from './yield-curve-chart/yield-curve-chart';
import { SpreadChart } from './spread-chart/spread-chart';
import { CurveTable } from './curve-table/curve-table';

@Component({
  selector: 'app-yield-curve-dashboard',
  imports: [YieldCurveChart, SpreadChart, CurveTable, MatButtonModule, MatCardModule, MatSliderModule],
  templateUrl: './yield-curve-dashboard.html',
  styleUrl: './yield-curve-dashboard.scss',
})
export class YieldCurveDashboard {
  private readonly yieldCurveData = inject(YieldCurveData);

  private readonly currentCurve = toLoadable(this.yieldCurveData.getCurrentCurve(), [] as CurvePoint[]);
  private readonly history = toLoadable(this.yieldCurveData.getYieldHistory(), EMPTY_HISTORY);
  private readonly spreadData = toLoadable(this.yieldCurveData.getSpread(), [] as SpreadRow[]);

  protected readonly spread = computed(() => this.spreadData().value);
  protected readonly failed = computed(() =>
    [this.currentCurve(), this.history(), this.spreadData()].some((data) => data.status === 'error')
  );

  private readonly rows = computed(() => this.history().value.rows);
  protected readonly hasHistory = computed(() => this.rows().length > 0);
  protected readonly maxIndex = computed(() => Math.max(this.rows().length - 1, 0));
  protected readonly firstDate = computed(() => this.rows()[0]?.[0] ?? '');
  protected readonly lastDate = computed(() => this.rows()[this.maxIndex()]?.[0] ?? '');

  // null = "showing the latest curve" (backed directly by mart_current_curve);
  // once the user picks a date this holds an explicit index into the history rows.
  protected readonly selectedIndex = signal<number | null>(null);
  protected readonly sliderIndex = computed(() => this.selectedIndex() ?? this.maxIndex());

  protected readonly displayedCurve = computed<CurvePoint[]>(() => {
    const index = this.selectedIndex();
    return index === null ? this.currentCurve().value : curveAt(this.history().value, index);
  });
  protected readonly displayedDate = computed(() => this.displayedCurve()[0]?.curve_date ?? '');

  protected readonly dateAt = (index: number): string => this.rows()[index]?.[0] ?? '';

  protected setSelectedIndex(index: number): void {
    this.selectedIndex.set(index);
  }

  protected selectDate(input: HTMLInputElement): void {
    if (input.value) {
      this.selectedIndex.set(indexOnOrBefore(this.history().value, input.value));
    }
    // Snap the field to the date actually shown, even when the selection didn't change.
    input.value = this.displayedDate();
  }

  protected showLatest(): void {
    this.selectedIndex.set(null);
  }
}
