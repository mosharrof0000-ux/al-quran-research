# Persistent Research Command API — Isolated Pilot v1

Base path: `/commands-api` on the isolated Project Agent Worker.

Authentication: Bearer token matching either the private chat password or the Project Agent access token. Never place credentials in URLs or logs.

## Read commands
- `GET /commands-api` — list persisted commands and their statuses.
- `POST /commands-api` with `{"action":"list"}` — same result.

## Create a persistent objective
```json
{
  "action": "create",
  "instruction": "আমার বাংলা প্রতিশব্দগুলো আরবি মূল শব্দের সঙ্গে ভাষাগতভাবে বাড়াও; প্রমাণসহ নতুন প্রতিশব্দ খুঁজে বের করো।",
  "mode": "BOTH"
}
```
The API stores the original instruction and a normalized interpretation, stable command ID, status, progress placeholder, policy constraints, version, and audit event. Default mode is BOTH (manual plus intended automatic mode). Automatic execution remains disabled and reports `PENDING_EXPLICIT_SCHEDULE_APPROVAL` until the user approves the exact unattended schedule and runtime policy.

## Manual planning run
```json
{
  "action": "run",
  "command_id": "RC-...",
  "idempotency_key": "unique-run-key"
}
```
This calls the configured model to produce a bounded research plan and stores it at `docs/agent-work/research-runs/<run-id>.json`. The run status is `PLAN_ONLY`: it is not external source retrieval, completed research, or verified findings. Repeating the same idempotency key after the first run returns the prior result. The registry uses compare-and-swap writes and a per-command two-minute lease to reject overlapping manual runs. If a lease expires after a crashed request, a later run may recover it; any orphaned artifact remains non-canonical.

## Manual source discovery
\`\`\`json
{
  "action": "discover_sources",
  "command_id": "RC-...",
  "query": "Arabic lexicography Quranic root semantics"
}
\`\`\`
Queries Crossref, OpenAlex, and Google Books for bibliographic metadata and saves up to 15 candidates under \`docs/agent-work/source-candidates/\`. Results are always \`UNVERIFIED\` and do not establish source contents, exact page locators, or linguistic claims. Provider failures are reported separately. No copyrighted book text is copied.

## Lifecycle
- `{"action":"pause","command_id":"..."}`
- `{"action":"resume","command_id":"..."}`
- `{"action":"cancel","command_id":"..."}`
- `{"action":"update","command_id":"...","instruction":"..."}`

Cancelled/completed commands cannot be resumed. Updating creates a new command version; previous events remain in the audit list.

## Storage and safety
- Isolated GitHub branch: `agent/research-center-foundation`
- Registry: `docs/agent-work/commands/registry.json`
- Run artifacts: `docs/agent-work/research-runs/`
- No Production/D1 writes, merge, deployment, or schedule change.
- External research artifacts must remain proposal-first and provenance-backed.
- A failed registry read other than HTTP 404 fails closed; it must never silently replace a registry with an empty one.
- GitHub contents API SHA checks reject conflicting concurrent updates rather than silently overwriting them.

## Pilot limitations
The API persists/manages commands and can generate manual plans only. It does not yet execute active commands on Cron, ingest external sources, run independent evidence evaluation, or update canonical D1. Scheduler leases, robust concurrency control, source connectors, and promotion gates remain subsequent work. Do not report a command as autonomously executing until scheduled runs, checkpoints, and end-to-end recovery have been proven.
