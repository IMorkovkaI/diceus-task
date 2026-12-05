import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import {
  AccountDetail,
  AccountMessage,
  Policy,
  PolicyInput,
  Recommendation,
} from './account.models';

@Injectable()
export class AccountApi {
  private readonly http = inject(HttpClient);
  private readonly details = new Map<string, Observable<AccountDetail>>();

  detail(id: string): Observable<AccountDetail> {
    const cached = this.details.get(id);
    if (cached) return cached;

    const request = this.http.get<AccountDetail>(this.accountUrl(id) + '/detail').pipe(
      catchError((error: unknown) => {
        if (this.details.get(id) === request) this.invalidate(id);
        return throwError(() => error);
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );
    this.details.set(id, request);
    return request;
  }

  invalidate(id: string): void {
    this.details.delete(id);
  }

  checkNumber(policyNo: string, excludeId?: string): Observable<{ unique: boolean }> {
    let params = new HttpParams().set('policyNo', policyNo.trim());
    if (excludeId) params = params.set('excludeId', excludeId);
    return this.http.get<{ unique: boolean }>('/api/policies/check-unique', { params });
  }

  savePolicy(id: string, input: PolicyInput, policyId?: string): Observable<Policy> {
    const url = this.accountUrl(id) + '/policies';
    return policyId
      ? this.http.patch<Policy>(url + '/' + encodeURIComponent(policyId), input)
      : this.http.post<Policy>(url, input);
  }

  reply(id: string, messageId: string, body: string): Observable<AccountMessage> {
    return this.http.post<AccountMessage>(
      this.accountUrl(id) + '/communications/' + encodeURIComponent(messageId) + '/replies',
      { body },
    );
  }

  apply(id: string, recommendationId: string): Observable<Recommendation> {
    return this.http.patch<Recommendation>(
      this.accountUrl(id) + '/recommendations/' + encodeURIComponent(recommendationId),
      { applied: true },
    );
  }

  private accountUrl(id: string): string {
    return '/api/accounts/' + encodeURIComponent(id);
  }
}
