import { migrate } from "drizzle-orm/libsql/migrator";
import { checkpoint } from "@/lib/db/client";
import { getDatabase } from "@/lib/db/drizzle";

await migrate(getDatabase(), { migrationsFolder: "./migrations" });

// Run against the mounted SQLite database before the deployed server is ready.
if (process.env.SYNC_OFFICIAL_BESTIARY === "1") {
  const [
    { default: bestiary },
    { importOfficialMonsters },
    { validateOfficialMonstersJSON },
  ] = await Promise.all([
    import("@/data/official/gmg/bestiary.json"),
    import("@/lib/services/monsters/import-official"),
    import("@/lib/services/monsters/official"),
  ]);
  await importOfficialMonsters(validateOfficialMonstersJSON(bestiary));
  await checkpoint();
}

import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { NodeSDK } from "@opentelemetry/sdk-node";
import * as tracing from "@opentelemetry/sdk-trace";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";
import { DiagnosticTraceExporter } from "@/lib/diagnostic-trace-exporter";

const HONEYCOMB_API_KEY = process.env.HONEYCOMB_API_KEY ?? "";

const useHoneycomb = !!HONEYCOMB_API_KEY;
const otelHost = useHoneycomb
  ? "https://api.honeycomb.io"
  : "http://localhost:4318";
const traceEndpoint = `${otelHost}/v1/traces`;

console.log(
  `OpenTelemetry exporting to: ${useHoneycomb ? "Honeycomb.io" : "localhost:4318"}`
);

const traceExporter = new DiagnosticTraceExporter({
  url: traceEndpoint,
  headers: { "x-honeycomb-team": HONEYCOMB_API_KEY },
});

// OpenTelemetry's current HTTP semantic conventions provide `url.path` to the
// sampler. Keep the old key during the convention migration. ParentBasedSampler
// then drops the nested Next.js spans with the non-recording root span.
const dropBuildIdSampler: tracing.Sampler = {
  shouldSample(_context, _traceId, _spanName, _spanKind, attributes) {
    const path = attributes["url.path"] ?? attributes["http.target"];
    return {
      decision:
        typeof path === "string" && path.startsWith("/api/build-id")
          ? tracing.SamplingDecision.NOT_RECORD
          : tracing.SamplingDecision.RECORD_AND_SAMPLED,
    };
  },
  toString: () => "DropBuildIdSampler",
};

const sdk = new NodeSDK({
  autoDetectResources: false,
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: "nimble.monster",
  }),
  sampler: new tracing.ParentBasedSampler({ root: dropBuildIdSampler }),
  traceExporter,
  instrumentations: [new HttpInstrumentation()],
});

const shutdownHandler = async () => {
  sdk
    .shutdown()
    .catch((error) =>
      console.error("Error shutting down OpenTelemetry SDK", error)
    )
    .finally(() => process.exit(0));
};

process.on("SIGTERM", shutdownHandler);
process.on("SIGINT", shutdownHandler);

sdk.start();
