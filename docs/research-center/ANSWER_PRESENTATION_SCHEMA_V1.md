# Quran Research Answer Presentation Contract v1

Status: implemented in the isolated Project Agent chat response contract and responsive renderer. This is a presentation schema, not a claim that underlying facts or sources have been verified.

## Product principle
This is a specialist Quran research interface, not a general-purpose chat skin. Every answer should help an ordinary reader understand the conclusion first, then let them inspect the relevant linguistic or documentary detail. Tables are selected by research type; never force every question into one generic table.

## Standard answer envelope
The chat API requests JSON and accepts this versioned envelope:
- \`schema_version\`: \`1\`
- \`research_type\`: \`VERSE | WORD | ROOT | MORPHOLOGY | GRAMMAR | SYNONYM | TRANSLATION_COMPARISON | THEMATIC | SOURCE_REVIEW | GENERAL_QURAN\`
- \`title\`, \`short_answer\`
- \`sections[]\`: each has a title, plain-language description, optional columns/rows, and notes
- \`sources[]\`: bibliographic identity, author, edition, locator, URL, verification status, and which claim it supports
- \`certainty\`: qualitative evidence state and rationale
- \`limitations[]\`, \`next_questions[]\`

The model is instructed to use at most six sections, eight columns, eight rows per table, and eight source records. If no factual table can be supported, it must leave columns and rows empty rather than fabricate a table.

## Research-specific table patterns
Choose only the sections useful for the question. The following are design patterns, not mandatory columns in every answer.

### Verse / ayah study
1. Ayah context: Surah, ayah, Arabic text, immediately relevant context.
2. Token analysis: token, lemma/root, morphology, grammatical role, contextual sense.
3. Syntax and rhetoric: phrase/structure, grammatical relation, effect on meaning.
4. Translation comparison: translator/version, wording, semantic match, addition/omission, unresolved ambiguity.
5. Evidence and uncertainty: claim, supporting evidence, counter-evidence, status.

### Word / lemma study
1. Word identity: Arabic form, transliteration if useful, lemma, root, pattern.
2. Morphology: form, gender/number/person/tense or applicable features.
3. Quran usage: occurrence/location, phrase, contextual sense.
4. Sense map: core sense, extended sense, context-specific equivalent, limits.

### Root study
1. Root letters and derived forms.
2. Derived form / pattern / lemma / grammatical category.
3. Quranic occurrence and context.
4. Meaning clusters with evidence and counterexamples; do not assume every derivative has one identical sense.

### Morphology / grammar study
1. Arabic token or phrase.
2. Morphological parsing.
3. Syntactic role and governing relation.
4. Competing parses, evidence, and impact on translation.

### Synonym / Bengali equivalent study
1. Arabic lemma and contextual sense.
2. Bengali candidate.
3. Relation class: exact synonym, near-synonym, contextual equivalent, explanatory gloss, or non-equivalent.
4. Semantic overlap, difference, usage context, evidence, and confidence rationale.
Do not call two words exact synonyms merely because one Bengali word can translate both in a particular verse.

### Translation comparison
1. Arabic source segment.
2. Translator and exact translation segment (only when source text is available).
3. Semantic match, narrowing/broadening, addition/omission, grammatical fit, context fit.
4. Evidence, uncertainty, and unresolved alternatives.
Translator biography or self-described method is contextual metadata only; never infer creed or use identity as a truth score.

### Theme / topic study
1. Topic definition and scope.
2. Relevant verses grouped by linguistic/contextual relation.
3. Shared terms and meaningful differences.
4. Evidence strength, exceptions, and counter-evidence.
Do not present a thematic grouping as an explicit Quranic taxonomy unless the evidence supports that claim.

### Source review
1. Bibliographic identity and edition.
2. Exact locator and accessible text status.
3. Claim extracted from the source.
4. What it supports, what it does not support, and independent corroboration.
A metadata-only search result remains UNVERIFIED; it cannot be cited as proof of a source's contents.

## Presentation and accessibility
- Lead with a concise, ordinary-language answer before tables.
- Give each research section a distinct title and short explanation.
- Use table headings that explain the content; do not overload tables with unrelated fields.
- Keep citations/source records and qualitative certainty separate from the analysis table.
- Show limitations and unresolved questions in a visibly distinct caution area.
- On mobile, retain equal outer page gutters and place wide tables in a horizontally scrollable container; never shrink text until it becomes unreadable.
- Render all model-provided text through text nodes, not HTML injection. Links are clickable only when they are valid HTTP(S) URLs.
- Preserve the structured answer in chat history so follow-up questions retain the underlying data rather than only a flattened visual transcript.

## Honesty and fallback
The current chat has no external source-retrieval tool. It must not claim live lookup or source verification. When the model response is not valid version-1 JSON, the UI may display it as plain text rather than inventing table data. A structured answer is a presentation improvement, not independent linguistic verification.
