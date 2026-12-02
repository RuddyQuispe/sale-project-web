import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { tokens } from '../../../../testing/auth';
import { Login } from './login';

describe('Login', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'login', component: Login }, { path: '**', children: [] }]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/login?returnUrl=%2Forders');
  });

  afterEach(() => http.verify());

  function submit(username: string, password: string): void {
    const page = harness.routeNativeElement as HTMLElement;
    for (const [name, value] of [['username', username], ['password', password]]) {
      const input = page.querySelector<HTMLInputElement>(`input[formControlName="${name}"]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
  }

  function shownError(): string | undefined {
    return (harness.routeNativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent?.trim();
  }

  it('goes to the page the user wanted after login', async () => {
    submit('seller', 'secret');
    http.expectOne('/api/auth/login').flush(tokens('access-1'));
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/orders');
  });

  it('shows the message of the server when the credentials are wrong', () => {
    submit('seller', 'wrong');
    http.expectOne('/api/auth/login').flush(
      { status: 401, detail: 'Invalid username or password', code: 'AUTH_INVALID_CREDENTIALS' },
      { status: 401, statusText: 'Unauthorized' },
    );
    harness.detectChanges();

    expect(shownError()).toBe('Invalid username or password');
  });

  it('tells how long to wait when there were too many attempts', () => {
    submit('seller', 'wrong');
    http.expectOne('/api/auth/login').flush(
      { status: 429, code: 'AUTH_RATE_LIMITED' },
      { status: 429, statusText: 'Too Many Requests', headers: new HttpHeaders({ 'Retry-After': '42' }) },
    );
    harness.detectChanges();

    expect(shownError()).toBe('Too many attempts. Try again in 42 seconds.');
  });

  it('does not call the server while a field is empty', () => {
    submit('seller', '');

    http.expectNone('/api/auth/login');
  });
});
