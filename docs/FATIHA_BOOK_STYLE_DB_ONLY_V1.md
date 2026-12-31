# সূরা ফাতিহা — Database-only Book Reader v1

Status: IMPLEMENTED ON ISOLATED BRANCH — TESTING REQUIRED

## User-facing output contract

When a user requests the complete Surah Al-Fatihah, the chat response must render seven ayahs in canonical order. Each ayah is presented as:
1. Arabic original text
2. Bengali pronunciation
3. Bengali translation

The layout uses a title and clear verse separators suitable for a printed/book-like reading experience.

## Data authority and fail-closed rules

- The only content source is the project's own Research API and its canonical project dataset/D1 records.
- The reader must not fetch Quran text, Bengali pronunciation, or translation from a third-party website, external API, browser reader proxy, or AI model.
- Every ayah must have a matching sequence number and a VERIFIED Arabic text record.
- Every ayah must have a non-empty Bengali pronunciation field with pronunciation_status=VERIFIED.
- Every ayah must have a non-empty Bengali translation field with translation_status=VERIFIED.
- All seven records must be present. A partial surah is not displayed as a complete surah.
- If any field is missing, unverified, out of order, or the dataset cannot be loaded, the chat returns a clear missing-data notice. It must not fill gaps from model knowledge or external sources.
- Display formatting may add headings/separators only; stored Arabic, pronunciation and translation strings are emitted verbatim.
- This reader route returns before Gemini/other conversational providers and identifies itself as project-database-only.

## Current dataset limitation

At the time of implementation, `data/fatiha-master-v1.json` contains seven Arabic ayah strings with `text_status=VERIFIED`, but it does not contain the full-surah Bengali pronunciation or Bengali translation fields required by this reader. The current D1 schema has token-level pronunciation rows for part of ayah 1 with PROPOSED status and no approved full-ayah translation decisions. Therefore the reader is expected to fail closed until the missing project-owned records are populated and marked VERIFIED through the project's source/provenance and review workflow.

## Implementation

- `backend/worker-entry.js`: detects full-Surah Fatiha reading requests, loads `/api/v1/surah/1`, validates all seven records and fields, formats only stored strings, and blocks external/model fallback.
- `scripts/test-fatiha-book-reader-gate.mjs`: verifies incomplete data is blocked, complete VERIFIED project fixtures render in order, single-ayah requests are not expanded, and no model call occurs.

## Safety

This change does not modify or overwrite the canonical master dataset, the D1 database, source registry, or existing Reader sources. No new Quran text, pronunciation, or translation content is inserted by this change.
