import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const entry = await readFile('backend/worker-entry.js', 'utf8');
const bridge = await readFile('backend/research-center-lexicon.js', 'utf8');
const router = await readFile('backend/research-intelligence-router.js', 'utf8');
const chatUi = await readFile('ui/home-v1/home-v1.js', 'utf8');

assert.ok(entry.includes("import { loadResearchCenterLexicon } from './research-center-lexicon.js';"), 'existing Worker must import the Research Center bridge');
assert.ok(entry.includes('const lexicon=await loadResearchCenterLexicon(message);'), 'existing chat request must load Research Center context');
assert.ok(entry.includes('Research Center lexicon context (read-only)'), 'Research Center context must be passed into the existing model prompt');
assert.ok(entry.includes('research_center_lexicon_entry_ids:lexicon.entry_ids'), 'existing chat response must expose lexicon provenance metadata');
assert.ok(entry.includes('PROPOSED/PILOT_PROPOSALS') && entry.includes('exact synonym'), 'existing AI prompt must preserve provisional status and synonym distinctions');
assert.ok(bridge.includes("RAW_BASE='https://raw.githubusercontent.com/mosharrof0000-ux/al-quran-research/main/'"), 'bridge must read from the canonical repository');
assert.ok(bridge.includes('MAX_ENTRIES=6') && bridge.includes('MAX_CONTEXT_CHARS=12000'), 'bridge retrieval must remain bounded');
assert.ok(bridge.includes('status:index.status') && bridge.includes('entry_ids:entries.map'), 'bridge must retain lexicon status and entry IDs');
assert.ok(bridge.includes('NOT final or independently verified'), 'bridge must label records as provisional');
assert.ok(!/method\s*:\s*['"](?:POST|PUT|PATCH|DELETE)['"]/.test(bridge), 'bridge must remain read-only');
assert.ok(router.includes("type:'synonym'") && router.includes("type:'lexicon'"), 'query router must recognize synonym and lexicon requests');
assert.ok(chatUi.includes("const CHAT_ENDPOINT='https://al-quran-research.mosharroff0000.workers.dev'"), 'existing Quran Researcher UI endpoint must remain the chat destination');
assert.ok(chatUi.includes('fetch(CHAT_ENDPOINT'), 'existing chatbot must continue using its current interface');
console.log('PASS: Existing chatbot is wired to the read-only Research Center lexicon bridge.');
