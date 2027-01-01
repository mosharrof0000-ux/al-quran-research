# Al-Quran Research Center — Model-Neutral Architecture (Foundation)

Status: proposal / implementation blueprint. This document does not authorize production, D1, deployment, or scheduled-workflow changes.

## Mission
Build a durable, evidence-centred, model-neutral knowledge system for Quran research. The durable asset is the curated knowledge base and its provenance, not any single language model. Any future model should be able to retrieve, inspect, cite, challenge, and contribute through stable contracts.

## Non-negotiable research principles
1. Quranic Arabic, intra-Quran usage, morphology, syntax, rhetoric, context, and traceable linguistic evidence are primary for linguistic conclusions.
2. No sect, creed, madhhab, ideology, translator reputation, or institutional affiliation is an authority that decides correctness. Publicly documented translator biography or stated methodology may be recorded as contextual metadata only; never use inferred creed as a truth score.
3. Separate: direct Quran text; lexical/grammatical evidence; translator wording; interpretive additions; historical claims; contemporary scientific claims; and unresolved hypotheses.
4. Preserve competing plausible analyses and counter-evidence. Do not force a single conclusion when evidence is insufficient.
5. Every research assertion should carry provenance: source/work, author/editor where known, edition/version, page/section/URL, access date, quotation or precise paraphrase, language, rights/licence note, and verification state.
6. AI-generated research is provisional until it passes the project's explicit evidence and review gates. Never label it human-verified when it is not.
7. Respect copyright, source terms, privacy, rate limits, and robots/access restrictions. Store metadata and limited justified excerpts rather than copying entire copyrighted works.
8. Do not fabricate sources, page numbers, translator identities, biographies, or confidence values.

## Logical agents (can share a model initially)
- Quran Research Agent: answers Quran questions using approved internal corpus and evidence retrieval; it does not browse indiscriminately or silently promote unverified external claims.
- Global Linguistic Research Agent: follows persistent user commands, discovers external lexicons, grammars, translations, scholarly publications and primary sources; compares them against project gaps; proposes evidence-backed additions.
- Evaluation Agent: independently checks citations, linguistic reasoning, contradiction handling, duplicate detection, and answer completeness. It must not merely repeat the producer model's conclusion.
- Router / Orchestrator: classifies user questions, dispatches to the correct capability, and combines results with source boundaries visible. A user can override routing.
These are role boundaries, not a requirement for four separately trained models. Model providers can be swapped behind adapters.

## Knowledge architecture
Use a canonical, versioned data contract with stable IDs and export/import support:
- QuranVerse / QuranToken: canonical surah/ayah/token coordinates and source edition.
- LexicalEntry: Arabic lemma/root, morphology, senses, usage notes, and language-specific equivalents.
- SenseRelation: synonym, near-synonym, antonym, hypernym, derivation, contextual equivalent; relation type must be explicit.
- Translation / TranslationSegment: translator, title, language, edition, publication metadata, verse mapping, exact wording and rights metadata.
- TranslatorProfile: verifiable public biography and self-described translation methodology, with citations; sensitive or inferred identity/creed is excluded.
- ReferenceWork / SourceRecord: bibliographic identity, edition, author/editor, stable locator, URL/DOI, licence/access conditions, retrieval date.
- EvidenceClaim: claim, supporting and opposing evidence, method, scope, uncertainty, status, evaluator result.
- Comparison: aligned source Arabic, translation segments, semantic overlap/difference, omissions/additions, grammar fit, contextual fit, and rationale.
- ResearchCommand / ResearchRun / ResearchArtifact: persistent command lifecycle, checkpoints, logs, findings, and resumability.
- EvaluationCase / EvaluationResult: repeatable benchmark questions, expected evidence requirements, observed errors, regression history.
- KnowledgeRevision: immutable change history, before/after values, authoring agent/model/version, evidence, approval state, rollback pointer.

Keep canonical data separate from embeddings/search indexes. Search indexes and embeddings are rebuildable derived artifacts, never the only copy of knowledge. Prefer relational records plus explicit relations; introduce a graph projection only when query needs justify it.

## Research pipeline
1. Parse user command or question and identify scope, constraints, priority, language, output and persistence semantics.
2. Read current project corpus and prior research checkpoints before searching.
3. Generate a gap list and a source discovery plan.
4. Retrieve permitted sources; record provenance immediately.
5. Extract candidate claims and align them to Quran tokens, senses, translations or topics.
6. Run linguistic analysis and counter-analysis; distinguish synonym from near-synonym and context-specific equivalent.
7. Evaluate source quality, directness, edition, corroboration, contradictions, copyright and uncertainty.
8. Run independent evaluation and regression checks.
9. Store findings as proposals first. Promotion to canonical corpus follows an explicit policy gate, with immutable revision history and rollback.
10. Save checkpoint, unresolved questions, next actions and command progress so the next scheduled run resumes safely.

## Model-neutral interfaces
Define versioned JSON schemas and adapters for:
- chat completion / tool calling;
- embeddings (optional and replaceable);
- structured extraction;
- independent evaluation;
- retrieval and citation rendering.
Store model/provider/version, prompt or policy version, tool versions, and run parameters for reproducibility. No provider-specific response format should leak into canonical records.

## Specialist chat presentation
The Quran Research Center chat uses a versioned structured answer envelope and selects research-specific sections/tables for verse, word, root, morphology, grammar, synonym, translation, theme, and source review questions. It presents a plain-language answer first, then relevant tables, source provenance, qualitative certainty, limitations, and next research questions. Mobile tables scroll horizontally within balanced page gutters. See `ANSWER_PRESENTATION_SCHEMA_V1.md`. Presentation structure does not itself verify claims or sources.

## Quranic Arabic–Bengali research lexicon
The centre will maintain a versioned, project-owned lexicon whose entries are linked to Quran tokens, lemma/root analysis, contextual senses, Bengali equivalents, source evidence, counter-evidence, and revision history. It is not a flat translation list and must distinguish exact synonyms, near-synonyms, contextual equivalents, explanatory glosses, and non-equivalents. See `LEXICON_DATA_CONTRACT_V1.md` for the record contract, Arabic normalization rules, research workflow, interface views, pilot scope, and acceptance tests. The dictionary must be populated from evidence-backed proposals and must never claim full coverage until coverage metrics prove it.

## Quality measurement
Do not use a single vague "intelligence score". Maintain separate measurable metrics:
- source citation precision and locator completeness;
- factual support rate and unsupported-claim rate;
- Arabic morphology/syntax assessment against curated cases;
- synonym-vs-near-synonym classification;
- translation alignment and omission/addition detection;
- contradiction and counter-evidence recall;
- duplicate rate and provenance completeness;
- regression pass rate;
- abstention/calibration quality on insufficient evidence.
Benchmarks must include adversarial and ambiguous examples and be versioned. A model change must pass the same benchmark before adoption.

## Security and operational boundaries
- Research work and proposed data changes stay isolated from Production.
- Manual and automatic modes both remain available and user-controlled.
- Persistent commands continue until changed, paused, or cancelled; a later explicit command may supersede a prior command according to defined scope.
- Cron is only a wake-up mechanism; it must not itself imply permission to mutate production data.
- Use bounded runtime, retries, rate limits, per-run budgets, idempotency keys, leases/locks, and dead-letter states.
- Never store API keys or passwords in repository records, logs, research artifacts, or prompts.
- Production, canonical D1 migrations, live deployment, merge, and destructive data changes require their own approval gates.
- Maintain backups, migration rollback, audit logs, and least-privilege tokens.

## Delivery stages
A. Architecture and command lifecycle contract (this document and companion command spec).
B. Read-only inventory of existing schemas, APIs, Worker bindings, and data lineage.
C. Persistent command engine with explicit status, pause/resume/cancel/supersede, checkpoints, idempotency, and tests on isolated storage.
D. Source discovery and provenance ingestion.
E. Linguistic analysis, translation comparison, and independent evaluation.
F. Model-neutral retrieval API and unified chat routing.
G. Benchmarks, observability, controlled pilot, and only then separately approved production rollout.

## Acceptance criteria
The center is not considered operational until an end-to-end test proves: a user command persists; a scheduled run resumes from its checkpoint without duplicating work; source provenance is retained; proposals are not silently promoted; pause/cancel/supersede are respected; manual mode still works; model/provider can be swapped without changing canonical data; and Production remains untouched during the isolated pilot.
