import { Component, computed, inject, signal } from '@angular/core';
import { combineLatest, map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

import { SquadData } from '../../../shared/services/squad-data';
import {
  AgeDistributionRow,
  AttributeRow,
  ComplianceTier,
  ComplianceViolationWithTier,
  NationalityRow,
} from '../../../shared/models/squad-data.model';
import { toLoadable } from '../../../shared/utils/loadable';
import { NationalityChart } from './nationality-chart/nationality-chart';
import { AgeDistributionChart } from './age-distribution-chart/age-distribution-chart';
import { AttributeTrendChart } from './attribute-trend-chart/attribute-trend-chart';
import { CompliancePanel } from './compliance-panel/compliance-panel';

const TIERS: ComplianceTier[] = ['over_30', 'over_32', 'over_34'];

@Component({
  selector: 'app-squad-dashboard',
  imports: [
    NationalityChart,
    AgeDistributionChart,
    AttributeTrendChart,
    CompliancePanel,
    MatCardModule,
    MatButtonToggleModule,
  ],
  templateUrl: './squad-dashboard.html',
  styleUrl: './squad-dashboard.scss',
})
export class SquadDashboard {
  private readonly squadData = inject(SquadData);

  private readonly nationalities = toLoadable(this.squadData.getNationalities(), [] as NationalityRow[]);
  private readonly nationalitiesFirstTeam = toLoadable(this.squadData.getNationalities(true), [] as NationalityRow[]);

  protected readonly showFirstTeamOnly = signal(false);
  protected readonly activeNationalities = computed(() =>
    (this.showFirstTeamOnly() ? this.nationalitiesFirstTeam() : this.nationalities()).value
  );

  private readonly ageData = toLoadable(this.squadData.getAgeDistribution(), [] as AgeDistributionRow[]);
  private readonly ageFirstTeamData = toLoadable(this.squadData.getAgeDistribution(true), [] as AgeDistributionRow[]);
  protected readonly ageDistribution = computed(() => this.ageData().value);
  protected readonly ageDistributionFirstTeam = computed(() => this.ageFirstTeamData().value);

  private readonly attributeData = toLoadable(this.squadData.getAttributes(), [] as AttributeRow[]);
  protected readonly attributes = computed(() => this.attributeData().value);

  protected readonly compliance = toLoadable(
    combineLatest(TIERS.map((tier) =>
      this.squadData.getComplianceViolations(tier).pipe(
        map((rows): ComplianceViolationWithTier[] => rows.map((row) => ({ ...row, tier })))
      )
    )).pipe(map((rowsByTier) => rowsByTier.flat())),
    [] as ComplianceViolationWithTier[]
  );

  protected readonly failed = computed(() =>
    [
      this.nationalities(),
      this.nationalitiesFirstTeam(),
      this.ageData(),
      this.ageFirstTeamData(),
      this.attributeData(),
      this.compliance(),
    ].some((data) => data.status === 'error')
  );
}
