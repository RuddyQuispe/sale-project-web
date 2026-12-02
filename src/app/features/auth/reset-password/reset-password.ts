import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import qrcode from 'qrcode-generator';
import { filter, take } from 'rxjs';

import { detailOf } from '../../../core/http/problem';
import { ResetPasswordRequest, VerifyResetTokenResponse } from '../../../models/auth/password-recovery';
import { PasswordRecovery } from '../password-recovery';

/** `unverified`: the link could not be checked (rate limit, server down), so it may still be valid. */
type Step = 'checking' | 'unverified' | 'invalid' | 'form' | 'codes';

/** Same format as the API: four groups of five hexadecimal digits, dashes optional. */
const RECOVERY_CODE = /^[0-9a-fA-F]{5}(-?[0-9a-fA-F]{5}){3}$/;

/** bcrypt ignores what comes after 72 bytes, and an accented letter takes two of them in UTF-8. */
function atMost72Bytes(control: AbstractControl<string>): ValidationErrors | null {
  return new TextEncoder().encode(control.value).length > 72 ? { tooLong: true } : null;
}

function samePasswords(group: AbstractControl): ValidationErrors | null {
  return group.get('newPassword')!.value === group.get('confirmPassword')!.value ? null : { passwordsDiffer: true };
}

@Component({
  selector: 'app-reset-password',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './reset-password.html',
  styleUrls: ['../auth-card.scss', './reset-password.scss'],
})
export class ResetPassword {
  private readonly recovery = inject(PasswordRecovery);
  private readonly router = inject(Router);
  /** Kept in memory only: it is removed from the address bar so it stays out of the history and the Referer header. */
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');

  protected readonly step = signal<Step>('checking');
  protected readonly setup = signal<VerifyResetTokenResponse | null>(null);
  protected readonly recoveryCodes = signal<string[]>([]);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Drawn in the browser: the URI holds the authenticator secret and must never go to a QR web service. */
  protected readonly qrImage = computed(() => {
    const uri = this.setup()?.otpauthUri;
    if (!uri) {
      return null;
    }
    const qr = qrcode(0, 'M');
    qr.addData(uri);
    qr.make();
    return qr.createDataURL(4, 8);
  });
  /** For authenticator apps that cannot scan. */
  protected readonly manualKey = computed(() => {
    const uri = this.setup()?.otpauthUri;
    return uri ? new URL(uri).searchParams.get('secret') : null;
  });

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(12), atMost72Bytes]],
      confirmPassword: [''],
      useRecoveryCode: [false],
      totpCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
      recoveryCode: [{ value: '', disabled: true }, [Validators.required, Validators.pattern(RECOVERY_CODE)]],
    },
    { validators: samePasswords },
  );

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        take(1),
      )
      .subscribe(() => void this.router.navigate([], { replaceUrl: true }));

    this.form.controls.useRecoveryCode.valueChanges.pipe(takeUntilDestroyed()).subscribe((useRecoveryCode) => {
      const { totpCode, recoveryCode } = this.form.controls;
      (useRecoveryCode ? totpCode : recoveryCode).disable();
      (useRecoveryCode ? recoveryCode : totpCode).enable();
    });

    if (this.token === null) {
      this.step.set('invalid');
      return;
    }
    this.verify();
  }

  protected verify(): void {
    this.step.set('checking');
    this.error.set(null);
    this.recovery.verifyResetToken(this.token!).subscribe({
      next: (setup) => {
        this.setup.set(setup);
        this.step.set('form');
      },
      error: (error: HttpErrorResponse) => {
        if (error.error?.code === 'AUTH_INVALID_RESET_TOKEN') {
          this.step.set('invalid');
        } else {
          this.error.set(detailOf(error));
          this.step.set('unverified');
        }
      },
    });
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.recovery.resetPassword(this.request()).subscribe({
      next: (response) => {
        if (response.recoveryCodes.length === 0) {
          void this.router.navigate(['/login']);
          return;
        }
        this.recoveryCodes.set(response.recoveryCodes);
        this.step.set('codes');
      },
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.fail(error);
      },
    });
  }

  protected finish(): void {
    void this.router.navigate(['/login']);
  }

  private request(): ResetPasswordRequest {
    const { newPassword, useRecoveryCode, totpCode, recoveryCode } = this.form.getRawValue();
    return useRecoveryCode
      ? { token: this.token!, newPassword, recoveryCode }
      : { token: this.token!, newPassword, totpCode };
  }

  private fail(error: HttpErrorResponse): void {
    const code = error.error?.code;
    if (code === 'AUTH_INVALID_RESET_TOKEN') {
      this.step.set('invalid');
    } else if (code === 'AUTH_INVALID_MFA_CODE') {
      const field = this.form.controls.useRecoveryCode.value ? this.form.controls.recoveryCode : this.form.controls.totpCode;
      field.setErrors({ wrong: true });
      field.markAsTouched();
    } else {
      this.error.set(detailOf(error));
    }
  }
}
