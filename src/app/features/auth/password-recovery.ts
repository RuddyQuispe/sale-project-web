import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ResetPasswordResponse,
  VerifyResetTokenResponse,
} from '../../models/auth/password-recovery';

@Injectable({ providedIn: 'root' })
export class PasswordRecovery {
  private readonly http = inject(HttpClient);

  forgotPassword(request: ForgotPasswordRequest): Observable<void> {
    return this.http.post<void>('/api/auth/forgot-password', request);
  }

  verifyResetToken(token: string): Observable<VerifyResetTokenResponse> {
    return this.http.post<VerifyResetTokenResponse>('/api/auth/verify-reset-token', { token });
  }

  resetPassword(request: ResetPasswordRequest): Observable<ResetPasswordResponse> {
    return this.http.post<ResetPasswordResponse>('/api/auth/reset-password', request);
  }
}
