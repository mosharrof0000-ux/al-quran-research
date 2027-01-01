# Lexicon Independent Review Protocol v1

Status: pilot policy. This protocol defines a future independent evaluation gate; it does not claim that an independent evaluator is already running.

## Separation of duties
- Producer: proposes token parsing, senses, Bengali equivalents, and evidence links.
- Evaluator A: checks Arabic token/lemma/root/morphology and Quran-context fit.
- Evaluator B: independently challenges sense boundaries, Bengali relation labels, counterexamples, and source locators.
- Adjudicator: records unresolved disagreement; may retain multiple analyses. It must not force consensus.
- The producer cannot mark its own proposal independently corroborated.

These roles may initially use different prompts/models, but independence is about separate reasoning, evidence access, and recorded disagreement—not merely changing model names.

## Review sequence
1. Validate record schema, stable IDs, token coordinates, and source references.
2. Compare canonical Arabic text and tokenization to the exact dataset version.
3. Reconstruct all available Quran occurrences for the lemma/root; report coverage and missing occurrences.
4. Evaluate each sense separately; do not merge derivatives solely because they share a root.
5. Evaluate each Bengali candidate's relation class and document semantic overlap, differences, and unsuitable contexts.
6. Search for counterexamples and alternative parses; link both supporting and opposing evidence.
7. Inspect every cited source at its exact edition and locator. Metadata-only records remain UNVERIFIED.
8. Check copyright/access conditions and excerpt boundaries.
9. Record evaluator identity (agent/model/prompt version), timestamp, result, reasons, and disagreements.
10. Promote only if required gates pass; otherwise keep PROPOSED, DISPUTED, or BLOCKED.

## Decision rules
- `PROPOSED`: generated or imported candidate; not yet independently checked.
- `EVIDENCE_SUPPORTED`: direct evidence and locators are checked, but independent corroboration is incomplete.
- `INDEPENDENTLY_CORROBORATED`: both evaluators independently pass, required source checks pass, and material counter-evidence is represented.
- `DISPUTED`: evaluators or sources materially disagree; preserve alternatives.
- `REJECTED`: evidence contradicts the proposal; retain rejection reason for audit.
- Missing evidence is not negative proof. It requires abstention or a lower status.

## Required review record
Each review must include entry/revision ID, evaluator role, model and prompt version, exact input record hash, evidence IDs examined, checks performed, pass/fail/abstain per check, reasons, counterexamples, unresolved questions, timestamp, and previous review link.

## Pilot benchmark invariants
1. A shared root does not imply identical sense.
2. A shared Bengali gloss does not imply exact synonymy.
3. Metadata-only source discovery never supports CONTENT_CHECKED.
4. Canonical Quran text cannot be overwritten by normalized search text.
5. Unresolved source or linguistic conflicts remain visible and block automatic promotion.
6. An evaluator must be able to return ABSTAIN without penalty when evidence is insufficient.
