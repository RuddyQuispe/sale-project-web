import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { logIn } from '../testing/auth';
import { routes } from './app.routes';

describe('App routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('sends visitors without a session to login, remembering where they wanted to go', async () => {
    const harness = await RouterTestingHarness.create('/');

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2F');
    expect((harness.routeNativeElement as HTMLElement).querySelector('form')).not.toBeNull();
  });

  it('shows the home page and the user inside the shell after login', async () => {
    logIn();
    const harness = await RouterTestingHarness.create('/');
    const page = harness.routeNativeElement as HTMLElement;

    expect(page.querySelector('mat-toolbar')?.textContent).toContain('Sale Project');
    expect(page.querySelector('mat-toolbar')?.textContent).toContain('seller');
    expect(page.querySelector('h1')?.textContent).toContain('Welcome');
  });
});
