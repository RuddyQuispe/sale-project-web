import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { typeInto } from '../../../../testing/dom';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let fixture: ComponentFixture<ForgotPassword>;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ForgotPassword);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  function page(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function send(email: string): void {
    typeInto(page(), 'email', email);
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
  }

  it('gives the same answer whether or not the email is registered', async () => {
    send('seller@example.com');

    const request = http.expectOne('/api/auth/forgot-password');
    expect(request.request.body).toEqual({ email: 'seller@example.com' });
    request.flush(null, { status: 202, statusText: 'Accepted' });
    await fixture.whenStable();

    expect(page().textContent).toContain('If the email is registered, you will receive a link');
    expect(page().querySelector('form')).toBeNull();
  });

  it('tells how long to wait when there were too many requests', async () => {
    send('seller@example.com');

    http.expectOne('/api/auth/forgot-password').flush(
      { status: 429, code: 'AUTH_RATE_LIMITED' },
      { status: 429, statusText: 'Too Many Requests', headers: new HttpHeaders({ 'Retry-After': '30' }) },
    );
    await fixture.whenStable();

    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Try again in 30 seconds');
  });

  it('does not call the API with an invalid email', () => {
    send('not-an-email');

    http.expectNone('/api/auth/forgot-password');
  });
});
