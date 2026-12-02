import { EnvironmentProviders, inject, provideAppInitializer } from '@angular/core';

import { Session } from '../auth/session';

/**
 * Starts tracing the fetches of the app. OpenTelemetry is loaded as a separate chunk so it does not slow down the first
 * screen; the requests sent before it loads (the startup session refresh) are not traced.
 */
export function provideTracing(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const session = inject(Session);
    import('./start-tracing')
      .then(({ startTracing }) => startTracing(() => session.accessToken()))
      .catch((error) => console.error('Tracing could not start', error));
  });
}
