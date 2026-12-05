import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NotificationsService {
  private readonly current = signal('');
  private timer?: ReturnType<typeof setTimeout>;
  readonly message = this.current.asReadonly();

  show(message: string): void {
    clearTimeout(this.timer);
    this.current.set(message);
    this.timer = setTimeout(() => this.current.set(''), 6500);
  }

  dismiss(): void {
    clearTimeout(this.timer);
    this.current.set('');
  }
}
