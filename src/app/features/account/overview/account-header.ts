import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountDetail } from '../data-access/account.models';
import { AccountInfo } from '../presentation';

@Component({
  selector: 'app-account-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-header.html',
  styleUrl: './account-header.scss',
})
export class AccountHeader {
  readonly account = input.required<AccountDetail>();
  readonly details = output<AccountInfo>();
}
