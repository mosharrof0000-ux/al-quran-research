# Eight-role orchestration — implementation backlog

Status: deterministic planning and result-contract foundation exists; independent runtime execution is not enabled.

## Delivery checklist

- [x] Preserve the existing Al-Quran Researcher as the only user-facing chatbot.
- [x] Define stable IDs and intent domains for all eight roles.
- [x] Add deterministic specialist selection and explicit task contracts.
- [x] Keep planned tasks explicitly marked PLANNED_NOT_EXECUTED.
- [x] Add result validation for evidence identity, provenance status, uncertainty, and research status.
- [x] Add explicit coordinator → specialist → provenance → independent evaluator → proposal-curator stages and task dependencies.
- [x] Require an independent evaluator stage in every plan, including general requests.
- [x] Add a truthful execution summary that counts only explicit COMPLETED/FAILED runtime records.
- [x] Default all research output to AI_GENERATED_PROVISIONAL.
- [x] Keep guardrails: no doctrinal authority, no human-verification claim, no canonical D1 writes, no production deploy, no unattended research, and no paid model calls.
- [ ] Connect the planner to the existing chat request path without changing its UI or endpoint.
- [ ] Implement isolated per-role model execution with separate contexts and a genuine independent evaluator pass.
- [ ] Add bounded retry, timeout, quota-aware fallback, and per-role execution telemetry.
- [ ] Add integration tests using fixture responses (no paid model calls).
- [ ] Add an authenticated, read-only team status diagnostic.
- [ ] Add proposal-only knowledge curation with provenance and version history.
- [ ] Verify live Gemini generation after quota permits; do not infer it from health checks.
- [ ] Obtain explicit approval before enabling scheduled Quran research, canonical D1 writes, or production deployment.

## Execution boundary

The orchestration module remains pure planning/validation code. It does not instantiate agents, call an AI provider, enqueue background jobs, save research records, or mutate D1. All tasks remain PLAN_ONLY until a separately authorized runtime is implemented. No production workflow, Cron change, deployment, or unattended Quran research is authorized by this PR.
