import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';
import { WorkspaceEvents } from '../../../core/workspace-events.service';
import { AccountDraft, AccountRow, AccountsQuery, DashboardData, Page, WorkDraft, WorkItem } from './dashboard.models';

@Injectable()
export class DashboardApi {
  private readonly http = inject(HttpClient);
  private readonly events = inject(WorkspaceEvents);
  private overviewRequest?: Observable<DashboardData>;
  private readonly pages = new Map<string, Observable<Page<AccountRow>>>();
  private revision = -1;

  overview(): Observable<DashboardData> {
    return this.overviewRequest ??= this.http.get<DashboardData>('/api/dashboard')
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
  }

  accounts(query: AccountsQuery): Observable<Page<AccountRow>> {
    const revision = this.events.accountsRevision();
    if (this.revision !== revision) {
      this.pages.clear();
      this.revision = revision;
    }
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== '') params = params.set(key, String(value));
    }
    const key = params.toString();
    const cached = this.pages.get(key);
    if (cached) return cached;
    const request = this.http.get<Page<AccountRow>>('/api/accounts', { params })
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
    if (this.pages.size >= 24) {
      const oldest = this.pages.keys().next().value;
      if (oldest !== undefined) this.pages.delete(oldest);
    }
    this.pages.set(key, request);
    return request;
  }

  accountOptions(): Observable<Page<AccountRow>> {
    return this.http.get<Page<AccountRow>>('/api/accounts', { params: { all: true } });
  }

  createAccount(draft: AccountDraft): Observable<AccountRow> {
    return this.http.post<AccountRow>('/api/accounts', draft).pipe(tap(() => {
      this.pages.clear();
      this.events.accountsChanged();
    }));
  }

  createWorkItem(draft: WorkDraft): Observable<WorkItem> {
    return this.http.post<WorkItem>('/api/workQueue', draft).pipe(tap(() => {
      this.overviewRequest = undefined;
      this.events.queueChanged();
    }));
  }
}
