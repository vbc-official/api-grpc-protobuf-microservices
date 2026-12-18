---
name: api-grpc-protobuf-microservices
description: >-
  Use when: Building internal service-to-service communication requiring strict binary contracts, HTTP/2 multiplexing, or streaming. Architects low-latency gRPC microservices using Protocol Buffers v3 with backward-compatible schema evolution, deadlines, health checks, and interceptor pipelines. Produces: Versioned .proto definitions passing buf lint and buf breaking checks. | Kích hoạt khi cần: Microservices gRPC Thông lượng Cao và Quản lý Phiên bản Protobuf - Kiến trúc microservices gRPC độ trễ thấp bằng Protocol Buffers v3 với tiến hóa schema tương thích ngược, quản lý deadline, health check và chuỗi interceptor..
---

# High-Throughput gRPC Services and Protobuf Versioning (Microservices gRPC Thông lượng Cao và Quản lý Phiên bản Protobuf)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-grpc-protobuf-microservices`
> **VI Summary:** Kiến trúc microservices gRPC độ trễ thấp bằng Protocol Buffers v3 với tiến hóa schema tương thích ngược, quản lý deadline, health check và chuỗi interceptor.

## 1. When to Use / Khi nào kích hoạt
- Building internal service-to-service communication requiring strict binary contracts, HTTP/2 multiplexing, or streaming.
- Replacing chatty JSON/HTTP internal calls with strongly typed, code-generated RPC interfaces.
- Designing multi-language microservice ecosystems (Go, Rust, Python, Node.js, Java) sharing canonical .proto definitions.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Never reuse or renumber Protobuf field tags: reserve retired tag numbers and field names permanently.
- Package-based versioning: namespace services under versioned packages (for example, acme.orders.v1) for breaking changes.
- Deadlines everywhere: every outbound gRPC call must propagate a bounded context deadline to prevent cascading thread exhaustion.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Service Boundaries** | RPC methods, unary vs server/client/bidi streaming requirements, and payload sizes. |
| **SLA & Latency Targets** | Per-RPC timeout budgets, retryable error codes, and target throughput (RPS). |
| **Repo & Codegen Setup** | Monorepo or Buf Schema Registry setup and target language runtimes. |
| **Transport Security** | mTLS mesh (Istio/Linkerd) or application-level TLS and metadata auth tokens. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
### Step 1: Author Versioned Protobuf Contracts
  - Structure .proto files under package <org>.<domain>.v1 with explicit Request and Response wrapper messages for every RPC.
  - Use google.protobuf.Timestamp, Duration, and FieldMask for standard time and partial-update semantics.

### Step 2: Lint and Check Compatibility with Buf
  - Configure buf.yaml with STANDARD lint rules and WIRE_JSON breaking-change detection in CI.
  - Add reserved blocks whenever deprecating or removing fields so tags are never accidentally recycled.

### Step 3: Implement Server Interceptors and Health Checks
  - Register unary and stream interceptors for structured logging, OpenTelemetry trace propagation, panic recovery, and auth.
  - Expose the standard grpc.health.v1.Health service for Kubernetes liveness/readiness probes.

### Step 4: Configure Deadlines, Retries, and Status Codes
  - Map domain errors to canonical gRPC status codes (INVALID_ARGUMENT, NOT_FOUND, ALREADY_EXISTS, PERMISSION_DENIED, UNAVAILABLE).
  - Configure client-side deadline propagation and retry policies strictly for idempotent RPCs on UNAVAILABLE with jitter.

### Step 5: Verify Load Balancing and Streaming Backpressure
  - Ensure gRPC clients use DNS/xDS/service-mesh L7 load balancing rather than a single sticky L4 TCP connection.
  - Test stream cancellation and client disconnect propagation to verify servers abort in-flight work immediately.

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Breaking changes require a new package version (v1 -> v2); non-breaking additions keep the same package and new field tags.
- Every RPC request and response must use a dedicated top-level message (never reuse primitives or shared domain entities directly as top-level RPC params).
- Only retry on UNAVAILABLE or RESOURCE_EXHAUSTED when the RPC is proven idempotent.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Using Kubernetes ClusterIP (L4) without headless services or an L7 proxy, causing all HTTP/2 gRPC traffic to pin to a single pod.
- [!] Changing a field's wire type or reusing a deleted tag number, silently corrupting serialized messages across rolling deploys.
- [!] Omitting client deadlines, allowing stalled downstream dependencies to exhaust server goroutines or worker threads.

### Verification Checklist
- [ ] Versioned .proto definitions passing buf lint and buf breaking checks.
- [ ] Generated client/server stubs for all target languages.
- [ ] Interceptors for tracing, logging, auth, and panic recovery wired into server startup.
- [ ] grpc.health.v1 endpoint and deadline-propagation tests passing.
