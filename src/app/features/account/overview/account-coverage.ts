import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { IconComponent } from '../../../shared/icon.component';
import { AccountDetail } from '../data-access/account.models';
import { AccountInfo, policyIcon } from '../presentation';

@Component({
  selector: 'app-account-coverage',
  imports: [CurrencyPipe, DatePipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-coverage.html',
  styleUrl: './account-coverage.scss',
})
export class AccountCoverage {
  readonly account = input.required<AccountDetail>();
  readonly summaries = input.required<AccountDetail['policySummaries']>();
  readonly details = output<AccountInfo>();
  protected readonly policyIcon = policyIcon;
  protected readonly stages = ['Submitted', 'Review', 'Quote', 'Bind', 'Issue', 'Renew'];
}
