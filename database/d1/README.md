# Al-Quran Research — D1 Database Layer

This directory defines the production database target for the Research API.

## Source of truth

- Canonical research schema: `database/schema.sql`
- Existing pilot seed: `database/pilot_fatiha_v0.1.sql`
- Versioned changes: `migrations/001_core_schema.sql` through `migrations/007_ai_learning_pattern_registry.sql`
- Master dataset: `data/fatiha-master-v1.json`

## Runtime architecture

Website / Android / PWA
→ Cloudflare Worker
→ Research API v1
→ D1 binding (`env.DB`)
→ normalized research tables

During the transition, the API keeps a read-only GitHub master-dataset fallback when `env.DB` is not configured. This prevents a missing D1 binding from breaking the existing API.

## Master schema compatibility

Migration 005 adds the complete master research table family as an additive D1 superset while preserving the existing Research API schema and IDs. It adds the missing master columns to shared core tables and creates the separate lemma, grammar, syntax, meaning, translation, evidence, claim, analysis, release, metric, extension, sync, and concept structures. No existing table is renamed or dropped, and no third-party Quran content is imported. The root `schema.sql` remains preserved as the master design reference; D1 now implements its table/column requirements alongside the existing API contract.

## First-party master dataset storage

Migration 006 adds `master_dataset`. The first-party Fatiha master JSON is validated and loaded into D1 during provisioning. When `env.DB` is present, `/api/v1/status`, `/surah`, and `/ayah` use the D1 snapshot; the API does not fetch the Quran master dataset from GitHub. The repository JSON fallback is retained only for deployments without a D1 binding during transition.

## Versioned AI research storage

Migration 004 adds `ai_research_dataset`. The current Fatiha AI language-research release is loaded from the first-party project file `data/ai-research/fatiha-ai-research-v2.json` by the CI seed builder. The API reads this record from D1 whenever `env.DB` is configured; it does not silently fall back to GitHub JSON if the D1 record is missing. Without D1, the transitional read-only JSON fallback remains available.

AI research rows must retain `AI_RESEARCH_PROVISIONAL`; the seed builder rejects missing ayahs, duplicate ayah numbers, and any attempt to promote AI-generated translation or pronunciation to VERIFIED.

## Deployment continuity

Every production Worker deployment workflow must generate `backend/.wrangler-d1.jsonc` from the real database ID returned by `wrangler d1 list`, then deploy with that config. Deploying the base `wrangler.jsonc` after D1 activation would remove the binding and is therefore prohibited. The generated config is temporary and must not be committed.

## Safety

- API v1 is read-only.
- AI output is never automatically marked VERIFIED.
- Raw text is not overwritten.
- Corrections use proposals and version records.
- Dataset version and API version remain separate.

## Production activation

1. Run the guarded `D1 Provision and Deploy` GitHub Actions workflow.
2. The workflow creates/finds the Cloudflare D1 database and applies migrations 001–007.
3. It loads the Fatiha pilot, first-party master dataset, and provisional AI research dataset.
4. It validates schema version 1.5, master-table coverage, foreign keys, and all seven ayah/research API records.
5. It generates a temporary D1-bound Wrangler config and deploys the Worker.
6. Later Worker deployments must pass the D1 readiness check before deploying.

Cloudflare recommends using D1 bindings and versioned migrations for Worker applications.


## Safe AI self-learning registry

Migration 007 adds `ai_learning_pattern`, which stores only aggregate intent/scope counts and generated question templates after a policy self-check passes. It does not store raw user messages, Quran text, translations, or research claims, and it cannot change master or AI research records.
