import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WorkspaceEvents {
  private readonly queue = signal(0);
  private readonly accounts = signal(0);
  readonly queueRevision = this.queue.asReadonly();
  readonly accountsRevision = this.accounts.asReadonly();

  queueChanged(): void {
    this.queue.update((revision) => revision + 1);
  }

  accountsChanged(): void {
    this.accounts.update((revision) => revision + 1);
  }
}
