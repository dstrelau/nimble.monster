import { once } from "node:events";
import { createServer } from "node:http";
import {
  createTraceState,
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
  TraceFlags,
  trace,
} from "@opentelemetry/api";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { expect, it } from "vitest";
import { DiagnosticTraceExporter } from "./diagnostic-trace-exporter";

it("sends diagnostics and trace linkage without sending raw request or error data", async () => {
  const bodies: Buffer[] = [];
  const collector = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    bodies.push(Buffer.concat(chunks));
    response.writeHead(200, { "content-type": "application/json" }).end("{}");
  }).listen(0, "127.0.0.1");
  await once(collector, "listening");
  const address = collector.address();
  if (!address || typeof address === "string") throw new Error("No test port");
  const exporter = new DiagnosticTraceExporter({
    url: `http://127.0.0.1:${address.port}/v1/traces`,
  });
  const provider = new TracerProvider({
    resource: resourceFromAttributes({ "service.name": "nimble.test" }),
    spanProcessors: [new BatchSpanProcessor({ exporter })],
  });

  try {
    const privateValue = "private-fixture";
    const rawUrl = `https://example.test/u/${privateValue}?q=${privateValue}`;
    const parent = trace.setSpanContext(ROOT_CONTEXT, {
      traceId: "0123456789abcdef0123456789abcdef",
      spanId: "0123456789abcdef",
      traceFlags: TraceFlags.SAMPLED,
      traceState: createTraceState(`origin=${privateValue}`),
      isRemote: true,
    });
    const tracer = provider.getTracer("next.js");
    const request = tracer.startSpan(
      `POST ${rawUrl}`,
      {
        kind: SpanKind.SERVER,
        attributes: {
          "http.method": "POST",
          "http.status_code": 500,
          "http.route": "/u/[username]",
          "http.target": rawUrl,
          "http.request.header.referer": rawUrl,
          "user.id": privateValue,
          "user_agent.original": privateValue,
          "client.address": "192.0.2.93",
          "csp.document_uri": rawUrl,
          "csp.script_sample": privateValue,
          "csp.effective_directive": "script-src-elem",
          "csp.disposition": privateValue,
        },
      },
      parent
    );
    request.recordException(new Error(privateValue));
    request.setStatus({ code: SpanStatusCode.ERROR, message: privateValue });
    tracer
      .startSpan(
        `fetch GET ${rawUrl}`,
        {
          kind: SpanKind.CLIENT,
          attributes: {
            "next.span_type": "AppRender.fetch",
            "http.url": rawUrl,
          },
        },
        trace.setSpan(ROOT_CONTEXT, request)
      )
      .end();
    provider
      .getTracer("nimble.image-renderer")
      .startSpan(
        "image-renderer.render",
        {
          attributes: {
            "renderer.entity.id": privateValue,
            "renderer.entity.path": rawUrl,
            "renderer.queue.wait_ms": 23,
          },
        },
        trace.setSpan(ROOT_CONTEXT, request)
      )
      .end();
    request.end();
    await provider.forceFlush();

    expect(bodies).toHaveLength(1);
    const wire = Buffer.concat(bodies).toString();
    expect(wire).not.toMatch(/private-fixture|192\.0\.2\.93/);
    expect(wire).toContain('"name":"POST /u/[username]"');
    expect(wire).toContain('"name":"AppRender.fetch"');
    expect(wire).toContain('"name":"image-renderer.render"');
    expect(wire).toContain('"parentSpanId":"0123456789abcdef"');
    expect(wire).toContain(`"parentSpanId":"${request.spanContext().spanId}"`);
    expect(wire).toContain('"key":"http.status_code","value":{"intValue":500}');
    expect(wire).toContain(
      '"key":"renderer.queue.wait_ms","value":{"intValue":23}'
    );
    expect(wire).toContain('"status":{"code":2}');
    expect(wire).toContain('"stringValue":"script-src-elem"');
  } finally {
    await provider.shutdown();
    collector.close();
  }
});
