import assert from 'node:assert/strict';
import { formatResearchContextReference, getResearchContext, parseAyahReference } from '../backend/research-context.js';

const cases = [
  ['সূরা ফাতিহা আয়াত ১', { ref: [1, 1], detected: true }],
  ['আল-ফাতিহার ১ নম্বর আয়াত', { ref: [1, 1], detected: true }],
  ['সূরা ফাতিহার প্রথম আয়াত বিশ্লেষণ', { ref: [1, 1], detected: true }],
  ['সূরা ফাতিহার ষষ্ঠ আয়াত বিশ্লেষণ', { ref: [1, 6], detected: true }],
  ['সূরা আল-ফাতিহার সপ্তম আয়াত', { ref: [1, 7], detected: true }],
  ['সূরা ফাতিহার ৬ষ্ঠ আয়াত', { ref: [1, 6], detected: true }],
  ['সুরা ফাতেহা ছয় নম্বর আয়াত বাংলা অনুবাদ', { ref: [1, 6], detected: true }],
  ['সূরা ফাতেহার ছয় নম্বর আয়াত', { ref: [1, 6], detected: true }],
  ['ছয় নম্বর আয়াতের বাংলা অর্থ বলুন, সূরা ফাতেহার', { ref: [1, 6], detected: true }],
  ['ফাতেহা থেকে ছয় নম্বর আয়াতটা অনুবাদ করুন', { ref: [1, 6], detected: true }],
  ['সূরা ফাতিহার আয়াত নম্বর ৬-এর ব্যাখ্যা চাই', { ref: [1, 6], detected: true }],
  ['sixth verse of Surah Fatiha translation', { ref: [1, 6], detected: true }],
  ['সূরা ফাতিহার ৬ নম্বর আয়াতের অর্থ কী?', { ref: [1, 6], detected: true }],
  ['শুধু ছয় নম্বর আয়াতের অনুবাদ দিন', { ref: null, detected: true }],
  ['সূরা 1:1', { ref: [1, 1], detected: true }],
  ['সূরা ২:২৫৫', { ref: [2, 255], detected: true }],
  ['সূরা 0:1', { ref: null, detected: true }],
  ['সূরা 115:1', { ref: null, detected: true }],
  ['সূরা 1:287', { ref: null, detected: true }],
  ['সূরা ফাতিহা আয়াত 0', { ref: null, detected: true }],
  ['সূরা বাকারা আয়াত 255', { ref: [2, 255], detected: true }],
  ['সূরা নিসা আয়াত 5', { ref: null, detected: true }],
  ['কুরআনের ভাষাতত্ত্ব কী?', { ref: null, detected: false }]
];
for (const [query, expected] of cases) assert.deepEqual(parseAyahReference(query), expected, query);

assert.equal(formatResearchContextReference([1, 1]), '1:1');
assert.equal(formatResearchContextReference([2, 255]), '2:255');
assert.equal(formatResearchContextReference(null), null, 'unmapped surah must not crash fail-closed response formatting');
assert.equal(formatResearchContextReference([2]), null, 'malformed reference must be rejected');
assert.equal(formatResearchContextReference([0, 1]), null, 'surah below the Quran range must be rejected');
assert.equal(formatResearchContextReference([115, 1]), null, 'surah above the Quran range must be rejected');
assert.equal(formatResearchContextReference([1, 287]), null, 'ayah above the general Quran range must be rejected');

const env = { DB: { binding: 'test' } };
const record = {
  ayah_id: 'S001-A001', surah_number: 1, ayah_number: 1,
  arabic_text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  dataset_version: 'pilot-v1', dataset_status: 'PILOT',
  source_file: 'data/fatiha-master-v1.json', text_status: 'VERIFIED',
  analysis_status: 'PENDING', tokens: [{ token_id: 'Q001001-W001' }], evidence: []
};
let receivedEnv;
const found = await getResearchContext('সূরা ফাতিহা আয়াত ১', env, async (request, passedEnv) => {
  receivedEnv = passedEnv;
  assert.equal(request.url, 'https://research.local/api/v1/ayah/1/1');
  return new Response(JSON.stringify(record), { status: 200, headers: { 'Content-Type': 'application/json' } });
});
assert.equal(receivedEnv, env, 'the runtime environment must be passed to the Research API');
assert.equal(found.reference_detected, true);
assert.equal(found.used, true);
assert.equal(found.provenance.source_file, 'data/fatiha-master-v1.json');
assert.match(found.context, /S001-A001/);

let unsupportedApiCalled = false;
const unsupported = await getResearchContext('সূরা নিসা আয়াত 5', env, async () => {
  unsupportedApiCalled = true;
  return new Response('{}', { status: 200 });
});
assert.equal(unsupported.reference_detected, true);
assert.equal(unsupported.used, false);
assert.equal(unsupportedApiCalled, false, 'unmapped surah must fail closed without querying an invalid numeric reference');

let invalidReferenceApiCalled = false;
const invalidReference = await getResearchContext('সূরা 115:1', env, async () => {
  invalidReferenceApiCalled = true;
  return new Response(JSON.stringify(record), { status: 200 });
});
assert.equal(invalidReference.reference_detected, true);
assert.equal(invalidReference.ref, null);
assert.equal(invalidReference.used, false);
assert.equal(invalidReferenceApiCalled, false, 'out-of-range numeric references must fail closed before API access');

const missing = await getResearchContext('সূরা বাকারা আয়াত 255', env, async () => new Response('{"error":"AYAH_NOT_FOUND"}', { status: 404 }));
assert.deepEqual(missing.ref, [2, 255]);
assert.equal(missing.reference_detected, true);
assert.equal(missing.used, false);

const ordinalAyah = await getResearchContext('সূরা ফাতিহার ষষ্ঠ আয়াত বিশ্লেষণ', env, async request => {
  const url = new URL(request.url);
  assert.equal(url.pathname, '/api/v1/ayah/1/6', 'ordinal single-ayah wording must request only ayah 6');
  return new Response(JSON.stringify({
    ...record,
    ayah_id: 'S001-A006',
    ayah_number: 6,
    arabic_text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ'
  }), { status: 200 });
});
assert.deepEqual(ordinalAyah.ref, [1, 6]);
assert.equal(ordinalAyah.used, true, 'a Bengali ordinal ayah reference must load a single scoped record');

const wholeSurahFixture = {
  dataset_version: '2026-09-04-fatiha-master-v1',
  status: 'PILOT',
  ayahs: Array.from({ length: 7 }, (_, index) => ({
    ayah_id: `S001-A${String(index + 1).padStart(3, '0')}`,
    ayah_number: index + 1,
    text_status: 'VERIFIED'
  }))
};
const wholeSurah = await getResearchContext('সূরা আল-ফাতিহার সম্পূর্ণ ভাষাগত গবেষণা', env, async request => {
  const url = new URL(request.url);
  if (url.pathname === '/api/v1/surah/1') {
    return new Response(JSON.stringify(wholeSurahFixture), { status: 200 });
  }
  const match = url.pathname.match(/\/api\/v1\/ai-research\/1\/(\d+)$/);
  assert.ok(match, `unexpected whole-surah research route: ${url.pathname}`);
  const ayahNumber = Number(match[1]);
  return new Response(JSON.stringify({
    record_id: 'AI-RR-S001-FATIHA-001',
    version: 3,
    status: 'AI_RESEARCH_PROVISIONAL',
    source_file: 'data/ai-research/fatiha-ai-research-v2.json',
    glossary_version: 'arabic-grammar-bn-v1',
    arabic_grammar_glossary_bn: [{term_ar:'مجرور',pronunciation_bn:'মাজরুর',meaning_bn:'কাসরা-যুক্ত পদ',status:'AI_RESEARCH_PROVISIONAL'}],
    ayah_id: `S001-A${String(ayahNumber).padStart(3, '0')}`,
    ayah_number: ayahNumber
  }), { status: 200 });
});
assert.equal(wholeSurah.used, true, 'all seven verified ayah texts and matching provisional research records should load');
const bengaliAyahRequest = await getResearchContext('সুরা ফাতেহার বাংলা আয়াত', env, async request => {
  const url = new URL(request.url);
  if (url.pathname === '/api/v1/surah/1') return new Response(JSON.stringify(wholeSurahFixture), { status: 200 });
  const match = url.pathname.match(/\\/api\\/v1\\/ai-research\\/1\\/(\\d+)$/);
  assert.ok(match, `unexpected Bengali-ayah research route: ${url.pathname}`);
  const ayahNumber = Number(match[1]);
  return new Response(JSON.stringify({
    record_id: 'AI-RR-S001-FATIHA-001', version: 3, status: 'AI_RESEARCH_PROVISIONAL',
    source_file: 'data/ai-research/fatiha-ai-research-v2.json',
    glossary_version: 'arabic-grammar-bn-v1',
    arabic_grammar_glossary_bn: [{term_ar:'مجرور',pronunciation_bn:'মাজরুর',meaning_bn:'কাসরা-যুক্ত পদ',status:'AI_RESEARCH_PROVISIONAL'}],
    ayah_id: `S001-A${String(ayahNumber).padStart(3, '0')}`, ayah_number: ayahNumber
  }), { status: 200 });
});
assert.equal(bengaliAyahRequest.used, true, 'the phrase বাংলা আয়াত must resolve to the complete stored Fatiha translation context');
assert.deepEqual(bengaliAyahRequest.ref, [1, 0]);
const wholeEnvelope = JSON.parse(wholeSurah.context);
assert.equal(wholeEnvelope.provenance.ai_research_version, 3, 'provenance must expose the actual v3 record version');
assert.equal(wholeEnvelope.ai_research.version, 3, 'whole-surah context must expose the v3 record version');
assert.equal(wholeEnvelope.ai_research.glossary_version, 'arabic-grammar-bn-v1');
assert.ok(wholeEnvelope.ai_research.arabic_grammar_glossary_bn[0].pronunciation_bn);
assert.equal(wholeEnvelope.ai_research.ayahs.length, 7);
assert.ok(wholeEnvelope.ai_research.ayahs.every(item => item.status === 'AI_RESEARCH_PROVISIONAL' && item.version === 3), 'compact ayah records must retain provisional status and common version');

const mixedVersion = await getResearchContext('সূরা ফাতিহার সম্পূর্ণ ভাষাগত গবেষণা', env, async request => {
  const url = new URL(request.url);
  if (url.pathname === '/api/v1/surah/1') {
    return new Response(JSON.stringify(wholeSurahFixture), { status: 200 });
  }
  const match = url.pathname.match(/\/api\/v1\/ai-research\/1\/(\d+)$/);
  const ayahNumber = Number(match[1]);
  return new Response(JSON.stringify({
    record_id: 'AI-RR-S001-FATIHA-001',
    version: ayahNumber === 7 ? 2 : 3,
    glossary_version: 'arabic-grammar-bn-v1',
    arabic_grammar_glossary_bn: [{term_ar:'مجرور',pronunciation_bn:'মাজরুর',meaning_bn:'কাসরা-যুক্ত পদ',status:'AI_RESEARCH_PROVISIONAL'}],
    status: 'AI_RESEARCH_PROVISIONAL',
    ayah_id: `S001-A${String(ayahNumber).padStart(3, '0')}`,
    ayah_number: ayahNumber
  }), { status: 200 });
});
assert.equal(mixedVersion.used, false, 'mixed AI research versions must fail closed');

console.log('PASS: 11 reference parsing cases; bounds validation; env/provenance; missing-record fail-closed; whole-Fatiha v3 glossary/version consistency and mixed-version rejection.');
