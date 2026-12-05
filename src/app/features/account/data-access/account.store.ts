import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, defer, finalize, of, tap } from 'rxjs';
import { WorkspaceEvents } from '../../../core/workspace-events.service';
import { AccountApi } from './account-api.service';
import { AccountDetail, Policy, PolicyInput } from './account.models';

@Injectable()
export class AccountStore {
  private readonly api = inject(AccountApi);
  private readonly events = inject(WorkspaceEvents);
  private readonly value = signal<AccountDetail | null>(null);
  readonly detail = this.value.asReadonly();
  readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  readonly id = signal('');
  readonly summaries = computed(() => {
    const detail = this.detail();
    if (!detail) return [];
    const policies = detail.policies.map(({ lob, premium, effective }) => ({
      lob,
      premium,
      effective,
    }));
    if (detail.propertyPremium) {
      policies.splice(Math.min(3, policies.length), 0, {
        lob: 'Property',
        premium: detail.propertyPremium,
        effective: '',
      });
    }
    return policies;
  });

  load(id: string): Observable<AccountDetail | null> {
    this.id.set(id);
    this.value.set(null);
    this.state.set('loading');
    return this.api.detail(id).pipe(
      tap((detail) => {
        if (this.id() === id) {
          this.value.set(detail);
          this.state.set('ready');
        }
      }),
      catchError(() => {
        if (this.id() === id) this.state.set('error');
        return of(null);
      }),
    );
  }

  save(input: PolicyInput, previous?: Policy): Observable<Policy> {
    return defer(() => {
      const id = this.id();
      const optimistic: Policy = {
        ...input,
        accountId: id,
        id: previous?.id ?? 'draft-' + crypto.randomUUID(),
      };
      this.replacePolicy(id, optimistic.id, optimistic);
      let committed = false;
      return this.api.savePolicy(id, input, previous?.id).pipe(
        tap((saved) => {
          committed = true;
          this.replacePolicy(id, optimistic.id, saved);
          this.events.accountsChanged();
        }),
        finalize(() => {
          this.api.invalidate(id);
          if (!committed) this.replacePolicy(id, optimistic.id, previous);
        }),
      );
    });
  }

  reply(messageId: string, body: string) {
    const id = this.id();
    return this.api.reply(id, messageId, body).pipe(
      tap((message) => {
        this.update(id, (detail) => ({
          ...detail,
          communications: detail.communications.map((m) => (m.id === messageId ? message : m)),
        }));
        this.api.invalidate(id);
      }),
    );
  }

  apply(recommendationId: string) {
    const id = this.id();
    return this.api.apply(id, recommendationId).pipe(
      tap((saved) => {
        this.update(id, (detail) => ({
          ...detail,
          winnability: {
            ...detail.winnability,
            recommendations: detail.winnability.recommendations.map((r) =>
              r.id === recommendationId ? saved : r,
            ),
          },
        }));
        this.api.invalidate(id);
      }),
    );
  }

  private replacePolicy(accountId: string, policyId: string, entry?: Policy): void {
    this.update(accountId, (detail) => {
      const index = detail.policies.findIndex((p) => p.id === policyId);
      const policies = [...detail.policies];
      if (index >= 0) policies.splice(index, 1, ...(entry ? [entry] : []));
      else if (entry) policies.push(entry);
      return { ...detail, policies };
    });
  }

  private update(id: string, update: (detail: AccountDetail) => AccountDetail): void {
    this.value.update((detail) => (detail?.id.toString() === id ? update(detail) : detail));
  }
}
