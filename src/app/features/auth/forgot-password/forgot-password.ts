import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';

import { detailOf } from '../../../core/http/problem';
import { PasswordRecovery } from '../password-recovery';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  templateUrl: './forgot-password.html',
  styleUrl: '../auth-card.scss',
})
export class ForgotPassword {
  private readonly recovery = inject(PasswordRecovery);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });
  protected readonly sent = signal(false);
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  protected send(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.sending.set(true);
    this.error.set(null);
    this.recovery.forgotPassword(this.form.getRawValue()).subscribe({
      next: () => this.sent.set(true),
      error: (error: HttpErrorResponse) => {
        this.sending.set(false);
        this.error.set(detailOf(error));
      },
    });
  }
}
