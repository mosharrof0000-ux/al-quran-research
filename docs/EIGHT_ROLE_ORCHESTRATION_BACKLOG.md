# Eight-role orchestration — implementation backlog

Status: contract/planning foundation added; runtime execution is not enabled.

## Delivery checklist

- [x] Preserve the existing Al-Quran Researcher as the only user-facing chatbot.
- [x] Define stable IDs and intent domains for all eight registered roles.
- [x] Add deterministic specialist selection and explicit task contracts.
- [x] Make planned tasks explicitly say PLANNED_NOT_EXECUTED.
- [x] Add a result-contract validator for provenance/evidence/uncertainty/status fields.
- [x] Default all research output to AI_GENERATED_PROVISIONAL.
- [x] Hard-code safety boundaries in the plan: no doctrinal authority, no human-verification claim, no canonical D1 writes, no production deploy, no unattended schedule, and no paid model calls.
- [ ] Connect the planner to the existing chat request path without changing its UI or endpoint.
- [ ] Add independent model execution with separate calls/contexts and a genuine evaluator pass.
- [ ] Add bounded retry, timeout, quota-aware fallback, and per-role execution telemetry.
- [ ] Add contract and integration tests using fixture responses (no paid model calls).
- [ ] Add an authenticated, read-only team status diagnostic.
- [ ] Add a proposal-only knowledge-curation path with provenance and version history.
- [ ] Verify live Gemini generation after quota permits; do not infer it from health checks.
- [ ] Obtain explicit approval before enabling scheduled Quran research, canonical D1 writes, or production deployment.

## Execution boundary

This branch is non-production. The new module only plans work and validates result objects. It does not instantiate independent agents, call an AI provider, enqueue background jobs, save research records, or mutate D1. No production workflow or deployment is authorized by this change.
