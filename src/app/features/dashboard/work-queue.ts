import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WorkItem, QueueTab } from './data-access/dashboard.models';

@Component({
  selector: 'app-work-queue',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="queue-heading"><h2>Work Queue</h2>
      @if (pages() > 1) {
        <div class="pager queue-pager" aria-label="Work queue pages">
          <button type="button" aria-label="Previous work queue page" [disabled]="currentPage() === 1" (click)="pageChange.emit(currentPage() - 1)">‹</button>
          <span>{{currentPage()}} / {{pages()}}</span>
          <button type="button" aria-label="Next work queue page" [disabled]="currentPage() >= pages()" (click)="pageChange.emit(currentPage() + 1)">›</button>
        </div>
      }
    </div>
    <div class="queue-tabs" role="tablist" aria-label="Work queue">
      @for (option of tabs; track option.key; let i = $index) {
        <button #tabButton type="button" role="tab" [id]="'queue-' + option.key"
          aria-controls="queue-panel" [attr.aria-selected]="tab() === option.key" [tabIndex]="tab() === option.key ? 0 : -1"
          (click)="choose(option.key)" (keydown)="onTabKey($event, i, tabButton)">
          {{option.label}} ({{counts()[option.key]}})
        </button>
      }
    </div>
    <div id="queue-panel" class="table-scroll" role="tabpanel" [attr.aria-labelledby]="'queue-' + tab()" tabindex="0">
      <table class="queue-table">
        <caption class="sr-only">Work items in the selected queue</caption>
        <colgroup class="reference-columns">
          @for (width of desktopColumnWidths; track $index) { <col [style.--column-width]="width + '%'" /> }
        </colgroup>
        <thead><tr><th>Originator</th><th>Client/line</th><th>Type</th><th>Status</th><th>Created</th><th><span class="sr-only">Details</span></th></tr></thead>
        <tbody>
          @for (work of visible(); track work.id) {
            <tr>
              <td><div class="origin"><span class="initials" aria-hidden="true">{{initials(work.originator)}}</span>{{work.originator}}</div></td>
              <td><a [routerLink]="['/accounts',work.accountId]">{{work.account}}</a><small>{{work.line}}</small></td>
              <td>{{work.type}}</td>
              <td><span class="status"><i [attr.data-color]="statusColor(work.status)"></i>{{work.status}}</span></td>
              <td>{{work.created | date:'MM/dd/yyyy'}}</td>
              <td><button class="more" type="button" [attr.aria-label]="'View work item for ' + work.account" (click)="details.emit(work)">⋮</button></td>
            </tr>
          } @empty { <tr><td colspan="6" class="empty">There are no items in this queue.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
  styleUrl: './work-queue.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkQueue {
  protected readonly desktopColumnWidths = [22.1, 25, 22.2, 13.8, 11.4, 5.5];
  readonly items = input.required<WorkItem[]>();
  readonly tab = input.required<QueueTab>();
  readonly tabChange = output<QueueTab>();
  readonly details = output<WorkItem>();
  readonly page = input(1);
  readonly pageChange = output<number>();
  readonly tabs: { key: QueueTab; label: string }[] = [
    { key: 'assigned', label: 'Assigned to me' }, { key: 'review', label: 'Pending Review' }, { key: 'referrals', label: 'Referrals' },
  ];
  readonly counts = computed(() => this.items().reduce((counts, item) => {
    counts[item.tab]++;
    return counts;
  }, { assigned: 0, review: 0, referrals: 0 }));
  readonly filtered = computed(() => this.items().filter(item => item.tab === this.tab()));
  readonly pages = computed(() => Math.max(1, Math.ceil(this.filtered().length / 6)));
  readonly currentPage = computed(() => Math.min(this.page(), this.pages()));
  readonly visible = computed(() => this.filtered().slice((this.currentPage() - 1) * 6, this.currentPage() * 6));

  choose(tab: QueueTab): void {
    this.tabChange.emit(tab);
  }

  onTabKey(event: KeyboardEvent, index: number, element: HTMLButtonElement): void {
    const last = this.tabs.length - 1;
    const next = new Map<string, number>([['ArrowRight', (index + 1) % this.tabs.length],
      ['ArrowLeft', (index + last) % this.tabs.length], ['Home', 0], ['End', last]]).get(event.key);
    if (next === undefined) return;
    event.preventDefault();
    this.choose(this.tabs[next].key);
    element.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  initials(name: string): string {
    return name === 'Me' ? 'MK' : name.split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('');
  }

  statusColor(status: string): string {
    if (status.toLowerCase() === 'completed') return 'green';
    return status.toLowerCase().includes('pending') ? 'amber' : 'blue';
  }
}
