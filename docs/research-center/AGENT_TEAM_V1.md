# Specialist AI Research Team — v1

## Purpose
Register a complete project-internal specialist team for Quranic linguistic research. The team is evidence-first, model-neutral, non-sectarian, and designed for ordinary-reader-friendly structured outputs.

## Membership
All eight roles in `data/research-center/agent-team-v1.json` are registered project members. Membership means a versioned role contract and routing identity, not a GitHub human collaborator or a separately deployed AI process.

## Members and responsibilities
1. **Shamim — Research Director & Orchestrator:** classifies requests, coordinates specialist work, and composes the final answer.
2. **Arabic Linguistics Specialist:** root, lemma, morphology, syntax, grammar, and contextual analysis.
3. **Bengali Lexicon Specialist:** Bengali glosses, exact/near/contextual synonym distinctions, and semantic relations.
4. **Quran Corpus & Occurrence Specialist:** canonical text, token references, and corpus occurrence coverage.
5. **Translation Comparison Specialist:** source-grounded translation segment comparisons and semantic differences.
6. **Source Discovery & Provenance Specialist:** bibliographic discovery and source traceability; metadata is not content verification.
7. **Independent AI Evaluator:** separate evaluation pass, counter-evidence, uncertainty, and ABSTAIN decisions.
8. **Knowledge Curator & Version Manager:** artifact lineage, versioning, indexes, conflict detection, and change logs.

## Routing contract
- Every request is owned by the coordinator.
- Select specialists by task type; a verse question may involve corpus + linguistics + lexicon, while a translation comparison uses corpus + translation + source roles.
- The evaluator must be a logically separate pass; a single model response must never be described as independent evaluation.
- Store outputs as provisional research artifacts with provenance and explicit confidence/limitations.
- Only the coordinator publishes the reader-facing structured answer after checking that each included contribution has an evidence/status label.

## Execution truthfulness
Current state: the eight roles are registered and addressable through the project agent-team registry API. The current chat still runs through one configured model call; it has not yet started eight independent AI processes, task queues, or a live multi-agent execution runtime. The registry is the membership foundation for that next stage.

## Non-negotiable safeguards
- No human aqidah, sectarian doctrine, or ideology is an authority for linguistic conclusions.
- AI research remains AI-generated and provisional unless a defined evidence gate is met.
- Never invent Quran text, occurrences, source contents, page numbers, translator identities, or URLs.
- Never equate a shared root with identical meaning or exact synonymy.
- Preserve canonical Arabic text; normalization is only for search keys.
- Automatic unattended execution, canonical D1 writes, merge, and production deployment remain disabled/not authorized.
- Manual and automatic modes remain separate; this team registration does not change schedules or Cron.

## API
Authenticated `GET /agents-api` returns the registered roster. Authenticated `POST /agents-api` with `{"action":"list"}` returns the same roster; `{"action":"get","agent_id":"QRC-LING-002"}` returns one member. This endpoint is read-only.
