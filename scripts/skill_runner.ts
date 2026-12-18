import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "028",
  "slug": "api-grpc-protobuf-microservices",
  "title": "High-Throughput gRPC Services and Protobuf Versioning",
  "description": "Architects low-latency gRPC microservices using Protocol Buffers v3 with backward-compatible schema evolution, deadlines, health checks, and interceptor pipelines.",
  "category": "Backend & API Architecture",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Service Boundaries",
      "detail": "RPC methods, unary vs server/client/bidi streaming requirements, and payload sizes."
    },
    {
      "field": "SLA & Latency Targets",
      "detail": "Per-RPC timeout budgets, retryable error codes, and target throughput (RPS)."
    },
    {
      "field": "Repo & Codegen Setup",
      "detail": "Monorepo or Buf Schema Registry setup and target language runtimes."
    },
    {
      "field": "Transport Security",
      "detail": "mTLS mesh (Istio/Linkerd) or application-level TLS and metadata auth tokens."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Author Versioned Protobuf Contracts",
      "actions": [
        "Structure .proto files under package <org>.<domain>.v1 with explicit Request and Response wrapper messages for every RPC.",
        "Use google.protobuf.Timestamp, Duration, and FieldMask for standard time and partial-update semantics."
      ]
    },
    {
      "stepTitle": "Lint and Check Compatibility with Buf",
      "actions": [
        "Configure buf.yaml with STANDARD lint rules and WIRE_JSON breaking-change detection in CI.",
        "Add reserved blocks whenever deprecating or removing fields so tags are never accidentally recycled."
      ]
    },
    {
      "stepTitle": "Implement Server Interceptors and Health Checks",
      "actions": [
        "Register unary and stream interceptors for structured logging, OpenTelemetry trace propagation, panic recovery, and auth.",
        "Expose the standard grpc.health.v1.Health service for Kubernetes liveness/readiness probes."
      ]
    },
    {
      "stepTitle": "Configure Deadlines, Retries, and Status Codes",
      "actions": [
        "Map domain errors to canonical gRPC status codes (INVALID_ARGUMENT, NOT_FOUND, ALREADY_EXISTS, PERMISSION_DENIED, UNAVAILABLE).",
        "Configure client-side deadline propagation and retry policies strictly for idempotent RPCs on UNAVAILABLE with jitter."
      ]
    },
    {
      "stepTitle": "Verify Load Balancing and Streaming Backpressure",
      "actions": [
        "Ensure gRPC clients use DNS/xDS/service-mesh L7 load balancing rather than a single sticky L4 TCP connection.",
        "Test stream cancellation and client disconnect propagation to verify servers abort in-flight work immediately."
      ]
    }
  ],
  "rules": [
    "Breaking changes require a new package version (v1 -> v2); non-breaking additions keep the same package and new field tags.",
    "Every RPC request and response must use a dedicated top-level message (never reuse primitives or shared domain entities directly as top-level RPC params).",
    "Only retry on UNAVAILABLE or RESOURCE_EXHAUSTED when the RPC is proven idempotent."
  ],
  "pitfalls": [
    "Using Kubernetes ClusterIP (L4) without headless services or an L7 proxy, causing all HTTP/2 gRPC traffic to pin to a single pod.",
    "Changing a field's wire type or reusing a deleted tag number, silently corrupting serialized messages across rolling deploys.",
    "Omitting client deadlines, allowing stalled downstream dependencies to exhaust server goroutines or worker threads."
  ],
  "checklist": [
    "Versioned .proto definitions passing buf lint and buf breaking checks.",
    "Generated client/server stubs for all target languages.",
    "Interceptors for tracing, logging, auth, and panic recovery wired into server startup.",
    "grpc.health.v1 endpoint and deadline-propagation tests passing."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
