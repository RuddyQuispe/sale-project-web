import { HttpErrorResponse } from '@angular/common/http';

/** Message for the user from an RFC 9457 problem answer, with a fallback when the server gave none. */
export function detailOf(error: HttpErrorResponse): string {
  const retryAfter = error.headers?.get('Retry-After');
  if (error.status === 429 && retryAfter) {
    return `Too many attempts. Try again in ${retryAfter} seconds.`;
  }
  return error.error?.detail ?? 'Something went wrong. Try again later.';
}
