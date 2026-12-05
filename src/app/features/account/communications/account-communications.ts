import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { SessionService } from '../../../core/session.service';
import { IconComponent } from '../../../shared/icon.component';
import { AccountMessage } from '../data-access/account.models';
import { AccountStore } from '../data-access/account.store';

@Component({
  selector: 'app-account-communications',
  imports: [DatePipe, IconComponent, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-communications.html',
  styleUrl: './account-communications.scss',
})
export class AccountCommunications {
  readonly messages = input.required<AccountMessage[]>();
  protected readonly session = inject(SessionService);
  private readonly store = inject(AccountStore);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly query = signal('');
  protected readonly status = signal('');
  protected readonly filterOpen = signal(false);
  protected readonly grouped = signal(false);
  protected readonly active = signal<{ id: string; mode: 'thread' | 'reply' | 'files' } | null>(
    null,
  );
  protected readonly posting = signal(false);
  protected readonly error = signal('');
  protected readonly reply = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(5000)],
  });
  protected readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly current = computed(() =>
    this.messages().find((m) => m.id === this.active()?.id),
  );
  protected readonly groups = computed(() => {
    const term = this.query().trim().toLowerCase();
    const filtered = this.messages().filter(
      (m) =>
        (!this.status() || (m.badge || '') === this.status()) &&
        [m.title, m.author, m.body, ...(m.replies ?? []).map((r) => r.body)].some((value) =>
          value.toLowerCase().includes(term),
        ),
    );
    if (this.grouped()) {
      return Array.from(new Set(filtered.map((m) => m.author)), (label) => ({
        label,
        messages: filtered.filter((m) => m.author === label),
      }));
    }
    const half = Math.ceil(filtered.length / 2);
    return [filtered.slice(0, half), filtered.slice(half)]
      .filter((column) => column.length)
      .map((messages) => ({ label: '', messages }));
  });

  protected open(id: string, mode: 'thread' | 'reply' | 'files'): void {
    this.active.set({ id, mode });
    this.reply.reset();
    this.error.set('');
    this.dialog().nativeElement.showModal();
  }

  protected post(): void {
    const current = this.current();
    if (!current || !this.session.canEdit() || this.reply.invalid || this.posting()) return;
    this.posting.set(true);
    this.error.set('');
    this.store
      .reply(current.id, this.reply.value.trim())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.posting.set(false)),
      )
      .subscribe({
        next: () => {
          this.reply.reset();
          this.active.set({ id: current.id, mode: 'thread' });
        },
        error: () => this.error.set('Your reply could not be sent. Please try again.'),
      });
  }

  protected download(file: AccountMessage['attachments'][number]): void {
    const prefix = 'data:text/plain;charset=utf-8,';
    if (!file.url.startsWith(prefix)) return;
    const url = URL.createObjectURL(
      new Blob([decodeURIComponent(file.url.slice(prefix.length))], { type: 'text/plain' }),
    );
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
