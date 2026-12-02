import { Context } from '@opentelemetry/api';
import { ReadableSpan, Span, SpanProcessor } from '@opentelemetry/sdk-trace-base';

/**
 * Tags every span of the browser with the session and user of the access token (its `sid` and `sub` claims),
 * the same tags the API puts on its spans, so a whole session can be found in Jaeger by `session.id`.
 */
export class SessionSpanProcessor implements SpanProcessor {
  constructor(private readonly accessToken: () => string | null) {}

  onStart(span: Span, _parentContext: Context): void {
    const claims = this.claims();
    if (typeof claims?.['sub'] === 'string') {
      span.setAttribute('user.id', claims['sub']);
    }
    if (typeof claims?.['sid'] === 'string') {
      span.setAttribute('session.id', claims['sid']);
    }
  }

  onEnd(_span: ReadableSpan): void {}

  forceFlush(): Promise<void> {
    return Promise.resolve();
  }

  shutdown(): Promise<void> {
    return Promise.resolve();
  }

  /** The payload of a JWT is only Base64URL-encoded, so it can be read without the key; nothing here trusts it. */
  private claims(): Record<string, unknown> | null {
    const payload = this.accessToken()?.split('.')[1];
    if (!payload) {
      return null;
    }
    try {
      return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    } catch {
      return null;
    }
  }
}
