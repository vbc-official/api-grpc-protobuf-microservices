#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
