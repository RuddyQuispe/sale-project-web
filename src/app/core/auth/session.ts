import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap } from 'rxjs';

import { LoginRequest } from '../../models/auth/login-request';
import { TokenResponse } from '../../models/auth/token-response';
import { User } from '../../models/auth/user';

/** Keeps the access token in memory only, so a script injected into the page cannot read it from storage. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);
  private readonly currentToken = signal<string | null>(null);
  private readonly currentUser = signal<User | null>(null);
  private refreshInProgress: Observable<TokenResponse> | null = null;

  readonly accessToken = this.currentToken.asReadonly();
  readonly user = this.currentUser.asReadonly();
  readonly isLoggedIn = computed(() => this.currentToken() !== null);

  login(request: LoginRequest): Observable<User> {
    return this.http.post<TokenResponse>('/api/auth/login', request).pipe(
      tap((response) => this.start(response)),
      map((response) => response.user),
    );
  }

  /**
   * Callers that ask at the same time share one request: the server rotates the refresh token and
   * revokes every session of the user when an already used one comes back.
   */
  refresh(): Observable<TokenResponse> {
    if (this.refreshInProgress === null) {
      this.refreshInProgress = this.http.post<TokenResponse>('/api/auth/refresh', null).pipe(
        tap({ next: (response) => this.start(response), error: () => this.clear() }),
        finalize(() => (this.refreshInProgress = null)),
        shareReplay(1),
      );
    }
    return this.refreshInProgress;
  }

  /** The user always ends logged out here, even when the server cannot be reached. */
  logout(): Observable<void> {
    return this.http.post<void>('/api/auth/logout', null).pipe(
      catchError(() => of(undefined)),
      map(() => undefined),
      tap(() => this.clear()),
    );
  }

  private start(response: TokenResponse): void {
    this.currentToken.set(response.access_token);
    this.currentUser.set(response.user);
  }

  private clear(): void {
    this.currentToken.set(null);
    this.currentUser.set(null);
  }
}
