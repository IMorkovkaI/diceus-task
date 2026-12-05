import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AccountDetail } from '../data-access/account.models';
import { AccountInfo, strength } from '../presentation';

@Component({
  selector: 'app-account-metrics',
  imports: [DecimalPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-metrics.html',
  styleUrl: './account-metrics.scss',
})
export class AccountMetrics {
  readonly account = input.required<AccountDetail>();
  readonly details = output<AccountInfo>();
  readonly factors = output<void>();
  protected readonly strength = strength;

  protected showLoss(): void {
    this.details.emit({
      title: 'Loss ratio by policy',
      lines: this.account().policies.map(
        (p) => p.lob + ' · ' + (p.lossRatio === null ? 'Awaiting claims data' : p.lossRatio + '%'),
      ),
    });
  }

  protected showPremium(): void {
    const metrics = this.account().metrics;
    const money = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });
    this.details.emit({
      title: 'Premium growth',
      lines: [
        'Year-over-year growth · ' + metrics.premiumGrowth + '%',
        'Annual premium · ' + money.format(metrics.annualPremium),
        'Target · ' + money.format(metrics.annualPremiumTarget),
      ],
    });
  }
}
