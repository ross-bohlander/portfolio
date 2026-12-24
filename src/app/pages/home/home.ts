import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

import { AqiMeta, DailyAqi } from '../../shared/models/aqi.model';
import { AqiData } from '../../shared/services/aqi-data';
import { aqiBandForValue, categoryDisplayLabel } from '../../shared/utils/aqi-colors';
import { toLoadable } from '../../shared/utils/loadable';
import { aqiReadingDate, relativeDayLabel, relativeTime } from '../../shared/utils/relative-time';

@Component({
  selector: 'app-home',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly aqiData = inject(AqiData);

  private readonly dailyData = toLoadable(this.aqiData.getDailyAqi(), [] as DailyAqi[]);
  private readonly metaData = toLoadable<AqiMeta | null>(this.aqiData.getMeta(), null);
  private readonly meta = computed(() => this.metaData().value);

  protected readonly loading = computed(() => this.dailyData().status === 'loading');
  protected readonly daily = computed(() => this.dailyData().value[0] ?? null);

  protected readonly readingLabel = computed(() => {
    const meta = this.meta();
    return meta ? `Indianapolis AQI, ${relativeDayLabel(aqiReadingDate(meta))}` : 'Indianapolis AQI';
  });

  protected readonly band = computed(() => {
    const daily = this.daily();
    return daily ? aqiBandForValue(daily.max_value) : undefined;
  });

  protected readonly categoryLabel = computed(() => {
    const daily = this.daily();
    return daily ? categoryDisplayLabel(daily.aqi_category) : '';
  });

  protected readonly refreshedLabel = computed(() => {
    const meta = this.meta();
    return meta ? relativeTime(meta.generated_at) : '';
  });
}
