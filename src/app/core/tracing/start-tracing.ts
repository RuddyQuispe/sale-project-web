import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { registerInstrumentations } from '@opentelemetry/instrumentation';
import { FetchInstrumentation } from '@opentelemetry/instrumentation-fetch';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { BatchSpanProcessor } from '@opentelemetry/sdk-trace-base';
import { WebTracerProvider } from '@opentelemetry/sdk-trace-web';

import { SessionSpanProcessor } from './session-span-processor';

/** Same origin as the app: the dev proxy and nginx forward it to the OTLP endpoint of Jaeger. */
const TRACES_PATH = '/v1/traces';

/**
 * Traces every fetch of the app: each call gets a browser span and a `traceparent` header, so the API adds its spans
 * to the same trace. Every trace is recorded: the API follows the decision of the browser, which starts the trace.
 */
export function startTracing(accessToken: () => string | null): void {
  const provider = new WebTracerProvider({
    resource: resourceFromAttributes({ 'service.name': 'sale-project-web' }),
    spanProcessors: [
      new SessionSpanProcessor(accessToken),
      new BatchSpanProcessor(new OTLPTraceExporter({ url: `${location.origin}${TRACES_PATH}` })),
    ],
  });
  provider.register();
  registerInstrumentations({
    instrumentations: [
      new FetchInstrumentation({
        // Sending the spans is a fetch too; tracing it would create a span for every export, forever
        ignoreUrls: [new RegExp(`${TRACES_PATH}$`)],
        // Keeps the browser's buffer of resource timings from filling up after many requests
        clearTimingResources: true,
      }),
    ],
  });
}
