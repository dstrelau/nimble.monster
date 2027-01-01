import { type Attributes, SpanKind } from "@opentelemetry/api";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import type { ReadableSpan } from "@opentelemetry/sdk-trace";

const diagnosticAttributes = [
  "http.request.method",
  "http.response.status_code",
  "http.method", // Next.js still uses the legacy HTTP keys.
  "http.status_code",
  "next.rsc",
  "error.type",
  "error.code",
  "exception.retryable",
  "entity.type",
  "cache.hit",
  "generation.allowed",
  "generation.denied",
  "generation.in_progress",
  "image.generation_time_ms",
  "response.status",
  "renderer.request.type",
  "renderer.request.duration_ms",
  "renderer.request.aborted",
  "renderer.entity.type",
  "renderer.outcome",
  "renderer.queue.size",
  "renderer.queue.capacity",
  "renderer.queue.wait_ms",
  "renderer.output.bytes",
  "page.render.phase",
  "page.response.status_code",
  "page.navigation.duration_ms",
  "page.screenshot.duration_ms",
  "page.error.count",
  "process.memory.rss.start",
  "process.memory.rss.end",
  "process.memory.heap_used.start",
  "process.memory.heap_used.end",
  "system.memory.cgroup.start",
  "system.memory.cgroup.end",
];

const cspDirectives = new Set([
  "base-uri",
  "connect-src",
  "default-src",
  "font-src",
  "form-action",
  "frame-ancestors",
  "frame-src",
  "img-src",
  "object-src",
  "script-src",
  "script-src-attr",
  "script-src-elem",
  "style-src",
  "style-src-attr",
  "style-src-elem",
]);

// These tracers name their operations in code, independently of request data.
const appScopes = new Set([
  "auth",
  "entity-image-renderer",
  "entity-images",
  "image-generation",
  "image-route-handler",
  "item-image-route",
  "monster-artwork",
  "nimble.image-renderer",
]);

export class DiagnosticTraceExporter extends OTLPTraceExporter {
  override export(
    spans: ReadableSpan[],
    callback: Parameters<OTLPTraceExporter["export"]>[1]
  ): void {
    super.export(
      spans.map((span): ReadableSpan => {
        const source = span.attributes;
        const attributes: Attributes = {};
        for (const key of diagnosticAttributes) {
          if (source[key] !== undefined) attributes[key] = source[key];
        }
        const directive = source["csp.effective_directive"];
        if (typeof directive === "string" && cspDirectives.has(directive)) {
          attributes["csp.effective_directive"] = directive;
        }
        const disposition = source["csp.disposition"];
        if (disposition === "enforce" || disposition === "report") {
          attributes["csp.disposition"] = disposition;
        }

        // Use Next's matched route template, never a raw pathname or URL. Its
        // fetch span names can contain entire URLs, so use the operation type.
        const scope = span.instrumentationScope.name;
        const nextType =
          scope === "next.js" ? source["next.span_type"] : undefined;
        if (typeof nextType === "string")
          attributes["next.span_type"] = nextType;
        const route =
          span.kind === SpanKind.SERVER &&
          (scope === "next.js" ||
            scope === "@opentelemetry/instrumentation-http")
            ? source["http.route"]
            : nextType === "AppRouteRouteHandlers.runHandler" ||
                nextType === "AppRender.getBodyResult"
              ? source["next.route"]
              : undefined;
        const routeTemplate =
          typeof route === "string" && /^\/(?!\/)[\w%./()[\]-]*$/.test(route)
            ? route
            : undefined;
        if (routeTemplate) attributes["http.route"] = routeTemplate;

        const method = source["http.request.method"] ?? source["http.method"];
        const name = appScopes.has(scope)
          ? span.name
          : span.kind === SpanKind.SERVER
            ? `${method ?? "HTTP"}${routeTemplate ? ` ${routeTemplate}` : ""}`
            : typeof nextType === "string"
              ? nextType
              : span.kind === SpanKind.CLIENT
                ? "HTTP client"
                : "operation";

        return {
          ...span,
          name,
          attributes,
          duration: span.duration,
          ended: span.ended,
          droppedAttributesCount: span.droppedAttributesCount,
          droppedEventsCount: span.droppedEventsCount,
          droppedLinksCount: span.droppedLinksCount,
          spanContext: () => {
            const { traceId, spanId, traceFlags } = span.spanContext();
            return { traceId, spanId, traceFlags };
          },
          // Exception messages, status descriptions and event/link payloads are
          // free-form and can contain SQL parameters, URLs or user content.
          status: { code: span.status.code },
          events: [],
          links: [],
        };
      }),
      callback
    );
  }
}
