import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { clickButton, typeInto } from '../../../../testing/dom';
import { ResetPassword } from './reset-password';

const OTPAUTH = 'otpauth://totp/Sale%20Project:seller?secret=JBSWY3DPEHPK3PXP&issuer=Sale%20Project';
const PASSWORD = 'correct-horse-battery';

describe('ResetPassword', () => {
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'reset-password', component: ResetPassword },
          { path: 'login', children: [] },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function page(): HTMLElement {
    return harness.routeNativeElement as HTMLElement;
  }

  async function open(verifyAnswer: object): Promise<void> {
    harness = await RouterTestingHarness.create('/reset-password?token=abc');
    http.expectOne('/api/auth/verify-reset-token').flush(verifyAnswer);
    await harness.fixture.whenStable();
  }

  async function submit(fields: Record<string, string>): Promise<void> {
    for (const [name, value] of Object.entries(fields)) {
      typeInto(page(), name, value);
    }
    page().querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  }

  it('removes the token from the address bar and verifies it', async () => {
    harness = await RouterTestingHarness.create('/reset-password?token=abc');

    const request = http.expectOne('/api/auth/verify-reset-token');
    expect(request.request.body).toEqual({ token: 'abc' });
    request.flush({ authenticatorConfirmed: true, otpauthUri: null });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/reset-password');
  });

  it('explains that the link is invalid or expired', async () => {
    harness = await RouterTestingHarness.create('/reset-password?token=abc');
    http.expectOne('/api/auth/verify-reset-token').flush(
      { status: 400, detail: 'Invalid or expired password reset link', code: 'AUTH_INVALID_RESET_TOKEN' },
      { status: 400, statusText: 'Bad Request' },
    );
    await harness.fixture.whenStable();

    expect(page().textContent).toContain('This link is invalid or expired');
    expect(page().querySelector('form')).toBeNull();
  });

  it('does not stay on "checking" when the link cannot be verified', async () => {
    harness = await RouterTestingHarness.create('/reset-password?token=abc');
    http.expectOne('/api/auth/verify-reset-token').flush(
      { status: 429, code: 'AUTH_RATE_LIMITED' },
      { status: 429, statusText: 'Too Many Requests', headers: new HttpHeaders({ 'Retry-After': '30' }) },
    );
    await harness.fixture.whenStable();

    expect(page().textContent).not.toContain('Checking the link');
    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Try again in 30 seconds');
  });

  it('shows other reset failures in the form', async () => {
    await open({ authenticatorConfirmed: true, otpauthUri: null });

    await submit({ newPassword: PASSWORD, confirmPassword: PASSWORD, totpCode: '123456' });
    http.expectOne('/api/auth/reset-password').flush(
      { status: 429, detail: 'Too many wrong authenticator codes, try again later', code: 'AUTH_MFA_LOCKED' },
      { status: 429, statusText: 'Too Many Requests' },
    );
    await harness.fixture.whenStable();

    expect(page().querySelector('[role="alert"]')?.textContent).toContain('Too many wrong authenticator codes');
    expect(page().querySelector('form')).not.toBeNull();
  });

  it('treats a link without token as invalid', async () => {
    harness = await RouterTestingHarness.create('/reset-password');

    http.expectNone('/api/auth/verify-reset-token');
    expect(page().textContent).toContain('This link is invalid or expired');
  });

  it('sets up the authenticator and shows the recovery codes only once', async () => {
    await open({ authenticatorConfirmed: false, otpauthUri: OTPAUTH });

    expect(page().querySelector<HTMLImageElement>('img.qr')?.src).toMatch(/^data:image\/gif;base64,/);
    expect(page().textContent).toContain('JBSWY3DPEHPK3PXP');
    expect(page().textContent).not.toContain('Use a recovery code');

    await submit({ newPassword: PASSWORD, confirmPassword: PASSWORD, totpCode: '123456' });
    const request = http.expectOne('/api/auth/reset-password');
    expect(request.request.body).toEqual({ token: 'abc', newPassword: PASSWORD, totpCode: '123456' });
    request.flush({ recoveryCodes: ['aaaaa-bbbbb-ccccc-ddddd', '11111-22222-33333-44444'] });
    await harness.fixture.whenStable();

    expect(page().textContent).toContain('aaaaa-bbbbb-ccccc-ddddd');
    expect(page().textContent).toContain('11111-22222-33333-44444');
    clickButton('I saved them');
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('accepts a recovery code instead of the authenticator code', async () => {
    await open({ authenticatorConfirmed: true, otpauthUri: null });

    expect(page().querySelector('img.qr')).toBeNull();
    page().querySelector<HTMLInputElement>('mat-checkbox input')!.click();
    await harness.fixture.whenStable();
    await submit({ newPassword: PASSWORD, confirmPassword: PASSWORD, recoveryCode: 'aaaaa-bbbbb-ccccc-ddddd' });

    const request = http.expectOne('/api/auth/reset-password');
    expect(request.request.body).toEqual({ token: 'abc', newPassword: PASSWORD, recoveryCode: 'aaaaa-bbbbb-ccccc-ddddd' });
    request.flush({ recoveryCodes: [] });
    await harness.fixture.whenStable();

    expect(TestBed.inject(Router).url).toBe('/login');
  });

  it('shows a wrong authenticator code on its field', async () => {
    await open({ authenticatorConfirmed: true, otpauthUri: null });

    await submit({ newPassword: PASSWORD, confirmPassword: PASSWORD, totpCode: '000000' });
    http.expectOne('/api/auth/reset-password').flush(
      { status: 401, detail: 'Invalid authenticator code', code: 'AUTH_INVALID_MFA_CODE' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await harness.fixture.whenStable();

    expect(page().querySelector('mat-error')?.textContent).toContain('Invalid authenticator code');
  });

  it('does not call the API when the passwords differ or are too short or too long', async () => {
    await open({ authenticatorConfirmed: true, otpauthUri: null });

    await submit({ newPassword: PASSWORD, confirmPassword: 'something-else-1', totpCode: '123456' });
    await submit({ newPassword: 'short', confirmPassword: 'short' });
    // 37 accented letters take 74 bytes in UTF-8, over the bcrypt limit of 72
    const accented = 'á'.repeat(37);
    await submit({ newPassword: accented, confirmPassword: accented });

    http.expectNone('/api/auth/reset-password');
  });
});
