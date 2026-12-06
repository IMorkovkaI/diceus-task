import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime } from 'rxjs';
import { ACCOUNT_SORTS, AccountRow, AccountsQuery, Page, winnabilityLabel } from './data-access/dashboard.models';
import { CompactUsdPipe } from './compact-usd.pipe';

type Panel = 'filter' | 'sort' | 'group';
export type Group = '' | 'status' | 'line';
export type QueryChange = Record<string, string | number | null>;

@Component({
  selector: 'app-accounts-table',
  imports: [CompactUsdPipe, DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './accounts-table.html',
  styleUrls: ['./accounts-table.scss', './dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountsTable {
  protected readonly desktopColumnWidths = [18.5, 11.5, 11.5, 6.8, 4.7, 7.3, 5.8, 6.4, 8, 5.1, 10.6, 3.8];
  readonly query = input.required<AccountsQuery>();
  readonly result = input.required<Page<AccountRow> | null>();
  readonly loading = input(false);
  readonly failed = input(false);
  readonly group = input<Group>('');
  readonly editable = input(false);
  readonly changeQuery = output<QueryChange>();
  readonly retry = output<void>();
  readonly add = output<void>();
  readonly expanded = signal<Panel | null>(null);
  readonly selectedAccount = signal<AccountRow | null>(null);
  private readonly accountMenu = viewChild.required<ElementRef<HTMLDialogElement>>('accountMenu');
  readonly search = new FormControl('', { nonNullable: true });
  readonly sorts = ACCOUNT_SORTS;
  readonly scoreLabel = winnabilityLabel;
  readonly totalPages = computed(() => Math.max(1, Math.ceil((this.result()?.total ?? 0) / this.query().pageSize)));
  readonly rows = computed(() => {
    const items = this.result()?.items ?? [];
    const group = this.group();
    if (!group) return [{ key: '', items }];
    const grouped = new Map<string, AccountRow[]>();
    for (const item of items) {
      const key = item[group];
      const bucket = grouped.get(key);
      if (bucket) bucket.push(item);
      else grouped.set(key, [item]);
    }
    return Array.from(grouped, ([key, items]) => ({ key, items }));
  });
  readonly filtersActive = computed(() => Boolean(this.query().status || this.query().appetite || this.query().line));

  constructor() {
    const destroy = inject(DestroyRef);
    const urlSearch = computed(() => this.query().q);
    effect(() => this.search.setValue(urlSearch(), { emitEvent: false }));
    this.search.valueChanges.pipe(debounceTime(220), takeUntilDestroyed(destroy)).subscribe(value => {
      const q = value.trim();
      if (q !== this.query().q && value === this.search.value) this.changeQuery.emit({ q: q || null, page: null });
    });
  }

  toggle(panel: Panel): void {
    this.expanded.update(current => current === panel ? null : panel);
  }

  update(key: string, value: string): void {
    this.changeQuery.emit({ [key]: value || null, page: null });
  }

  clear(): void {
    this.search.setValue('', { emitEvent: false });
    this.changeQuery.emit({ q: null, status: null, line: null, appetite: null, page: null });
  }

  openMenu(account: AccountRow): void {
    this.selectedAccount.set(account);
    this.accountMenu().nativeElement.showModal();
  }
}
