import { InMemorySpanExporter, SimpleSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';

import { SessionSpanProcessor } from './session-span-processor';

/** Builds an unsigned JWT: only its payload matters here. */
function tokenWith(claims: object): string {
  const payload = btoa(JSON.stringify(claims)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `header.${payload}.signature`;
}

describe('SessionSpanProcessor', () => {
  let token: string | null;
  let exporter: InMemorySpanExporter;
  let provider: WebTracerProvider;

  beforeEach(() => {
    token = null;
    exporter = new InMemorySpanExporter();
    provider = new WebTracerProvider({
      spanProcessors: [new SessionSpanProcessor(() => token), new SimpleSpanProcessor(exporter)],
    });
  });

  function recordSpan(): Record<string, unknown> {
    provider.getTracer('test').startSpan('fetch').end();
    return exporter.getFinishedSpans()[0].attributes;
  }

  it('tags spans with the session and user of the access token', () => {
    token = tokenWith({ sub: '42', sid: 'f86587e2-b4ff-49f4-a461-998ff040b821' });

    expect(recordSpan()).toEqual({ 'session.id': 'f86587e2-b4ff-49f4-a461-998ff040b821', 'user.id': '42' });
  });

  it('tags only the user when the token has no session', () => {
    token = tokenWith({ sub: '42' });

    expect(recordSpan()).toEqual({ 'user.id': '42' });
  });

  it('leaves spans untagged when nobody is logged in', () => {
    expect(recordSpan()).toEqual({});
  });

  it('leaves spans untagged when the token cannot be read', () => {
    token = 'not-a-jwt';

    expect(recordSpan()).toEqual({});
  });
});
