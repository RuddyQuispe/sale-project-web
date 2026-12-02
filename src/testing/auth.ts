import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { Session } from '../app/core/auth/session';
import { TokenResponse } from '../app/models/auth/token-response';

export function tokens(accessToken: string): TokenResponse {
  return {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: 900,
    user: { id: 1, username: 'seller', email: 'seller@example.com' },
  };
}

export function logIn(accessToken = 'access-1'): void {
  TestBed.inject(Session).login({ username: 'seller', password: 'secret' }).subscribe();
  TestBed.inject(HttpTestingController).expectOne('/api/auth/login').flush(tokens(accessToken));
}
