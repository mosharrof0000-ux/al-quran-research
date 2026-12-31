# Instruction Change Log — v1.9

This file records controlled changes to the instruction-governance layer.

## 2026-09-11 — Initial Instruction Governance Layer

### Added
- `AI_ENTRY_PROTOCOL.md`
- `MASTER_INSTRUCTION.md`
- `INSTRUCTION_REGISTRY.md`
- `INSTRUCTION_AUDIT_PROTOCOL.md`
- `INSTRUCTION_CHANGE_LOG.md`

### Reason
Create a safe, instruction-first governance layer so a new AI/ChatGPT ID can enter the project consistently and work from documented rules.

### Safety Decision
No existing project file was deleted, renamed, moved, or replaced as part of this initial setup.

### Live-Site Decision
The existing GitHub Pages path remains the protected deployment path:
`https://mosharrof0000-ux.github.io/al-quran-research/`

### Repository Decision
Existing project architecture remains in place. The new instruction layer is additive.

## 2026-09-11 — Critical Instruction Coverage Expansion

### Added individual instructions
- `docs/instructions/BACKUP_SYSTEM.instruction.md`
- `docs/instructions/BACKUP_POLICY.instruction.md`
- `docs/instructions/RESEARCH_MEMORY_V1.instruction.md`
- `docs/instructions/RESEARCH_RECORD_APPROVAL_HANDOFF_V1.instruction.md`
- `docs/instructions/BACKEND_DEPENDENCY_MAP_2026-09-08.instruction.md`
- `docs/instructions/BACKEND_DEPENDENCY_VERIFICATION_2026-09-08.instruction.md`
- `docs/instructions/CHATBOX-DESIGN-2026-09-08.instruction.md`
- `docs/instructions/CHATBOX-V2.8-STATUS-2026-09-10.instruction.md`

### Registry update
`INSTRUCTION_REGISTRY.md` advanced to v1.1 and recorded the critical/important instruction coverage created so far.

### Safety Decision
This phase added instruction files and registry documentation only. No research dataset, website entrypoint, backend entrypoint, historical file, or live-site path was deleted, renamed, moved, or replaced.

## 2026-09-11 — Documentation and Live-System Protection Expansion

### Added
- `docs/instructions/PROJECT_HISTORY.instruction.md`
- `docs/instructions/OUR_THINKING_AND_VISION.instruction.md`
- `docs/instructions/PROJECT_COMMENTS.instruction.md`
- `docs/instructions/README.instruction.md`
- `docs/instructions/BACKEND_AND_LIVE_UI.instruction.md`

### Registry update
`INSTRUCTION_REGISTRY.md` advanced from v1.1 to v1.2 and now records these instructions as active.

### Safety Decision
Only additive instruction/governance files and registry/log documentation were changed. Existing research, backend, website, history, and data assets were not structurally altered.

### Live-Site Decision
The GitHub Pages path remains protected. The backend/live-UI instruction explicitly requires dependency identification, backup/safe point, minimal diff, testing, and verification before production changes.

## 2026-09-11 — Automation Governance Audit

### Finding
Repository inspection identified multiple GitHub Actions workflows with write permissions and workflows capable of modifying the live `index.html` entrypoint.

### Added
- `docs/instructions/GITHUB_ACTIONS_AND_AUTOMATION.instruction.md`

### Classification
The finding is classified as `LIVE-ENTRYPOINT-WRITE` / production-impacting automation.

### Safety Decision
No workflow was deleted during the audit phase. A dedicated pre-change backup branch was later created before controlled consolidation.

## 2026-09-11 — Canonical Live-Entrypoint Consolidation

### User approval
The user explicitly approved controlled consolidation of live-entrypoint writers.

### Safe point
- Branch: `backup/pre-live-entrypoint-consolidation-2026-09-11`
- Pre-change commit: `35249656450757813964b2fd83287edf0551ee49`

### Added
- `.github/workflows/live-entrypoint-sync.yml`

### Changed, preserved in place
The following existing workflow files were retained but converted to manual/read-only legacy notices:
- `.github/workflows/connect-tafsir-library.yml`
- `.github/workflows/connect-tafsir-library-now.yml`
- `.github/workflows/set-site-favicon.yml`
- `.github/workflows/install-chat-system.yml`

### Governance updates
- `docs/INSTRUCTION_AUDIT_AUTOMATION_2026-09-11.md` updated to VERIFIED consolidation status.
- `docs/instructions/GITHUB_ACTIONS_AND_AUTOMATION.instruction.md` updated to define the canonical writer rule.
- `INSTRUCTION_REGISTRY.md` advanced to v1.4.
- `PROJECT_BACKUP_INDEX.md` updated with the pre-change safe point.
- `PROJECT_WORK_LOG.md` updated with the verified implementation record.

### Safety result
No workflow file was deleted, renamed, or moved. Backend deployment, research approval, backup, smoke-test, and link-integrity workflows were preserved.

### Final rule
Only `.github/workflows/live-entrypoint-sync.yml` retains automatic repository-write behavior for the protected live-entrypoint integrations.

## 2026-09-11 — Master-First Governance and Universal Startup Gate

### Added / strengthened
- `UNIVERSAL_AI_GOVERNANCE_GATE.md` established as the universal startup gate candidate.
- `MASTER_INSTRUCTION.md` advanced to v1.2.
- `INSTRUCTION_REGISTRY.md` advanced to v1.6.

### New mandatory rule
Before any requested project work begins, the governing AI must first verify the applicable instruction layer. Missing, stale, incomplete, conflicting, or outdated instructions must be created or updated first through the audit/governance process.

### Approval safeguard
If bringing the instruction layer current would require removing, deleting, renaming, moving, retiring, or materially weakening an existing instruction or project rule, the AI must stop and ask the user. It may not make that governance decision autonomously.

### New-file rule reaffirmed
Every new non-instruction project file must be created together with its same-folder `<filename>.instruction.md` sibling. An instruction artifact itself is exempt from recursive self-instruction.

### Safety result
This governance change was made on the dedicated safety branch `safety/universal-ai-governance-gate-2026-09-11`. No production website, research dataset, backend entrypoint, or public path was changed.

## 2026-09-11 — Colocated Instruction Migration

### Purpose
Remove the loose `docs/instructions/` instruction container and place each instruction beside its governed target or governing scope.

### Migration rule
Each legacy instruction was copied to its colocated destination, verified by target mapping/content review, registered in `INSTRUCTION_REGISTRY.md`, and only then prepared for removal from the old loose directory.

### Colocated destinations
- Root governance/project instructions remain beside their root targets.
- `docs/*` instructions are beside their governed `docs/*` documents.
- `data/fatiha.json.instruction.md` is beside the Fatiha dataset.
- `backend/BACKEND_AND_LIVE_UI.instruction.md` governs the backend/live UI scope.
- `.github/workflows/GITHUB_ACTIONS_AND_AUTOMATION.instruction.md` governs workflow automation.
- Chatbox instructions remain beside their root chatbox records.

### Historical preservation
The old instruction content remains preserved in Git history. No governed project file was moved as part of this migration.

### Safety result
Website entrypoints, backend code, research datasets, APIs, workflows, stable IDs, and public paths were not moved or structurally altered by the instruction migration.

## 2026-09-11 — Control Set Alignment and Promotion Gate

### Finding
The safety-branch governance layer had a status/wording mismatch: the Universal Gate was treated as mandatory by the entry protocol while the Registry still labeled it only as a draft candidate, and the gate contained an obsolete reference to `docs/instructions/` as a current fallback location.

### Changes
- `UNIVERSAL_AI_GOVERNANCE_GATE.md` advanced to v1.3 and now clearly defines the colocated instruction location rule plus a separate Controlled Promotion Gate.
- `MASTER_INSTRUCTION.md` advanced to v1.4 and now defines the safety-branch-to-`main` promotion control separately from the implementation/migration control.
- `INSTRUCTION_REGISTRY.md` advanced to v1.8 and now aligns the gate status and records the promotion rule.

### Control rule
Safety-branch work and production promotion are separate stages. A prior approval to perform a safety-branch migration does not automatically authorize publication to `main` unless promotion is explicitly requested or approved.

### Safety result
This alignment changed governance documents only on the safety branch. No production website, backend, research dataset, public path, or live entrypoint was changed. No promotion to `main` was performed.

## 2026-09-11 — Live Research-ID Execution Defect and Governance Clarification

### Finding
The protected Live Page loads, but the current `chatbox-v28-live.html` exposes ordinary chat/mode controls without a dedicated canonical Research-ID execution path. Therefore multiple Research IDs can fail at the same shared UI execution layer even when the Live Page itself is reachable.

### Governance changes
- `MASTER_INSTRUCTION.md` advanced to v1.5.
- `backend/BACKEND_AND_LIVE_UI.instruction.md` advanced to v1.1.
- Both now explicitly require the chain:
  `Live Page → Research ID input → canonical ID lookup → Research API → actual record → UI result`.
- Multiple-ID failures must be treated as one shared UI/API execution defect first, not as independent ID defects.
- Research-ID verification remains `NOT VERIFIED` until actual submission, canonical retrieval, capture, expected-record establishment, comparison, and evidence recording are completed.

### Safety result
Governance clarification was performed on the safety branch `fix/live-research-id-execution`. No production `main` change was made by this governance update.

## 2026-09-12 — Canonical Live Connection Map

### Finding
Repository inspection established the current production connection path used by the working live chat. The live page is an iframe-based entrypoint, the chat UI contains two Worker endpoints with fallback, and the Worker is deployed from `main` through the backend deployment workflow.

### Canonical path recorded
`GitHub Pages live site → index.html → chatbox-v28-live.html → Cloudflare Worker endpoint/fallback → backend/cors-entry.js → backend/worker-entry.js → Research API / Gemini / Cloudflare AI recovery`

### Added
- `LIVE_CONNECTION_MAP.md`
- `LIVE_CONNECTION_MAP.instruction.md`

### Governance changes
- `MASTER_INSTRUCTION.md` advanced to v1.6 and now makes the canonical live connection chain the first diagnostic reference for connection incidents.
- `INSTRUCTION_REGISTRY.md` advanced to v1.9 and registers the new live connection map.
- `MASTER_INSTRUCTION.instruction.md` updated to govern the new live connection reference.

### Future learning rule
Future live connection incidents must identify the failing layer, observed error, root cause, exact file/path changed, verification, and resulting production commit/version. Branch switching or UI redesign must not be the first diagnostic step.

### Safety result
This change is documentation/governance only. No existing website entrypoint, backend code, research dataset, public path, or chat UI behavior was intentionally changed.

## 2026-09-23 — User Profile Avatar System v2

### Changed
- Replaced the initial avatar-only preview flow with a complete circular main-avatar + dark modal system.
- Added FileReader base64 live preview before save.
- Added LocalStorage key `userProfileAvatar` for refresh persistence.
- Added explicit Save Avatar and Remove Avatar actions.
- Preserved automatic circular clipping with `border-radius:50%`, `overflow:hidden`, and `object-fit:cover`.

### Safety boundary
Avatar data remains local to the browser. No server upload or external JavaScript framework/library was introduced.

### Promotion status
Safety branch only; main/live promotion requires the controlled promotion gate and explicit user request.

## Status
ACTIVE — v1.9


## 2026-09-19 — Research Source/Document Registry

### Added
- `docs/RESEARCH_SOURCE_REGISTRY.md`
- `docs/RESEARCH_SOURCE_REGISTRY.instruction.md`

### Purpose
Create a central, auditable source/document provenance map separating Reader sources from project research evidence and explicitly recording unresolved provenance gaps.

### Safety result
Documentation-only governance change. No research dataset, backend entrypoint, Reader UI, public path, or existing research record was changed.


## 2026-09-20 — Research Intelligence + Private Research Library Safety Branch

### Added
- `docs/RESEARCH_INTELLIGENCE_ARCHITECTURE.md` + instruction
- `docs/PRIVATE_RESEARCH_LIBRARY.md` + instruction
- `backend/research-intelligence-router.js` + instruction
- `backend/private-research.js` + instruction
- Home v1 governance instructions for HTML/JS/CSS
- Private Research tool entry and access dialog in Home v1
- Worker routing for Private Research endpoints
- Server-side secret contract: `PRIVATE_RESEARCH_PIN`

### Safety boundary
- No Islamic Foundation Quran text was imported.
- `SRC-IFB-001` remains not installed and `PENDING_VERIFICATION`.
- The PIN is not stored in repository code.
- Private content is not returned unless a server-side secret exists and the source is explicitly installed.
- This branch is not a production approval or live deployment.

### Next verification
Compare branch with `main`, run syntax/build checks, review UI behavior, then obtain explicit user approval before promotion.
- 2026-09-23 — Added isolated User Profile Avatar Form v1 in Home v1 safety branch: image upload, automatic circular clipping, centered focal point, no manual crop, no aspect-ratio distortion. Main/live not promoted.

 
## 2026-11-17 — Private Research Session Hardening (Safety Branch)

### Safe point
- Backup branch: `backup/pre-private-session-hardening-2026-11-17`
- Base commit: `e95792e6ee570ed6e6b4061afe64729b6d0848b2`
- Work branch: `fix/private-research-session-hardening-2026-11-17`

### Changed
- `backend/private-research.js`: added HMAC-SHA-256 signed 15-minute bearer sessions, Authorization CORS support, and an authenticated content route that fails closed when source installation/storage is absent.
- `backend/private-research.js.instruction.md`: documented secrets, bindings, access contract, and release requirements.
- `scripts/test-private-research-access.mjs` and its sibling instruction: added isolated access-control contract tests.
- `INSTRUCTION_REGISTRY.md`: registered the test and updated Private Research instruction status.

### Safety result
- SRC-IFB-001 remains `installed:false` / `PENDING_VERIFICATION`.
- No private source text, PIN, signing secret, or production binding was added.
- No D1/R2 resource was provisioned and no deployment was performed.
- Tests require execution in a Node 20 environment.

 
### CORS integration follow-up — 2026-11-17
- Found that the outer production CORS wrapper intercepted OPTIONS before the Private Research handler and omitted Authorization from allowed request headers.
- Updated both `backend/cors-entry.js` and `backend/worker-entry.js` to allow Authorization.
- Expanded the Private Research contract test to exercise the actual outer Worker preflight and verify a valid token still cannot access an uninstalled source.

- Extended the Research API contract workflow push filters so the Private Research/CORS tests rerun when the backend access path changes on main.

 
## 2026-11-17 — Private Source Registry and Installation Blockers
- Added SRC-IFB-001 to the Research Source Registry as PENDING_VERIFICATION.
- Recorded missing edition/version, rights/permission evidence, source-file provenance, integrity checksum, private storage and Chat context integration.
- Updated the Private Research Library specification and its instruction to distinguish the implemented access-control contract from an active end-to-end library.
- Source remains uninstalled; no text, secret, storage object or rights claim was fabricated.

 
## 2026-11-17 — Versioned Research Memory Discovery
- Replaced the hard-coded one-record retrieval list with a read-only manifest-based lookup.
- Added data/research-records/index.json and its sibling instruction.
- Updated the manual approval workflow to validate canonical ayah scope and source references, serialize writes, create immutable records, and update the index in the same commit.
- Added mocked retrieval tests and extended the existing record-gate contract test.
- Updated Research Memory specification, record folder README, Registry and Change Log.
- Existing record statuses are preserved; the current Fatiha record remains PENDING_REVIEW.

- External rights review: official Islamic Foundation publication information and Bangladesh Copyright Act section 72(1)(i) were checked. Private-study/research fair-use wording does not conclusively authorize whole-book digitization, server storage, or external AI transmission; SRC-IFB-001 remains PENDING_VERIFICATION. Official publication contacts recorded in the Private Research specification.

 
## 2026-11-17 — Research Record Approval Validation Hardening
- Tightened manual approval workflow source-reference validation: canonical ayah scope must match, repository source paths are limited to data/ and docs/ and reject traversal/symlinks, prior research records must already be VERIFIED and same-scope, and findings must be non-empty PENDING_REVIEW entries.
- Human approval now promotes the reviewed findings together with the new immutable record.
- Extended the record-gate contract test and documented the new validation boundaries.
- Exact-head Research Record Gate test passed on `bfaf9c1623464a86b39e4fde0fe9d461ea989aeb`.

 
## 2026-11-17 — D1 Production Workflow Transition Guard
- Added a transition guard that temporarily disables the legacy D1 auto-deploy workflow before replacing it, then re-enables the manual-only workflow after replacement.
- First event-payload path detection failed to match; the guard was corrected to use exact `git diff --name-only HEAD^ HEAD` path detection.
- Verified successful disable (run #44053209969) and successful re-enable after PR #197 (run #44053477865).
- D1 workflow now requires manual dispatch, `ENABLE_D1_PROVISION_DEPLOY=true`, and the production environment. No production deployment was run.

 
## 2026-11-17 — Private Research UI Access-State Truth
- Disabled unlock for source entries with `installed:false`.
- Require a valid 15-minute Bearer token before showing session creation success.
- Removed the false claim that Private Research context is already active in Chat; UI now states that Chat retrieval remains pending.
- Aligned PIN input length with the backend's 128-character contract.
- Added focused UI contract tests; no source text or session token is persisted.

 
## 2026-11-17 — Private Research UI Browser Regression
- Added a Playwright/Chromium test for uninstalled-source disabled state and session success messaging using synthetic fixtures.
- The browser test does not use production PINs, tokens, or private source content and does not transmit content to Gemini.

- Browser test uses a pinned synthetic fixture from the currently referenced core commit so the interaction test does not depend on jsDelivr availability or accidentally execute a different upstream core.

- Playwright discovered and fixed the CSS specificity defect that made the PIN panel visible despite `hidden`; added a CSS hidden-state regression assertion.

 
## 2026-11-17 — Ayah-Scoped Private Source Retrieval
- Replaced whole-object private content response with a canonical ayah-scoped retrieval contract.
- Added manifest SHA-256 pinning, VERIFIED rights-status gate, per-chunk content checksums, source-prefixed R2 path validation, and bounded object sizes.
- Added synthetic-only access tests and a retrieval contract document.
- SRC-IFB-001 remains uninstalled/PENDING_VERIFICATION; no real content was ingested.

 
## 2026-11-17 — Worker Bundle Dry-Run CI
- Added a Wrangler v4 `deploy --dry-run` build workflow for backend changes.
- The workflow uses read-only repository permissions and no Cloudflare API token; it validates bundling only and cannot deploy.


## 2026-12-31 — Structured Linguistic Research Output v2 (Safety Branch)

### Changed
- `backend/ai-research-brain.js`: advanced AI Research Brain to v1.3 with a fixed research sequence, per-token field contract, ayah-level syntax/translation workflow, evidence/provenance requirements, consistency audit and NEEDS_REVISION recommendations.
- `backend/research-output-style.js`: advanced output style to v1.1 with stable Bengali report headings, per-ayah structure, alternatives, uncertainty and three-tier conclusions.

### Safety boundaries
- Work is isolated on `feature/structured-linguistic-research-v2`; production `main` and the live Worker were not changed or deployed.
- Existing Fatiha records and master dataset were not overwritten.
- AI confidence remains distinct from verification; no AI result is promoted to VERIFIED or HUMAN_VERIFIED.
- Production promotion remains subject to branch review, automated checks and the controlled promotion rule.
