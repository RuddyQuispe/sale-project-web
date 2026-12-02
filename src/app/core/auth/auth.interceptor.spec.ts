import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';

import { logIn, tokens } from '../../../testing/auth';
import { authInterceptor } from './auth.interceptor';
import { Session } from './session';

describe('authInterceptor', () => {
  let client: HttpClient;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the access token to the API but not to the auth endpoints', () => {
    logIn('access-1');

    client.get('/api/orders').subscribe();
    client.post('/api/auth/refresh', null).subscribe();

    expect(http.expectOne('/api/orders').request.headers.get('Authorization')).toBe('Bearer access-1');
    expect(http.expectOne('/api/auth/refresh').request.headers.has('Authorization')).toBe(false);
  });

  it('refreshes the session and retries once when the access token expired', () => {
    logIn('expired');
    let body: unknown;

    client.get('/api/orders').subscribe((response) => (body = response));
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush(tokens('access-2'));
    const retry = http.expectOne('/api/orders');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer access-2');
    retry.flush([{ id: 7 }]);

    expect(body).toEqual([{ id: 7 }]);
  });

  it('uses one refresh for requests that fail at the same time', () => {
    logIn('expired');

    client.get('/api/orders').subscribe();
    client.get('/api/inventory/products').subscribe();
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/inventory/products').flush(null, { status: 401, statusText: 'Unauthorized' });

    http.expectOne('/api/auth/refresh').flush(tokens('access-2'));
    http.expectOne('/api/orders').flush([]);
    http.expectOne('/api/inventory/products').flush([]);
  });

  it('ends the session and goes to login when the refresh fails', () => {
    logIn('expired');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    let status: number | undefined;

    client.get('/api/orders').subscribe({ error: (error) => (status = error.status) });
    http.expectOne('/api/orders').flush(null, { status: 401, statusText: 'Unauthorized' });
    http.expectOne('/api/auth/refresh').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
    expect(TestBed.inject(Session).isLoggedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { returnUrl: '/' } });
  });
});
