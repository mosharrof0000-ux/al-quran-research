# Chatbot-only Cleanup Audit

Repository: `mosharrof0000-ux/al-quran-research`
Base branch: `main`
Audit branch: `maintenance/chatbot-only-audit`
Base commit: `08c42c821d16df6e6c6f9e83ff182c16d8b50932`

## Scope and safety
- This branch is an isolated planning/audit branch.
- No files have been deleted or changed on `main`.
- No deployment, D1 provisioning, secret changes, or production changes were performed.
- Cleanup must preserve the existing chatbot UI, backend routing, AI provider access, research API, security controls, and tests.

## Keep (required until dependency tests prove otherwise)
- `index.html`, `manifest.webmanifest`, `sw.js`, PWA icons, `favicon.svg`
- `ui/home-v1/**` (current entry UI referenced by the live app shell)
- `ui/auth/**` (auth/profile drawer assets referenced by current UI)
- `chat-system.js` and scripts directly loaded by the current UI
- `backend/cors-entry.js`, `backend/worker-entry.js`, `backend/worker.js`
- `backend/chat-recovery.js`, `backend/ai-research-brain.js`, `backend/research-output-style.js`
- `backend/research-api.js`, `backend/research-project-context.js`, `backend/research-memory.js`
- `backend/research-record-gate.js`, `backend/research-intelligence-router.js`, `backend/research-context.js`
- Worker config, required migrations/schema/data, API contracts, smoke tests, build checks, and security tests.

## Defer / isolate (not safe to delete yet)
- Voice journal/transcript processing: currently imported by `backend/worker.js`; first remove or gate the import and test chat + voice UX.
- Private research library/retrieval: routed in `backend/worker-entry.js`; confirm whether Chat UI exposes the feature and whether access controls are relied on.
- Quran reader/data, tafsir, QGWLI and evidence stores: these may underpin research answers and citations; classify file-by-file before removal.
- Android/PWA-related assets: current PWA shell uses manifest, service worker, icons and home UI; Android-only build assets can be considered separately.
- Tool engine: inspect current script references and registrations before removal.
- Project Agent/autonomous workflows and 15-minute automation: isolate only after checking shared workflow files, secrets and branch protections.

## Removal candidates (only after reference scan and tests)
- Robot/animation standalone demos and their assets.
- Historical design-preview HTML copies and obsolete backup pages not referenced by the current app.
- Superseded chat prototypes (`chat.html`, `chatbox-v28-live.html`, old bridge scripts) only after checking links, scripts, workflows and deployment entrypoint.
- Unused standalone demo pages and experiments.

## Confirmed dependency observations
1. `sw.js` app shell caches `index.html`, `manifest.webmanifest`, `ui/home-v1/home-v1.html`, CSS/JS, auth drawer assets, and icon engine.
2. `ui/home-v1/home-v1.html` contains Quran reader sections and a composer with research/file/math/private-research tools; UI cleanup requires script-level event/dependency analysis.
3. `backend/worker-entry.js` imports the main chat worker, research API, chat recovery, AI Research Brain, output style, project context, research memory, record gate, private research, query router, and research context.
4. `backend/worker.js` imports `voice-journal-engine.js`; deleting that engine directly would break Worker module loading.
5. `.github/workflows/chat-smoke-test.yml` checks the live Worker health and a Bengali AI chat response.
6. `.github/workflows/worker-bundle-contract.yml` builds a dry-run Worker bundle; preserve as a regression guard.

## Required next checks before any deletion
- Read all script/link imports in current UI and all dynamic imports/fetch routes.
- Inspect all backend imports, Worker route handlers, environment bindings and deployment entrypoints.
- Inspect workflow triggers and references to candidate paths.
- Identify current production entrypoint and verify live chat health without changing production.
- Inspect the SQLite DB and schema files using a binary-safe method; do not infer DB contents from file size.
- Inspect the keystore-like `android/app/ci-debug.p12.b64` securely; do not print secret bytes or commit decoded material.
- Build/test the proposed reduced application in this branch, then open a draft PR for review. Do not merge without explicit approval.
