import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionService } from '../../../core/session.service';
import { IconComponent } from '../../../shared/icon.component';
import { Policy } from '../data-access/account.models';
import { policyIcon } from '../presentation';

export function policyTotals(rows: Policy[]) {
  const sum = (
    field: 'expiringTech' | 'originalPremium' | 'renewalToTech' | 'renewalTech' | 'premium',
  ) => rows.reduce((total, policy) => total + policy[field], 0);
  const knownLoss = rows.filter((policy) => policy.lossRatio !== null);
  const lossPremium = knownLoss.reduce((total, p) => total + p.premium, 0);
  const rated = rows.filter((policy) => policy.originalPremium > 0);
  const starting = rated.reduce((total, p) => total + p.originalPremium, 0);
  const ending = rated.reduce((total, p) => total + p.premium, 0);
  return {
    expiringTech: sum('expiringTech'),
    originalPremium: sum('originalPremium'),
    renewalToTech: sum('renewalToTech'),
    renewalTech: sum('renewalTech'),
    premium: sum('premium'),
    rate: starting ? (ending / starting - 1) * 100 : null,
    loss: lossPremium
      ? knownLoss.reduce((total, p) => total + p.premium * (p.lossRatio ?? 0), 0) / lossPremium
      : null,
  };
}

@Component({
  selector: 'app-policies-table',
  imports: [RouterLink, IconComponent, CurrencyPipe, DecimalPipe, DatePipe],
  templateUrl: './policies-table.html',
  styleUrl: './policies-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PoliciesTable {
  protected readonly desktopColumnWidths = [13.9, 7.1, 7.8, 8.1, 8.4, 9.1, 9.5, 8.2, 9, 7.1, 8.4, 3.4];
  readonly policies = input.required<Policy[]>();
  readonly accountId = input.required<string>();
  protected readonly session = inject(SessionService);
  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly filterOpen = signal(false);
  protected readonly grouped = signal(false);
  protected readonly policyIcon = policyIcon;
  protected readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase();
    return this.policies().filter(
      (policy) =>
        (!this.status() || policy.status === this.status()) &&
        [policy.lob, policy.policyNo].some((value) => value.toLowerCase().includes(term)),
    );
  });
  protected readonly groups = computed(() => {
    const policies = this.filtered();
    if (!this.grouped()) return [{ label: '', rows: policies }];
    return [...new Set(policies.map((p) => p.status))].map((label) => ({
      label,
      rows: policies.filter((p) => p.status === label),
    }));
  });
  protected readonly totals = computed(() => policyTotals(this.filtered()));
  protected readonly headings = [
    'Line',
    'Eff. date',
    'Exp. date',
    'Status',
    'Expiring tech',
    'Expiring premium',
    'Renewal to tech',
    'Renewal tech',
    'Renewal premium',
    'Rate change',
    'Loss ratio',
  ];
}
