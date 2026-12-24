import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';

import { AqiMeta, DailyAqi, PollutantAqi, PollutantGuidance, PollutantMaxValue } from '../../../shared/models/aqi.model';
import { AqiData } from '../../../shared/services/aqi-data';
import { toLoadable } from '../../../shared/utils/loadable';
import { relativeTime } from '../../../shared/utils/relative-time';
import { AqiChart } from './aqi-chart/aqi-chart';
import { AqiSummary } from './aqi-summary/aqi-summary';
import { AqiActionPanel } from './aqi-action-panel/aqi-action-panel';

@Component({
  selector: 'app-aqi-dashboard',
  imports: [AqiChart, AqiSummary, AqiActionPanel, MatCardModule, DatePipe],
  templateUrl: './aqi-dashboard.html',
  styleUrl: './aqi-dashboard.scss',
})
export class AqiDashboard {
  private readonly aqiData = inject(AqiData);

  private readonly maxValuesData = toLoadable(this.aqiData.getMaxValues(), [] as PollutantMaxValue[]);
  private readonly pollutantAqiData = toLoadable(this.aqiData.getPollutantAqi(), [] as PollutantAqi[]);
  private readonly dailyData = toLoadable(this.aqiData.getDailyAqi(), [] as DailyAqi[]);
  private readonly guidanceData = toLoadable(this.aqiData.getPollutantGuidance(), [] as PollutantGuidance[]);
  private readonly metaData = toLoadable<AqiMeta | null>(this.aqiData.getMeta(), null);

  protected readonly maxValues = computed(() => this.maxValuesData().value);
  protected readonly pollutantAqi = computed(() => this.pollutantAqiData().value);
  protected readonly daily = computed(() => this.dailyData().value[0] ?? null);
  protected readonly dailyLoading = computed(() => this.dailyData().status === 'loading');
  protected readonly guidance = computed(() => this.guidanceData().value[0] ?? null);
  protected readonly meta = computed(() => this.metaData().value);

  protected readonly refreshedLabel = computed(() => {
    const meta = this.meta();
    return meta ? relativeTime(meta.generated_at) : '';
  });
}
