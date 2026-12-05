import { AfterViewInit, ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, map, Observable, of, startWith, Subject, switchMap } from 'rxjs';
import { DashboardApi } from './data-access/dashboard-api.service';
import { AccountRow, DashboardAction, WorkItem } from './data-access/dashboard.models';

type Saved = { accountName: string } | { workItem: WorkItem };
const requiredText = [Validators.required, Validators.pattern(/\S/), Validators.maxLength(120)];

@Component({
  selector: 'app-dashboard-action',
  imports: [ReactiveFormsModule],
  template: `
    <dialog #dialog aria-labelledby="dialog-title" (close)="closed.emit()" (cancel)="cancel($event)">
      <header><h2 id="dialog-title">{{action()}}</h2><button type="button" class="dismiss" aria-label="Close dialog" [disabled]="saving()" (click)="dialog.close()">×</button></header>
      @if (action() === 'New account') {
        <form [formGroup]="account" (ngSubmit)="saveAccount()">
          <label>Account name<input autofocus formControlName="name" maxlength="120" required /></label>
          <label>Segment<input formControlName="segment" placeholder="e.g. Mid-Market" maxlength="120" required /></label>
          <label>Line<input formControlName="line" placeholder="e.g. Marine Cargo" maxlength="120" required /></label>
          <label>Broker<input formControlName="broker" maxlength="120" required /></label>
          @if (account.invalid && account.touched) {<p class="error" role="status">Enter an account name, segment, line, and broker.</p>}
          @if (error()) {<p class="error" role="alert">{{error()}}</p>}
          <footer><button type="button" [disabled]="saving()" (click)="dialog.close()">Cancel</button><button type="submit" class="primary" [disabled]="saving() || account.invalid">{{saving() ? 'Saving…' : 'Create account'}}</button></footer>
        </form>
      } @else {
        <form [formGroup]="work" (ngSubmit)="saveWork()">
          <p class="hint">{{description()}}</p>
          <label>Account<select autofocus formControlName="accountId" required>
            <option value="">{{loadingAccounts() ? 'Loading accounts…' : 'Choose an account'}}</option>
            @for (option of options(); track option.id) {<option [value]="option.id">{{option.name}}</option>}
          </select></label>
          @if (optionsFailed()) {<p class="error" role="alert">Accounts could not load. <button type="button" (click)="loadOptions.next()">Retry</button></p>}
          @if (work.controls.accountId.invalid && work.controls.accountId.touched) {<p class="error">Choose an account.</p>}
          <label>{{action() === 'Documents Upload' ? 'Document description' : 'Request details'}}<textarea formControlName="details" rows="3" maxlength="2000" required></textarea></label>
          @if (work.controls.details.invalid && work.controls.details.touched) {<p class="error">Enter the details of your request.</p>}
          @if (action() === 'Documents Upload') {
            <label>Attachment<input #upload type="file" accept=".txt,.pdf,.png,.jpg,.jpeg" required (change)="chooseFile(upload.files?.item(0) ?? null)" /></label>
            <small>PDF, text, PNG, or JPEG, up to 64 KB.</small>
          }
          @if (error()) {<p class="error" role="alert">{{error()}}</p>}
          <footer><button type="button" [disabled]="saving()" (click)="dialog.close()">Cancel</button><button type="submit" class="primary" [disabled]="saving() || work.invalid || (action() === 'Documents Upload' && !file())">{{saving() ? 'Saving…' : action() === 'Documents Upload' ? 'Upload document' : 'Add to work queue'}}</button></footer>
        </form>
      }
    </dialog>
  `,
  styleUrl: './dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActionDialog implements AfterViewInit {
  private readonly api = inject(DashboardApi);
  private readonly destroy = inject(DestroyRef);
  private readonly builder = inject(FormBuilder).nonNullable;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly action = input.required<DashboardAction>();
  readonly closed = output<void>();
  readonly saved = output<Saved>();
  readonly options = signal<AccountRow[]>([]);
  readonly optionsFailed = signal(false);
  readonly loadingAccounts = signal(false);
  readonly file = signal<File | null>(null);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly loadOptions = new Subject<void>();
  readonly account = this.builder.group({
    name: ['', requiredText], segment: ['', requiredText], line: ['', requiredText], broker: ['', requiredText],
  });
  readonly work = this.builder.group({
    accountId: ['', Validators.required], details: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(2000)]],
  });

  ngAfterViewInit(): void {
    this.dialog().nativeElement.showModal();
    if (this.action() === 'New account') return;
    this.loadOptions.pipe(startWith(undefined), switchMap(() => {
      this.loadingAccounts.set(true);
      this.optionsFailed.set(false);
      return this.api.accountOptions().pipe(map(page => page.items), catchError(() => {
        this.optionsFailed.set(true);
        return of([]);
      }));
    }), takeUntilDestroyed(this.destroy)).subscribe(options => {
      this.options.set(options);
      this.loadingAccounts.set(false);
    });
  }

  description(): string {
    switch (this.action()) {
      case 'New Submission': return 'Send a submission to your work queue for review.';
      case 'Quote Builder': return 'Request a quote for an account. The request will appear in your work queue.';
      case 'Risks Models': return 'Request a risk model review for an account.';
      case 'Documents Upload': return 'Attach a document to a new work item.';
      default: return '';
    }
  }

  cancel(event: Event): void {
    if (this.saving()) event.preventDefault();
  }

  chooseFile(file: File | null): void {
    this.error.set('');
    if (file && (file.size > 65_536 || !/\.(pdf|txt|png|jpe?g)$/i.test(file.name))) {
      this.file.set(null);
      this.error.set('Choose a supported file no larger than 64 KB.');
    } else this.file.set(file);
  }

  saveAccount(): void {
    if (this.account.invalid || this.saving()) return;
    const data = this.account.getRawValue();
    this.submit(this.api.createAccount({
      name: data.name.trim(), line: data.line.trim(), segment: data.segment.trim(), broker: data.broker.trim(),
    }).pipe(map(account => ({ accountName: account.name }))));
  }

  saveWork(): void {
    if (this.work.invalid || this.saving()) return;
    const file = this.file();
    if (this.action() === 'Documents Upload' && !file) return;
    const attachment = file ? this.readFile(file) : of(undefined);
    const { accountId, details } = this.work.getRawValue();
    this.submit(attachment.pipe(switchMap(attachment => this.api.createWorkItem({
      accountId, type: this.action(), details: details.trim(), attachment,
    })), map(workItem => ({ workItem }))));
  }

  private readFile(file: File): Observable<WorkItem['attachment']> {
    return new Observable(subscriber => {
      const reader = new FileReader();
      reader.onload = () => {
        subscriber.next({ name: file.name, contentType: file.type || 'application/octet-stream', content: String(reader.result) });
        subscriber.complete();
      };
      reader.onerror = () => subscriber.error(new Error('File could not be read.'));
      reader.readAsDataURL(file);
      return () => { if (reader.readyState === FileReader.LOADING) reader.abort(); };
    });
  }

  private submit(request: Observable<Saved>): void {
    this.saving.set(true);
    this.error.set('');
    request.pipe(takeUntilDestroyed(this.destroy), finalize(() => this.saving.set(false))).subscribe({
      next: result => {
        this.dialog().nativeElement.close();
        this.saved.emit(result);
      },
      error: () => this.error.set('The request could not be saved. Your entries are here so you can try again.'),
    });
  }
}
