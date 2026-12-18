#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="028"
SKILL_SLUG="api-grpc-protobuf-microservices"
REPO_URL="https://github.com/vbc-official/api-grpc-protobuf-microservices.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Service Boundaries" "RPC methods, unary vs server/client/bidi streaming requirements, and payload sizes."
  printf '  - %s: %s\n' "SLA & Latency Targets" "Per-RPC timeout budgets, retryable error codes, and target throughput (RPS)."
  printf '  - %s: %s\n' "Repo & Codegen Setup" "Monorepo or Buf Schema Registry setup and target language runtimes."
  printf '  - %s: %s\n' "Transport Security" "mTLS mesh (Istio/Linkerd) or application-level TLS and metadata auth tokens."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Versioned .proto definitions passing buf lint and buf breaking checks."
  printf '%s\n' "2. [ ] Generated client/server stubs for all target languages."
  printf '%s\n' "3. [ ] Interceptors for tracing, logging, auth, and panic recovery wired into server startup."
  printf '%s\n' "4. [ ] grpc.health.v1 endpoint and deadline-propagation tests passing."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
