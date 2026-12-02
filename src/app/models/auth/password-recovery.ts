export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyResetTokenRequest {
  token: string;
}

/** `otpauthUri` comes only while the authenticator is not set up yet, to show its QR code. */
export interface VerifyResetTokenResponse {
  authenticatorConfirmed: boolean;
  otpauthUri: string | null;
}

/** Exactly one of `totpCode` or `recoveryCode`. */
export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  totpCode?: string;
  recoveryCode?: string;
}

/** Recovery codes come only when the authenticator was set up in this reset. */
export interface ResetPasswordResponse {
  recoveryCodes: string[];
}
