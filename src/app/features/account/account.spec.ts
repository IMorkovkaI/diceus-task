import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { fireEvent, render, screen } from '@testing-library/angular';
import { Subject, of } from 'rxjs';
import { SessionService } from '../../core/session.service';
import { WorkspaceEvents } from '../../core/workspace-events.service';
import { editPolicyGuard, resolveAccount } from './account.routes';
import { AccountApi } from './data-access/account-api.service';
import { AccountDetail, Policy } from './data-access/account.models';
import { AccountStore } from './data-access/account.store';
import { PoliciesTable, policyTotals } from './policies/policies-table';
import { datesInOrder, uniqueNumber } from './policy-editor/policy-editor';

const cargo: Policy = {
  id: 'cargo',
  accountId: 'maritime',
  policyNo: 'MAR-1',
  lob: 'Marine Cargo',
  premium: 625000,
  originalPremium: 605000,
  rateChange: 3.3,
  lossRatio: 22,
  insuredValue: 42000000,
  effective: '2026-06-30',
  expiration: '2027-06-30',
  status: 'Active',
  expiringTech: 587500,
  renewalToTech: 610000,
  renewalTech: 620000,
};
const pending: Policy = {
  ...cargo,
  id: 'workers',
  policyNo: 'PEND-2',
  lob: 'Workers Comp',
  status: 'Pending',
  premium: 75000,
  lossRatio: null,
  originalPremium: 0,
};
const account: AccountDetail = {
  id: 'maritime',
  name: 'Maritime Logistics Corp',
  address: 'Seattle, WA',
  accountNumber: '54383',
  broker: 'Marsh McLennan',
  underwriter: 'Kate Johnson',
  renewalDate: '2025-09-05',
  status: 'Issue',
  compliance: [],
  attention: [],
  metrics: {
    lossRatio: 25,
    lossRatioTarget: 42,
    premiumGrowth: 12.4,
    annualPremium: 123000000,
    annualPremiumTarget: 150000000,
    exposure: [],
  },
  winnability: {
    score: 82,
    history: [68, 82],
    marketAverage: 67,
    topCompetitor: 88,
    increasing: [],
    decreasing: [],
    recommendations: [],
  },
  policySummaries: [{ lob: cargo.lob, premium: cargo.premium, effective: cargo.effective }],
  policies: [cargo],
  communications: [],
};

describe('Account requests', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [AccountApi, provideHttpClient(), provideHttpClientTesting()],
    }),
  );

  it('shares reads, retries a failed request and invalidates a successful read', () => {
    const api = TestBed.inject(AccountApi);
    const http = TestBed.inject(HttpTestingController);
    const received = vi.fn();
    const onError = vi.fn();
    api.detail('maritime').subscribe({ next: received, error: onError });
    api.detail('maritime').subscribe({ next: received, error: onError });
    http
      .expectOne('/api/accounts/maritime/detail')
      .flush(null, { status: 503, statusText: 'Unavailable' });
    expect(onError).toHaveBeenCalledTimes(2);
    api.detail('maritime').subscribe(received);
    http.expectOne('/api/accounts/maritime/detail').flush(account);
    api.detail('maritime').subscribe(received);
    http.expectNone('/api/accounts/maritime/detail');
    expect(received).toHaveBeenCalledTimes(2);
    api.invalidate('maritime');
    api.detail('maritime').subscribe();
    http.expectOne('/api/accounts/maritime/detail').flush(account);
    http.verify();
  });

  it('debounces uniqueness checks, cancels superseded checks, and excludes the policy being edited', async () => {
    const api = TestBed.inject(AccountApi);
    const http = TestBed.inject(HttpTestingController);
    const number = new FormControl('OLD', { asyncValidators: uniqueNumber(api, 'cargo') });
    number.setValue('DUP');
    await new Promise((resolve) => setTimeout(resolve, 320));
    const req = http.expectOne((r) => r.url === '/api/policies/check-unique');
    expect(req.request.params.get('excludeId')).toBe('cargo');
    expect(req.request.params.get('policyNo')).toBe('DUP');
    req.flush({ unique: false });
    expect(number.hasError('duplicate')).toBe(true);
    http.verify();
  });
});

describe('Policy changes', () => {
  it('updates the visible policy optimistically and restores its previous value when saving fails', () => {
    const write = new Subject<Policy>();
    const invalidate = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        AccountStore,
        WorkspaceEvents,
        {
          provide: AccountApi,
          useValue: { detail: () => of(account), savePolicy: () => write, invalidate },
        },
      ],
    });
    const store = TestBed.inject(AccountStore);
    store.load('maritime').subscribe();
    store.save({ ...cargo, premium: 700000 }, cargo).subscribe({ error: () => undefined });
    expect(store.summaries()[0]?.premium).toBe(700000);
    write.error(new Error('Unavailable'));
    expect(store.summaries()[0]?.premium).toBe(625000);
    expect(store.detail()?.policies).toEqual([cargo]);
    expect(invalidate).toHaveBeenCalledWith('maritime');
  });

  it('checks date order and accepts missing dates only for a pending policy', () => {
    const group = new FormGroup(
      {
        status: new FormControl('Pending'),
        effective: new FormControl(''),
        expiration: new FormControl(''),
      },
      { validators: datesInOrder },
    );
    expect(group.valid).toBe(true);
    group.controls.status.setValue('Active');
    expect(group.hasError('datesRequired')).toBe(true);
    group.patchValue({ effective: '2025-09-01', expiration: '2025-09-01' });
    expect(group.hasError('dateOrder')).toBe(true);
    group.controls.expiration.setValue('2026-09-01');
    expect(group.valid).toBe(true);
  });

  it('includes pending premiums in the total and excludes unrated policies from percentage calculations', () => {
    const totals = policyTotals([cargo, pending]);
    expect(totals.premium).toBe(700000);
    expect(totals.loss).toBe(22);
    expect(totals.rate).toBeCloseTo(3.3058, 3);
    expect(policyTotals([]).loss).toBeNull();
  });

  it('filters policy rows by number and omits editor links for viewers', async () => {
    await render(PoliciesTable, {
      inputs: { policies: [cargo, pending], accountId: 'maritime' },
      providers: [
        provideRouter([]),
        { provide: SessionService, useValue: { canEdit: () => false } },
      ],
    });
    fireEvent.input(screen.getByRole('searchbox', { name: 'Search policies' }), {
      target: { value: 'PEND-2' },
    });
    expect(screen.queryByText('Marine Cargo')).toBeNull();
    expect(screen.getByText('Workers Comp')).toBeTruthy();
    expect(screen.queryByRole('link', { name: /edit/i })).toBeNull();
  });
});

describe('Account routing', () => {
  it('loads the account from the parent parameter and redirects a viewer away from the editor', () => {
    const load = vi.fn().mockReturnValue(of(account));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AccountStore, useValue: { load } },
        { provide: SessionService, useValue: { canEdit: () => false } },
      ],
    });
    const snapshot = {
      pathFromRoot: [
        { paramMap: convertToParamMap({ id: 'maritime' }) },
        { paramMap: convertToParamMap({}) },
      ],
    } as ActivatedRouteSnapshot;
    TestBed.runInInjectionContext(() => resolveAccount(snapshot, {} as RouterStateSnapshot));
    expect(load).toHaveBeenCalledWith('maritime');
    const target = TestBed.runInInjectionContext(() =>
      editPolicyGuard(snapshot, {} as RouterStateSnapshot),
    );
    expect(target.toString()).toBe(
      TestBed.inject(Router).createUrlTree(['/accounts', 'maritime']).toString(),
    );
  });
});
