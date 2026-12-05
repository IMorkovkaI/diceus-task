import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Subject, switchMap } from 'rxjs';
import { AccountCommunications } from './communications/account-communications';
import { AccountStore } from './data-access/account.store';
import { AccountHeader } from './overview/account-header';
import { AccountCoverage } from './overview/account-coverage';
import { AccountMetrics } from './overview/account-metrics';
import { PoliciesTable } from './policies/policies-table';
import { AccountInfo } from './presentation';
import { WinnabilityPanel } from './winnability/winnability-panel';

@Component({
  selector: 'app-account-page',
  imports: [
    RouterLink,
    RouterOutlet,
    AccountHeader,
    AccountCoverage,
    AccountMetrics,
    WinnabilityPanel,
    AccountCommunications,
    PoliciesTable,
  ],
  templateUrl: './account-page.html',
  styleUrl: './account-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class AccountPage {
  protected readonly store = inject(AccountStore);
  protected readonly info = signal<AccountInfo>({ title: '', lines: [] });
  protected readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('infoDialog');
  private readonly retries = new Subject<void>();

  constructor() {
    this.retries
      .pipe(
        switchMap(() => this.store.load(this.store.id())),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  retry(): void {
    this.retries.next();
  }
  show(content: AccountInfo): void {
    this.info.set(content);
    this.dialog().nativeElement.showModal();
  }
}
