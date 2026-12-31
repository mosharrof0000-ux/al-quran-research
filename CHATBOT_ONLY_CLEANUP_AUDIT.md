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

## Additional confirmed frontend and deployment observations
1. The repository root `index.html` is the public GitHub Pages entrypoint and embeds `ui/home-v1/home-v1.html` in an iframe; it also loads root `chat-system.js` and registers `sw.js`.
2. The current `ui/home-v1/home-v1.html` loads `home-v1.js`, CSS, auth drawer assets and `assets/icon-engine/aqr-icon-engine.js`.
3. The checked-in `ui/home-v1/home-v1.js` is a loader, not the full application logic. It downloads the core script from jsDelivr pinned to commit `272a7d0d285d5942ca83ccd0a1751bc7a2921d7e`, then applies runtime text patches. This external pinned dependency must be preserved or replaced with a verified local copy before simplifying or deleting related files.
4. Root `chat-system.js` points directly to `https://al-quran-research.mosharrof0000.workers.dev/`, loads `tool-engine.js` dynamically, and includes browser SpeechRecognition / SpeechSynthesis features. It also fetches a QGWLI Fatiha fixture. Therefore, the tool engine and fixture are not automatically removable; check their exact runtime call paths.
5. `backend/wrangler.jsonc` names `cors-entry.js` as the Worker entrypoint and configures Cloudflare AI binding plus a Gemini model variable. The D1 binding remains commented out; do not treat production D1 as active.
6. The current Worker route chain exposes private research, reader proxy/diagnostics, Research API, direct Gemini, then fallback chat. Backend modules used by these routes are part of the live dependency graph unless routes are deliberately removed and tested.
7. The workflow set includes both chatbot tests and shared deploy/entrypoint workflows. Do not delete whole workflow directories; inspect triggers and each workflow's references individually.

## Confirmed dependency observations
1. `sw.js` app shell caches `index.html`, `manifest.webmanifest`, `ui/home-v1/home-v1.html`, CSS/JS, auth drawer assets, and icon engine.
2. `ui/home-v1/home-v1.html` contains Quran reader sections and a composer with research/file/math/private-research tools; UI cleanup requires script-level event/dependency analysis.
3. `backend/worker-entry.js` imports the main chat worker, research API, chat recovery, AI Research Brain, output style, project context, research memory, record gate, private research, query router, and research context.
4. `backend/worker.js` imports `voice-journal-engine.js`; deleting that engine directly would break Worker module loading.
5. `.github/workflows/chat-smoke-test.yml` checks the live Worker health and a Bengali AI chat response.
6. `.github/workflows/worker-bundle-contract.yml` builds a dry-run Worker bundle; preserve as a regression guard.


## Live-entrypoint conflict resolved from current source files
- Current `main/index.html` embeds `ui/home-v1/home-v1.html` and loads `chat-system.js`.
- `.github/workflows/live-entrypoint-sync.yml` explicitly verifies that same target (`ui/home-v1/home-v1.html`) and preserves the chat-system script. This supports `ui/home-v1` as the current repository-canonical Pages entrypoint.
- `LIVE_CONNECTION_MAP.md` and `MASTER_INSTRUCTION.md` still describe an older path through `chatbox-v28-live.html`; that documentation is stale relative to the current index and the canonical sync workflow.
- `chatbox-v28-live.html` still contains a standalone chat implementation and worker URLs, but the current root index does not load it. Treat it as legacy/standalone until live runtime is confirmed.
- Direct live-site and Worker checks could not be completed through the available read-only web access in this audit; no live endpoint success is claimed.
- Two GitHub Actions run records were created by the audit-branch documentation commits for the D1 workflow, but both show zero jobs. The workflow itself is configured for `workflow_dispatch` only and its deploy job additionally requires `ENABLE_D1_PROVISION_DEPLOY == 'true'`. No D1 provisioning or deployment occurred.

## Strong removal candidates (still branch-only; not deleted)
- Robot/animation standalone pages: `design-preview-page1-chatbox-robot-demo.html`, `design-preview-page1-robot-walk-demo.html`, `design-preview-two-robots-40.html`, `design-preview-work*.html`, `design-preview.html`, `project-agent-demo.html`, and related wrapper pages. Search results show some older wrapper pages reference the robot demo; remove wrapper + target only as a set after checking all references.
- Historical design preview backups are not current runtime dependencies, but should be retained in Git history rather than copied into the reduced app.
- `chat.html` appears to be a separate general-purpose Mosharrof assistant interface, not the current Al-Quran home/chat UI. Do not keep it as a second chatbot unless user confirms it is required.
- `chatbox-v28-live.html` is an older standalone chatbot candidate, not the current root index target; keep until live deployment is conclusively checked.

## Required next checks before any deletion
- Read all script/link imports in current UI and all dynamic imports/fetch routes.
- Inspect all backend imports, Worker route handlers, environment bindings and deployment entrypoints.
- Inspect workflow triggers and references to candidate paths.
- Identify current production entrypoint and verify live chat health without changing production.
- Inspect the SQLite DB and schema files using a binary-safe method; do not infer DB contents from file size.
- Inspect the keystore-like `android/app/ci-debug.p12.b64` securely; do not print secret bytes or commit decoded material.
- Build/test the proposed reduced application in this branch, then open a draft PR for review. Do not merge without explicit approval.
