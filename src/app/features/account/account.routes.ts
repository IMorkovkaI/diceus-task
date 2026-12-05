import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, ResolveFn, Router, Routes } from '@angular/router';
import { SessionService } from '../../core/session.service';
import { AccountApi } from './data-access/account-api.service';
import { AccountDetail } from './data-access/account.models';
import { AccountStore } from './data-access/account.store';

function accountId(route: ActivatedRouteSnapshot): string {
  return route.pathFromRoot.map((node) => node.paramMap.get('id')).find((id) => id !== null) ?? '';
}

export const resolveAccount: ResolveFn<AccountDetail | null> = (route) =>
  inject(AccountStore).load(accountId(route));

export const editPolicyGuard: CanActivateFn = (route) =>
  inject(SessionService).canEdit() || inject(Router).createUrlTree(['/accounts', accountId(route)]);

const editor = () => import('./policy-editor/policy-editor').then((m) => m.PolicyEditor);

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    providers: [AccountApi, AccountStore],
    loadComponent: () => import('./account-page').then((m) => m.AccountPage),
    resolve: { account: resolveAccount },
    children: [
      { path: 'policies/new', canActivate: [editPolicyGuard], loadComponent: editor },
      { path: 'policies/:policyId/edit', canActivate: [editPolicyGuard], loadComponent: editor },
    ],
  },
];
