import { DatePipe, ViewportScroller } from '@angular/common';
import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, Scroll } from '@angular/router';
import { catchError, combineLatest, distinctUntilChanged, filter, map, Observable, of, startWith, Subject, switchMap } from 'rxjs';
import { NotificationsService } from '../../core/notifications.service';
import { SessionService } from '../../core/session.service';
import { WorkspaceEvents } from '../../core/workspace-events.service';
import { AccountsTable, Group, QueryChange } from './accounts-table';
import { ActionDialog } from './action-dialog';
import { DashboardApi } from './data-access/dashboard-api.service';
import { DashboardAction, QueueTab, QuickAction, readAccountsQuery, WorkItem } from './data-access/dashboard.models';
import { PortfolioGoals } from './portfolio-goals';
import { WorkQueue } from './work-queue';

interface Resource<T> { status: 'loading' | 'ready' | 'failed'; data: T | null }

function load<T>(request: Observable<T>): Observable<Resource<T>> {
  return request.pipe(map(data => ({ status: 'ready' as const, data })),
    catchError(() => of({ status: 'failed' as const, data: null })), startWith({ status: 'loading' as const, data: null }));
}

@Component({
  selector: 'app-dashboard',
  imports: [AccountsTable, ActionDialog, DatePipe, PortfolioGoals, RouterLink, WorkQueue],
  providers: [DashboardApi],
  templateUrl: './dashboard.html',
  styleUrls: ['./dashboard.scss', './dialog.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Dashboard {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(DashboardApi);
  private readonly events = inject(WorkspaceEvents);
  private readonly notices = inject(NotificationsService);
  private readonly params = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });
  private readonly detailDialog = viewChild.required<ElementRef<HTMLDialogElement>>('detailDialog');
  private readonly goalsPanel = viewChild(PortfolioGoals);
  private readonly pendingAnchor = signal<string | null>(null);
  private readonly viewport = inject(ViewportScroller);
  readonly session = inject(SessionService);
  readonly action = signal<DashboardAction | null>(null);
  readonly selected = signal<WorkItem | null>(null);
  readonly overviewRetry = new Subject<void>();
  readonly accountRetry = new Subject<void>();
  readonly query = computed(() => readAccountsQuery(this.params()));
  readonly queue = computed<QueueTab>(() => {
    const tab = this.params().get('queue');
    return tab === 'review' || tab === 'referrals' ? tab : 'assigned';
  });
  readonly queuePage = computed(() => {
    const page = Number(this.params().get('queuePage'));
    return Number.isSafeInteger(page) && page > 0 ? page : 1;
  });
  readonly group = computed<Group>(() => {
    const group = this.params().get('group');
    return group === 'line' || group === 'status' ? group : '';
  });
  readonly actions: QuickAction[] = ['New Submission', 'Quote Builder', 'Risks Models', 'Documents Upload'];
  readonly overview = toSignal(this.overviewRetry.pipe(startWith(undefined),
    switchMap(() => load(this.api.overview()))), { requireSync: true });
  readonly accounts = toSignal(combineLatest([
    toObservable(this.query).pipe(distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))),
    toObservable(this.events.accountsRevision), this.accountRetry.pipe(startWith(undefined)),
  ]).pipe(switchMap(([query]) => load(this.api.accounts(query)))), { initialValue: { status: 'loading', data: null } as const });

  constructor() {
    this.router.events.pipe(filter(event => event instanceof Scroll), takeUntilDestroyed())
      .subscribe(({ anchor, position }) => {
        // Back/Forward has its own saved scroll position. A new fragment may need
        // to wait for the overview grid above the accounts table to enter the DOM.
        this.pendingAnchor.set(!position && !this.goalsPanel() ? anchor : null);
      });

    afterRenderEffect(() => {
      const anchor = this.pendingAnchor();
      if (anchor && this.goalsPanel() && this.route.snapshot.fragment === anchor) {
        this.viewport.scrollToAnchor(anchor);
        this.pendingAnchor.set(null);
      }
    });
  }

  change(params: QueryChange): void {
    void this.router.navigate([], { relativeTo: this.route, queryParamsHandling: 'merge', queryParams: params });
  }

  chooseAction(action: DashboardAction): void {
    if (this.session.canEdit()) this.action.set(action);
  }

  saved(result: { accountName: string } | { workItem: WorkItem }): void {
    this.action.set(null);
    if ('accountName' in result) {
      this.change({ q: result.accountName, status: null, line: null, appetite: null, page: null });
      this.notices.show(result.accountName + ' was added to My accounts.');
    } else {
      this.change({ queue: null, queuePage: null });
      this.overviewRetry.next();
      this.notices.show(result.workItem.type + ' was added to your work queue.');
    }
  }

  showDetails(item: WorkItem): void {
    this.selected.set(item);
    this.detailDialog().nativeElement.showModal();
  }

  download(item: WorkItem): void {
    const attachment = item.attachment;
    if (!attachment) return;
    const data = attachment.content.split(',')[1];
    if (!data) return;
    try {
      const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      this.notices.show('The attachment could not be opened.');
    }
  }
}
