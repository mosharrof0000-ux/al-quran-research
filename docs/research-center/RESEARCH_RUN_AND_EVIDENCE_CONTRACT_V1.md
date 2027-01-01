# Research Run and Evidence Contract v1

Status: schema and operating contract for the isolated pilot. The current Worker implements MANUAL planning runs only; it does not yet perform web/library retrieval or assert linguistic findings.

## Run stages
- PLAN_ONLY: a bounded plan was generated; no external sources were retrieved.
- SOURCES_COLLECTED: source records were captured with provenance.
- ANALYSIS_DRAFT: linguistic claims and counter-claims were extracted.
- EVALUATION_PENDING: independent review is required.
- PROPOSAL_READY: evidence package is complete enough for review.
- ACCEPTED / REJECTED: explicit promotion decision recorded.
- BLOCKED / FAILED: reason and recovery action recorded.

Never map PLAN_ONLY to research completed or verified.

## Current manual planning run
Authenticated `POST /commands-api`:
```json
{
  "action": "run",
  "command_id": "RC-...",
  "idempotency_key": "user-generated-unique-run-key"
}
```
The Worker asks the configured model for a small structured plan and stores it at `docs/agent-work/research-runs/<run-id>.json` on the isolated research branch. It updates the command checkpoint and run history. Repeating the same key after a completed run returns the prior run. Concurrent execution locking is not yet implemented; avoid simultaneous calls for the same command until lease support is delivered.

## SourceRecord minimum fields
```json
{
  "schema_version": "1",
  "source_id": "stable-id",
  "source_type": "LEXICON | GRAMMAR | TRANSLATION | ACADEMIC_WORK | PRIMARY_SOURCE",
  "title": "verified title",
  "author_editor": [],
  "translator": null,
  "edition": null,
  "publisher": null,
  "publication_year": null,
  "language": "ar",
  "url_or_doi": null,
  "locator": null,
  "retrieved_at": "ISO-8601",
  "access_conditions": "OPEN | RESTRICTED | UNKNOWN",
  "rights_note": "metadata and limited excerpt only unless reuse is permitted",
  "verification_status": "UNVERIFIED | METADATA_CHECKED | CONTENT_CHECKED | INDEPENDENTLY_CORROBORATED",
  "evidence_ids": []
}
```

## EvidenceClaim minimum fields
- stable claim ID and exact claim text;
- scope (verse/token/lemma/translation/topic);
- claim type (lexical, morphology, syntax, rhetoric, translation, historical, scientific, interpretive);
- supporting evidence IDs and opposing evidence IDs;
- method and alternative analysis;
- certainty label with rationale, never a fabricated numeric score;
- source locators and quote/excerpt boundaries;
- status and independent evaluator result.

## Translation comparison
Compare aligned Arabic source segment and translation segment. Record separately:
- semantic overlap;
- narrowing/broadening;
- omission/addition;
- grammatical fit;
- context fit;
- interpretive expansion;
- unresolved ambiguity.
Translator background is contextual metadata only. Do not infer or score creed, sect, or personal belief.

## Evaluation benchmark format
Each benchmark case must include:
- question and scope;
- required source/evidence types;
- accepted answer properties, not merely a memorized wording;
- known ambiguity and counter-evidence;
- prohibited unsupported claims;
- scoring rubric and version.
Measure citation precision, locator completeness, linguistic classification accuracy, counter-evidence recall, unsupported-claim rate, and abstention quality separately.

## Promotion gate
A research artifact stays a proposal until required provenance fields are complete, source rights are respected, contradictory evidence is represented, and an independent evaluation passes. No automated promotion to canonical Quran text or Production D1 is permitted in this pilot.


## Current manual bibliographic discovery
Authenticated \`POST /commands-api\`:
\`\`\`json
{
  "action": "discover_sources",
  "command_id": "RC-...",
  "query": "Arabic lexicography Quranic root semantics"
}
\`\`\`
The isolated Worker queries Crossref, OpenAlex, and Google Books metadata endpoints. It stores up to 15 candidate records in \`docs/agent-work/source-candidates/\`. Provider failures are reported independently so partial results can still be preserved. Every candidate is \`UNVERIFIED\`: metadata discovery is not proof that a book contains a particular claim, nor that its edition/page/quotation has been checked. The system must inspect source content and exact locators before using it as evidence. Search results are limited to bibliographic metadata and do not copy book contents.
