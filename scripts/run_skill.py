#!/usr/bin/env python3
"""Python runner and input validator for api-grpc-protobuf-microservices."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
