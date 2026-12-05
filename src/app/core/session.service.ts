import { HttpBackend, HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, shareReplay, tap } from 'rxjs';

export type Role = 'underwriter' | 'viewer';

interface SessionInfo {
  ready: boolean;
  openTasks: number;
}

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = new HttpClient(inject(HttpBackend));
  private readonly currentRole = signal<Role>(
    localStorage.getItem('diceus-role') === 'viewer' ? 'viewer' : 'underwriter',
  );
  private readonly taskCount = signal<number | null>(null);
  private handshake?: Observable<SessionInfo>;
  readonly role = this.currentRole.asReadonly();
  readonly canEdit = computed(() => this.role() === 'underwriter');
  readonly openTasks = this.taskCount.asReadonly();

  setRole(role: Role): void {
    localStorage.setItem('diceus-role', role);
    this.currentRole.set(role);
  }

  ready(refresh = false): Observable<SessionInfo> {
    // Let the browser receive its session cookie before any parallel feature requests.
    if (!this.handshake || refresh) {
      this.handshake = this.http.get<SessionInfo>('/api/session').pipe(
        tap((session) => this.taskCount.set(session.openTasks)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    }
    return this.handshake;
  }
}
