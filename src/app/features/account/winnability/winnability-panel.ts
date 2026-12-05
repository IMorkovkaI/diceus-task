import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { SessionService } from '../../../core/session.service';
import { IconComponent } from '../../../shared/icon.component';
import { AccountDetail } from '../data-access/account.models';
import { AccountStore } from '../data-access/account.store';
import { WinnabilityFactors } from './winnability-factors';
import { strength } from '../presentation';

@Component({
  selector: 'app-winnability-panel',
  imports: [IconComponent, WinnabilityFactors],
  templateUrl: './winnability-panel.html',
  styleUrl: './winnability-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WinnabilityPanel {
  readonly account = input.required<AccountDetail>();
  protected readonly section = signal('Winnability');
  protected readonly group = signal('Decision Support');
  protected readonly options = [
    'Winnability',
    'Exposure Review & Suggested Coverage',
    'Portfolio Strategy Alignment',
    'Broker Analytics',
  ];
  protected readonly session = inject(SessionService);
  protected readonly pending = signal<ReadonlySet<string>>(new Set());
  protected readonly feedback = signal('');
  protected readonly strength = strength;
  protected readonly Math = Math;
  private readonly store = inject(AccountStore);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly points = computed(() => {
    const history = this.account().winnability.history;
    const min = Math.min(...history) - 2;
    const max = Math.max(...history) + 2;
    return history
      .map((value, i) =>
        [
          3 + (i * 294) / Math.max(1, history.length - 1),
          56 - ((value - min) / (max - min)) * 52,
        ].join(','),
      )
      .join(' ');
  });

  selectGroup(group: string): void {
    this.group.set(group);
    this.section.set(group === 'Decision Support' ? 'Winnability' : group);
  }

  apply(id: string): void {
    if (!this.session.canEdit() || this.pending().has(id)) return;
    this.pending.update((ids) => new Set([...ids, id]));
    this.feedback.set('');
    this.store
      .apply(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.update((ids) => new Set([...ids].filter((key) => key !== id)))),
      )
      .subscribe({
        next: () => this.feedback.set('Recommendation applied.'),
        error: () => this.feedback.set('The recommendation could not be applied. Try again.'),
      });
  }
}
