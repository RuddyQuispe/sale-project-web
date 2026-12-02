import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { logIn, tokens } from '../../../testing/auth';
import { Session } from './session';

describe('Session', () => {
  let session: Session;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    session = TestBed.inject(Session);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('keeps the user and the access token after login', () => {
    session.login({ username: 'seller', password: 'secret' }).subscribe();

    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'seller', password: 'secret' });
    request.flush(tokens('access-1'));

    expect(session.isLoggedIn()).toBe(true);
    expect(session.accessToken()).toBe('access-1');
    expect(session.user()?.username).toBe('seller');
  });

  it('sends a single refresh request for simultaneous callers', () => {
    const received: string[] = [];
    session.refresh().subscribe((response) => received.push(response.access_token));
    session.refresh().subscribe((response) => received.push(response.access_token));

    http.expectOne('/api/auth/refresh').flush(tokens('access-2'));

    expect(received).toEqual(['access-2', 'access-2']);
    expect(session.accessToken()).toBe('access-2');
  });

  it('ends the session when the refresh is rejected', () => {
    logIn();

    session.refresh().subscribe({ error: () => undefined });
    http.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(session.isLoggedIn()).toBe(false);
    expect(session.user()).toBeNull();
  });

  it('ends the session on logout, even if the server cannot be reached', () => {
    logIn();

    let completed = false;
    session.logout().subscribe({ complete: () => (completed = true) });
    const request = http.expectOne('/api/auth/logout');
    expect(request.request.method).toBe('POST');
    request.error(new ProgressEvent('network error'));

    expect(completed).toBe(true);
    expect(session.isLoggedIn()).toBe(false);
  });
});
