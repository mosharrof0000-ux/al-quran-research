# Persistent Research Command Engine — Contract v1

Status: design contract for isolated implementation. No cron, Worker deployment, or D1 change is made by this document.

## User-facing semantics
A natural-language instruction may create a persistent research objective. It remains active across conversations and scheduled runs until the user explicitly changes, pauses, resumes, or cancels it. The system must distinguish a persistent objective from a one-time question.

Examples:
- "আমার বাংলা প্রতিশব্দগুলো আরবি থেকে ভাষাগতভাবে বাড়াও; খুঁজে খুঁজে বের করো" => persistent objective.
- "এই শব্দটির অর্থ কী?" => one-time query unless persistence is explicit.
- "আগের কাজ চালিয়ে যাও" => resume the active objective(s) in scope.
- "এখন বিরতি দাও" => pause; preserve checkpoint.
- "এই নির্দেশ বাতিল করো" => cancel; retain audit history, stop future runs.
- "নতুন দায়িত্ব: ..." => create a new objective; do not silently erase unrelated objectives.
- "আগের নির্দেশের বদলে ..." => supersede the identified objective and preserve its history.

## Required command record
{
  "schema_version": "1",
  "command_id": "stable opaque ID",
  "owner_scope": "project",
  "instruction_original": "exact user instruction",
  "instruction_normalized": "interpreted objective, constraints and deliverables",
  "status": "ACTIVE | PAUSED | CANCELLED | COMPLETED | BLOCKED | NEEDS_CLARIFICATION",
  "mode": "MANUAL | AUTOMATIC | BOTH",
  "priority": 50,
  "created_at": "ISO-8601",
  "updated_at": "ISO-8601",
  "next_run_at": "ISO-8601 or null",
  "schedule_policy": "configured policy ID",
  "scope": {"collections": [], "languages": [], "verse_ranges": [], "topics": []},
  "constraints": {"source_policy": "provenance-required", "write_policy": "proposal-first"},
  "progress": {"completed_units": 0, "total_units": null, "percent": null, "checkpoint_ref": null},
  "last_run_id": null,
  "supersedes_command_id": null,
  "version": 1
}

## Lifecycle rules
- ACTIVE: eligible for automatic scheduled execution and manual continuation.
- PAUSED: never auto-runs; manual execution requires explicit user request.
- CANCELLED: never runs again; history remains immutable.
- COMPLETED: terminal unless user explicitly reopens or clones it.
- BLOCKED: stops repeated failing execution; stores exact reason and recovery requirement.
- NEEDS_CLARIFICATION: do not guess essential scope or permissions.
- Superseding one command must not cancel other unrelated commands.
- A command edit creates a new version and audit event; preserve original instruction.
- User intent to start/change/pause/cancel must be acknowledged with the resulting command ID/status. Never claim persistence unless storage confirms it.

## Run and checkpoint contract
Each run has:
- run_id, command_id, command_version, started_at, finished_at;
- trigger MANUAL or SCHEDULED;
- status QUEUED/RUNNING/WAITING_FOR_RECOVERY/SUCCEEDED/PARTIAL/BLOCKED/FAILED/CANCELLED;
- idempotency_key, lease_owner, lease_expires_at;
- source requests and provenance IDs;
- artifacts/proposal IDs;
- checkpoint input/output and next_action;
- model/provider/version, policy version, prompt version;
- usage, latency, retries, error class, and safe diagnostic summary.

A run must acquire an atomic lease before work. Duplicate triggers with the same idempotency key must not execute the same unit twice. Expired leases may be recovered. Checkpoint after each bounded unit, not only at the end. Retry transient errors with backoff; do not repeatedly retry exhausted quota, permission errors, invalid sources, or deterministic schema failures. Enforce per-run and per-day budgets.

## Command parsing and confirmation
- Explicit start/change/pause/resume/cancel language is authoritative.
- If a command is ambiguous about whether it should persist, ask one concise question.
- Never infer that a one-off question replaces a persistent command.
- Keep the exact user instruction and a separate normalized interpretation.
- Before enabling unattended runs for a new command, show the interpreted scope, schedule/budget and data-write policy; require explicit confirmation for any change that can mutate canonical data or alter existing schedules.
- Preserve both manual and automatic operation modes.

## Research artifact policy
External findings first enter a proposal/research layer. Each item requires source title, author/editor if known, edition, publication date if known, exact locator, URL/DOI, retrieval date, language, rights note, extracted claim, relation to Quran token/verse/translation, supporting and opposing evidence, and verification state.
Never infer a translator's creed or personal belief. Store religious/methodological self-descriptions only when publicly stated and relevant, with direct citation; never use them to score linguistic correctness.
Do not call a near-synonym an exact synonym. Record relation types explicitly.
Do not auto-promote low-confidence or single-source claims to canonical Quran data.

## Notifications and status
Expose active commands, status, next run, last run, progress, blocked reason, source count, proposal count, and last checkpoint. A status report must distinguish "worker health", "scheduled trigger ran", "research completed", and "canonical data updated"; these are not interchangeable.
