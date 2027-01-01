# Quranic Arabic–Bengali Research Lexicon Contract v1

Status: isolated-branch data contract and build plan. This document defines the dictionary structure; it does not claim that the lexicon is populated, complete, or independently verified.

## Purpose
Build a project-owned, versioned Quranic Arabic–Bengali research lexicon from Quran-token evidence. It is a research database, not a replacement for classical dictionaries and not a flat list of one-word translations. The durable unit is a **sense in context**, linked to the Arabic lemma, root, morphology, Quran occurrences, Bengali equivalents, and traceable evidence.

## Core rules
1. Distinguish Arabic surface form, normalized form, lemma, and root. Never treat them as interchangeable.
2. A root is a morphological relation, not proof that all derivatives share one meaning.
3. Separate core lexical sense, derived/extended sense, Quran-contextual sense, and translator wording.
4. Classify Bengali candidates as EXACT_SYNONYM, NEAR_SYNONYM, CONTEXTUAL_EQUIVALENT, EXPLANATORY_GLOSS, or NOT_EQUIVALENT. Explain overlap and difference; do not inflate a contextual translation into an exact synonym.
5. Every proposed sense and Bengali equivalent must link to Quran occurrences and evidence. Preserve counterexamples and competing analyses.
6. Preserve uncertainty. Use UNVERIFIED, PROPOSED, EVIDENCE_SUPPORTED, INDEPENDENTLY_CORROBORATED, or REJECTED; never silently promote a model suggestion.
7. Do not invent dictionary citations, editions, page numbers, quotations, or source contents. Metadata-only discovery is not content verification.
8. No sectarian/doctrinal authority scoring. Translator and author background is contextual metadata only.
9. Respect copyright: store bibliographic metadata, concise permitted excerpts, paraphrase, locators, and rights notes; do not copy whole copyrighted dictionary entries.
10. The lexicon is never declared complete merely because all currently indexed Quran tokens have been processed.

## Canonical record shape
Each record is a JSON object with `schema_version: "1"` and these logical fields:

- `entry_id`: stable ID, e.g. `LEX-AR-<ROOT_OR_LEMMA>-001`.
- `arabic`: `surface_forms[]`, `normalized_forms[]`, `lemma`, `root_letters[]`, `root_type` (TRILITERAL, QUADRILITERAL, OTHER, UNKNOWN), `transliteration` (optional).
- `morphology[]`: Quran token reference, pattern/wazn, form, part of speech, inflectional features, and parse status.
- `senses[]`: stable `sense_id`, concise definition, sense class (CORE, EXTENDED, CONTEXTUAL, FUNCTIONAL), semantic domain, usage notes, scope limits, and status.
- `occurrences[]`: canonical surah/ayah/token coordinates, exact Quran token/phrase, lemma/root link, local context, proposed sense link, and analysis status.
- `bengali_equivalents[]`: Bengali candidate, relation class, register, semantic overlap, semantic difference, suitable contexts, unsuitable contexts, and evidence links.
- `sense_relations[]`: typed links to other entries/senses (SYNONYM, NEAR_SYNONYM, ANTONYM, HYPERNYM, HYPONYM, DERIVATION, CONTEXTUAL_OVERLAP); direction and rationale are explicit.
- `evidence[]`: source ID, exact locator, concise excerpt or precise paraphrase, language, evidence role (SUPPORTS, OPPOSES, QUALIFIES), verification state, rights note.
- `alternatives[]`: competing parses or semantic analyses with supporting/opposing evidence.
- `review`: status, qualitative certainty rationale, evaluator notes, unresolved questions.
- `provenance`: created/updated timestamps, authoring agent/model/version, prompt/contract version, source dataset version, revision history and rollback reference.

All IDs must be stable and all cross-record links resolvable. Unknown values remain null/UNKNOWN rather than being guessed. Exact JSON property naming may evolve only through a versioned migration.

## Arabic text normalization
- Preserve the exact canonical Quran text separately from normalized search keys.
- Store the source text edition/version and token coordinates.
- Normalization must be reversible or accompanied by the original string; do not erase hamza, alif variants, ta marbuta, ya/alif maqsura, shadda, vowel marks, or other distinctions from the canonical text.
- Search normalization may create additional keys, but may never overwrite the original Quran token.
- Tokenization and clitic segmentation must retain alignment to the original verse text.

## Research workflow
1. Load canonical Quran text, tokenization, existing research records, and prior lexicon revisions.
2. Identify lemma/root and morphology candidates; label automated parses as proposals.
3. Group occurrences without assuming identical contextual meaning.
4. Build a sense map from intra-Quran usage and permitted lexicon/grammar sources.
5. Generate Bengali equivalents per sense, then classify each relation and document differences.
6. Search for counterexamples and alternative parses; compare relevant dictionaries and grammars with exact edition/locator.
7. Run an independent evaluator against the original Arabic context and evidence package.
8. Save a versioned proposal; never overwrite a prior accepted revision.
9. Promote only after provenance completeness, rights checks, counter-evidence review, and independent evaluation pass.
10. Add benchmark cases so later model changes cannot silently degrade accepted entries.

## Dictionary views in the specialist interface
- **শব্দভুক্তি:** Arabic form, lemma, root, transliteration, morphology.
- **অর্থস্তর:** core/extended/contextual senses kept separate.
- **কুরআনিক ব্যবহার:** verse and token occurrence table with contextual sense.
- **বাংলা প্রতিশব্দ:** candidate, relation class, semantic overlap/difference, suitable context.
- **সমার্থক-নিকটার্থক মানচিত্র:** typed relations; no unqualified synonym lists.
- **প্রমাণ ও বিকল্প বিশ্লেষণ:** sources, exact locators, opposing evidence, uncertainty, review status.
- **ইতিহাস:** version, changes, evaluator result, rollback link.

Only show sections relevant to the question. On mobile, keep balanced outer gutters and horizontally scroll wide tables.

## Initial scope and rollout
- Start with a small pilot of selected surahs/ayahs and words already under research; do not claim full Quran coverage.
- Build the schema, validators, import/export contract, and duplicate detection before bulk population.
- Reuse existing canonical Quran token/verse IDs and research-record IDs; do not create a second competing Quran text corpus.
- Keep dictionary proposals on the isolated research branch/storage. Production D1, public deployment, scheduled bulk ingestion, and automatic acceptance remain separately gated.
- Track coverage explicitly: verses/tokens processed, lemmas identified, senses proposed/accepted, Bengali candidates evaluated, unresolved entries, and source-verification completeness.

## Minimum acceptance tests
- Surface form, lemma, and root remain distinct.
- Multiple senses for one lemma can coexist.
- One root can link to multiple lemmas without merging their meanings.
- A Bengali candidate can be NEAR_SYNONYM or CONTEXTUAL_EQUIVALENT without being mislabeled EXACT_SYNONYM.
- Supporting and opposing evidence are both retained.
- Unverified source metadata cannot be rendered as verified evidence.
- Arabic canonical text remains unchanged by search normalization.
- Revisions are append-only/versioned and rollback-addressable.
- Mobile tables remain readable and do not collapse the page gutters.
