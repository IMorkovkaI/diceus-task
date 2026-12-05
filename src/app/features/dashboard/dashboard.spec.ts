import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap, provideRouter } from '@angular/router';
import { render, screen } from '@testing-library/angular';
import { fireEvent } from '@testing-library/dom';
import { firstValueFrom } from 'rxjs';
import { CompactUsdPipe } from './compact-usd.pipe';
import { DashboardApi } from './data-access/dashboard-api.service';
import { readAccountsQuery, WorkItem } from './data-access/dashboard.models';
import { WorkQueue } from './work-queue';

const accountQuery = readAccountsQuery(convertToParamMap({ q: 'cargo' }));

describe('Dashboard URL state', () => {
  it('restores a filtered, sorted account page from a link', () => {
    expect(readAccountsQuery(convertToParamMap({
      q: ' cargo ', status: 'Active', line: 'Marine Cargo', appetite: 'High',
      sort: 'premium', direction: 'desc', page: '2', pageSize: '8',
    }))).toEqual({
      q: 'cargo', status: 'Active', line: 'Marine Cargo', appetite: 'High',
      sort: 'premium', direction: 'desc', page: 2, pageSize: 8,
    });
  });

  it('uses the first page and default sort for invalid URL values', () => {
    const query = readAccountsQuery(convertToParamMap({ sort: 'undefined', direction: 'wrong', page: '-2', pageSize: '0' }));
    expect(query).toMatchObject({ sort: '', direction: 'asc', page: 1, pageSize: 4 });
  });
});

describe('DashboardApi', () => {
  let api: DashboardApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), DashboardApi] });
    api = TestBed.inject(DashboardApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('shares an in-flight account page and invalidates it after creating an account', async () => {
    const request = api.accounts(accountQuery);
    const first = firstValueFrom(request);
    const second = firstValueFrom(api.accounts(accountQuery));
    http.expectOne(req => req.params.get('q') === 'cargo').flush({ items: [], total: 0 });
    expect(await first).toEqual(await second);
    const create = firstValueFrom(api.createAccount({ name: 'Cargo LLC', line: 'Marine', broker: 'Leo', segment: 'Shipping' }));
    http.expectOne('/api/accounts').flush({ id: 'cargo', name: 'Cargo LLC' });
    await create;
    const refreshed = firstValueFrom(api.accounts(accountQuery));
    http.expectOne(req => req.method === 'GET' && req.params.get('q') === 'cargo').flush({ items: [{ id: 'cargo' }], total: 1 });
    expect((await refreshed).total).toBe(1);
  });

  it('cancels the transport when the last account-page subscriber leaves', () => {
    const subscription = api.accounts(accountQuery).subscribe();
    const pending = http.expectOne(req => req.params.get('q') === 'cargo');
    subscription.unsubscribe();
    expect(pending.cancelled).toBe(true);
  });

  it('allows retrying a failed dashboard request', async () => {
    const first = firstValueFrom(api.overview());
    http.expectOne('/api/dashboard').flush(null, { status: 503, statusText: 'Unavailable' });
    await expect(first).rejects.toMatchObject({ status: 503 });
    const next = firstValueFrom(api.overview());
    http.expectOne('/api/dashboard').flush({ news: [], goals: [], workQueue: [] });
    expect((await next).workQueue).toEqual([]);
  });
});

describe('WorkQueue', () => {
  it('shows tab counts and moves keyboard focus to the next tab', async () => {
    const item: WorkItem = {
      id: 'w1', originator: 'Ana Killian', account: 'Maritime Logistics Corp', accountId: 'maritime',
      line: 'Marine Cargo', type: 'Referral', status: 'New', created: '2025-04-04', tab: 'assigned',
    };
    const { fixture } = await render(WorkQueue, {
      inputs: { items: [item], tab: 'assigned' }, providers: [provideRouter([])],
    });
    const onTab = vi.fn();
    fixture.componentInstance.tabChange.subscribe(onTab);
    const assigned = screen.getByRole('tab', { name: 'Assigned to me (1)' });
    expect(screen.getByText('04/04/2025')).toBeTruthy();
    fireEvent.keyDown(assigned, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Pending Review (0)' }));
    expect(onTab).toHaveBeenCalledWith('review');
  });
});

describe('CompactUsdPipe', () => {
  it('formats the premiums in the accounts table', () => {
    const pipe = new CompactUsdPipe();
    expect([0, 875000, 2300000].map(amount => pipe.transform(amount))).toEqual(['$0', '$875K', '$2.3M']);
  });
});
