import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  OnDestroy,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  AsyncValidatorFn,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, finalize, map, of, switchMap, timer } from 'rxjs';
import { SessionService } from '../../../core/session.service';
import { AccountApi } from '../data-access/account-api.service';
import { AccountStore } from '../data-access/account.store';
import { PolicyInput } from '../data-access/account.models';

export function uniqueNumber(api: AccountApi, excludeId?: string): AsyncValidatorFn {
  return (control) =>
    timer(280).pipe(
      switchMap(() => api.checkNumber(String(control.value), excludeId)),
      map((result) => (result.unique ? null : { duplicate: true })),
      catchError(() => of({ checkUnavailable: true })),
    );
}

export function datesInOrder(group: AbstractControl): ValidationErrors | null {
  const { effective, expiration, status } = group.value;
  if (status === 'Pending' && !effective && !expiration) return null;
  if (!effective || !expiration) return { datesRequired: true };
  return expiration > effective ? null : { dateOrder: true };
}

@Component({
  selector: 'app-policy-editor',
  imports: [ReactiveFormsModule],
  templateUrl: './policy-editor.html',
  styleUrl: './policy-editor.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PolicyEditor implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(AccountStore);
  private readonly api = inject(AccountApi);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly destroyRef = inject(DestroyRef);
  protected readonly session = inject(SessionService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('editor');
  private returnFocus: HTMLElement | null = null;
  protected readonly policyId = this.route.snapshot.paramMap.get('policyId');
  protected readonly previous = this.store.detail()?.policies.find((p) => p.id === this.policyId);
  protected readonly missing = this.policyId !== null && !this.previous;
  protected readonly saving = signal(false);
  protected readonly feedback = signal('');
  protected readonly form = this.fb.group(
    {
      policyNo: this.fb.control(this.previous?.policyNo ?? '', {
        validators: [Validators.required, Validators.pattern(/^[\w-]{1,60}$/)],
        asyncValidators: [uniqueNumber(this.api, this.previous?.id)],
      }),
      lob: this.fb.control(this.previous?.lob ?? '', [
        Validators.required,
        Validators.pattern(/\S/),
        Validators.maxLength(120),
      ]),
      premium: this.fb.control<number | null>(this.previous?.premium ?? null, [
        Validators.required,
        Validators.min(0.01),
        Validators.max(1e15),
      ]),
      effective: this.fb.control(this.previous?.effective ?? ''),
      expiration: this.fb.control(this.previous?.expiration ?? ''),
      status: this.fb.control(this.previous?.status ?? 'Active', Validators.required),
    },
    { validators: datesInOrder },
  );

  constructor() {
    afterNextRender(() => {
      this.returnFocus =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      this.dialog().nativeElement.showModal();
    });
  }

  ngOnDestroy(): void {
    if (this.dialog().nativeElement.open) this.dialog().nativeElement.close();
    this.returnFocus?.focus({ preventScroll: true });
  }

  protected close(): void {
    if (!this.saving())
      void this.router.navigate(['/accounts', this.store.id()], { preserveFragment: true });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.status !== 'VALID' || !this.session.canEdit() || this.saving() || this.missing)
      return;
    const value = this.form.getRawValue();
    if (value.premium === null) return;
    const existing = this.previous;
    const originalPremium = existing?.originalPremium ?? value.premium;
    const input: PolicyInput = {
      ...value,
      policyNo: value.policyNo.trim(),
      lob: value.lob.trim(),
      premium: value.premium,
      originalPremium,
      lossRatio: existing?.lossRatio ?? null,
      insuredValue: existing?.insuredValue ?? 0,
      expiringTech: existing?.expiringTech ?? 0,
      renewalToTech: existing?.renewalToTech ?? 0,
      renewalTech: existing?.renewalTech ?? 0,
      rateChange: originalPremium ? (value.premium / originalPremium - 1) * 100 : 0,
    };
    this.feedback.set('');
    this.saving.set(true);
    this.store
      .save(input, existing)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.saving.set(false)),
      )
      .subscribe({
        next: () =>
          void this.router.navigate(['/accounts', this.store.id()], { preserveFragment: true }),
        error: () =>
          this.feedback.set('Your changes could not be saved. Your draft is still here.'),
      });
  }
}
