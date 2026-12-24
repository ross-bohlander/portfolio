import { Component, computed, input } from '@angular/core';

import { AqiMeta, DailyAqi } from '../../../../shared/models/aqi.model';
import { aqiBandForCategory, categoryDisplayLabel } from '../../../../shared/utils/aqi-colors';
import { metaForParameter } from '../../../../shared/utils/aqi-parameters';
import { aqiReadingDate, relativeDayLabel } from '../../../../shared/utils/relative-time';

@Component({
  selector: 'app-aqi-summary',
  imports: [],
  templateUrl: './aqi-summary.html',
  styleUrl: './aqi-summary.scss',
})
export class AqiSummary {
  readonly daily = input<DailyAqi | null>(null);
  readonly meta = input<AqiMeta | null>(null);
  readonly loading = input(false);

  protected readonly band = computed(() => {
    const daily = this.daily();
    return daily ? aqiBandForCategory(daily.aqi_category) : undefined;
  });

  protected readonly categoryLabel = computed(() => {
    const daily = this.daily();
    return daily ? categoryDisplayLabel(daily.aqi_category) : '';
  });

  protected readonly mainPollutantLabel = computed(() => {
    const daily = this.daily();
    return daily ? metaForParameter(daily.main_pollutant).label : '';
  });

  protected readonly sampleLabel = computed(() => {
    const meta = this.meta();
    return meta ? `sample, ${relativeDayLabel(aqiReadingDate(meta))}` : 'sample';
  });
}
