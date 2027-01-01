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

## Lifecycle
- `{"action":"pause","command_id":"..."}`
- `{"action":"resume","command_id":"..."}`
- `{"action":"cancel","command_id":"..."}`
- `{"action":"update","command_id":"...","instruction":"..."}`

Cancelled/completed commands cannot be resumed. Updating creates a new command version; previous events remain in the audit list.

## Storage and safety
- Isolated GitHub branch: `agent/research-center-foundation`
- Registry: `docs/agent-work/commands/registry.json`
- No Production/D1 writes, merge, deployment, or schedule change.
- External research artifacts must remain proposal-first and provenance-backed.
- A failed registry read other than HTTP 404 fails closed; it must never silently replace a registry with an empty one.
- GitHub contents API SHA checks reject conflicting concurrent updates rather than silently overwriting them.

## Pilot limitation
This API persists and manages commands. It does not yet execute active commands on Cron, ingest external sources, or update canonical D1. Those require a separate scheduler approval and subsequent source/evidence pipeline. Do not report a command as autonomously executing until scheduled runs, checkpoints, and end-to-end recovery have been proven.
