#!/usr/bin/env node
'use strict';

import assert from 'node:assert/strict';
import { handleResearchApi } from '../backend/research-api.js';

const VERIFIED_ARABIC = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

// D1 Arabic text is reconciled against the first-party master dataset stored in D1.
globalThis.caches = { default: { match: async () => null, put: async () => {} } };
globalThis.fetch = async (url) => {
  assert.match(String(url), /fatiha-master-v1\.json$/);
  return new Response(JSON.stringify({
    dataset_version: '2026-09-04-fatiha-master-v1',
    status: 'PILOT',
    surah: { surah_number: 1, name_bn: 'সূরা আল-ফাতিহা' },
    ayahs: [{
      ayah_id: 'S001-A001',
      ayah_number: 1,
      arabic_text: VERIFIED_ARABIC,
      text_status: 'VERIFIED',
      analysis_status: 'ANALYSIS_PENDING'
    }]
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};

function mockDb({ missingAyah = false, failStatus = false } = {}) {
  return {
    prepare(sql) {
      const statement = {
        args: [],
        bind(...args) { this.args = args; return this; },
        async first() {
          if (sql.includes('FROM dataset_release')) {
            if (failStatus) throw new Error('mock D1 unavailable');
            return { dataset_version: '2026-09-04-fatiha-master-v1', schema_version: '1.4', status: 'PILOT', source_file: 'data/fatiha-master-v1.json' };
          }
          if (sql.includes('FROM api_schema_version')) {
            return { api_version: '1.1', schema_version: '1.4', status: 'ACTIVE' };
          }
          if (sql.includes('COUNT(*) AS count FROM master_dataset')) {
            return { count: 1 };
          }
          if (sql.includes('FROM master_dataset')) {
            return { dataset_version: '2026-09-04-fatiha-master-v1', dataset_json: JSON.stringify({
              dataset_version: '2026-09-04-fatiha-master-v1',
              status: 'PILOT',
              surah: { surah_id: 'S001', surah_number: 1, name_ar: 'الفاتحة', name_bn: 'সূরা আল-ফাতিহা', ayah_count: 7 },
              ayahs: [{
                ayah_id: 'S001-A001',
                ayah_number: 1,
                arabic_text: VERIFIED_ARABIC,
                text_status: 'VERIFIED',
                analysis_status: 'ANALYSIS_PENDING'
              }]
            }) };
          }
          if (sql.includes('COUNT(*) AS count FROM ai_research_dataset')) {
            return { count: 1 };
          }
          if (sql.includes('FROM ai_research_dataset')) {
            return { dataset_json: JSON.stringify({
              record_id: 'AI-RR-S001-FATIHA-001',
              version: 2,
              status: 'AI_RESEARCH_PROVISIONAL',
              scope: { surah_number: 1, dataset_version: '2026-09-04-fatiha-master-v1' },
              ayahs: [{
                ayah_id: 'S001-A001',
                ayah_number: 1,
                arabic_text: VERIFIED_ARABIC,
                proposed_translation_bn: 'পরম দয়াময়, অতি করুণাময় আল্লাহর নামে।',
                proposed_pronunciation_bn: 'বিসমিল্লাহ',
                translation_status: 'AI_RESEARCH_PROVISIONAL',
                pronunciation_status: 'AI_RESEARCH_PROVISIONAL',
                tokens: [{ position: 1, arabic: 'بِسْمِ' }]
              }]
            }) };
          }
          if (sql.includes('FROM surah WHERE')) {
            return { surah_id: 'S001', surah_number: 1, name_ar: 'الفاتحة', name_transliteration: 'Al-Fatihah', status: 'ACTIVE', version: 1 };
          }
          if (sql.includes('FROM surah s JOIN ayah a')) {
            if (missingAyah) return null;
            return {
              surah_number: 1,
              name_ar: 'الفاتحة',
              name_transliteration: 'Al-Fatihah',
              ayah_id: 'S001-A001',
              ayah_number: 1,
              arabic_text: VERIFIED_ARABIC,
              text_version: 1,
              status: 'ACTIVE'
            };
          }
          return null;
        },
        async all() {
          if (sql.includes('FROM ayah WHERE')) {
            return { results: [{
              ayah_id: 'S001-A001',
              ayah_number: 1,
              arabic_text: VERIFIED_ARABIC,
              text_version: 1,
              status: 'ACTIVE'
            }] };
          }
          if (sql.includes('FROM token t')) {
            return { results: [{
              token_id: 'S001-A001-T001',
              position: 1,
              surface_form: 'بِسْمِ',
              normalized_form: 'بسم',
              bengali_pronunciation: 'বিসমি',
              part_of_speech: 'PARTICLE+NOUN',
              features_json: '{"certainty":"HIGH"}'
            }] };
          }
          return { results: [] };
        }
      };
      return statement;
    }
  };
}

async function request(path, { method = 'GET', db = mockDb() } = {}) {
  const response = await handleResearchApi(new Request('https://research.test' + path, { method }), { DB: db });
  assert.ok(response instanceof Response, 'Research API must return a Response for /api/v1 routes');
  return { response, body: await response.json() };
}

const tests = [
  ['status reports versioned D1 metadata', async () => {
    const { response, body } = await request('/api/v1/status');
    assert.equal(response.status, 200);
    assert.equal(body.api_version, '1.1');
    assert.equal(body.schema_version, '1.4');
    assert.equal(body.dataset_version, '2026-09-04-fatiha-master-v1');
    assert.equal(body.source, 'data/fatiha-master-v1.json');
    assert.equal(body.storage, 'D1');
    assert.equal(body.ai_research_records, 1);
    assert.equal(body.master_dataset_records, 1);
  }],
  ['D1 surah list reconciles each Arabic row against the canonical master dataset', async () => {
    const { response, body } = await request('/api/v1/surah/1');
    assert.equal(response.status, 200);
    assert.equal(body.dataset_version, '2026-09-04-fatiha-master-v1');
    assert.equal(body.source_file, 'data/fatiha-master-v1.json');
    assert.equal(body.ayahs.length, 1);
    assert.equal(body.ayahs[0].text_status, 'VERIFIED');
    assert.equal(body.ayahs[0].arabic_text, VERIFIED_ARABIC);
  }],
  ['ayah 1:1 returns the exact supplied Arabic fixture and token provenance', async () => {
    const { response, body } = await request('/api/v1/ayah/1/1');
    assert.equal(response.status, 200);
    assert.equal(body.arabic_text, VERIFIED_ARABIC);
    assert.equal(body.ayah_id, 'S001-A001');
    assert.equal(body.source, 'D1');
    assert.equal(body.text_status, 'VERIFIED', 'D1 Arabic text must be reconciled to the verified master record');
    assert.equal(body.master_text_match, true);
    assert.equal(body.source_file, 'data/fatiha-master-v1.json');
    assert.equal(body.dataset_version, '2026-09-04-fatiha-master-v1');
    assert.equal(body.tokens.length, 1);
    assert.equal(body.tokens[0].token_id, 'S001-A001-T001');
  }],
  ['AI research endpoint reads the exact provisional record from D1', async () => {
    const { response, body } = await request('/api/v1/ai-research/1/1');
    assert.equal(response.status, 200);
    assert.equal(body.record_id, 'AI-RR-S001-FATIHA-001');
    assert.equal(body.version, 2);
    assert.equal(body.status, 'AI_RESEARCH_PROVISIONAL');
    assert.equal(body.ayah_id, 'S001-A001');
    assert.equal(body.translation_status, 'AI_RESEARCH_PROVISIONAL');
    assert.equal(body.pronunciation_status, 'AI_RESEARCH_PROVISIONAL');
    assert.equal(body.tokens.length, 1);
  }],
  ['invalid ayah reference fails closed before querying a record', async () => {
    const { response, body } = await request('/api/v1/ayah/1/0');
    assert.equal(response.status, 400);
    assert.equal(body.error, 'INVALID_AYAH_REFERENCE');
  }],
  ['missing ayah remains a 404 instead of fabricated text', async () => {
    const { response, body } = await request('/api/v1/ayah/1/2', { db: mockDb({ missingAyah: true }) });
    assert.equal(response.status, 404);
    assert.equal(body.error, 'AYAH_NOT_FOUND');
    assert.equal(body.arabic_text, undefined);
  }],
  ['write methods are rejected by the read-only API', async () => {
    const { response, body } = await request('/api/v1/status', { method: 'POST' });
    assert.equal(response.status, 405);
    assert.equal(body.error, 'METHOD_NOT_ALLOWED');
  }],
  ['unknown v1 endpoint is explicit', async () => {
    const { response, body } = await request('/api/v1/not-a-route');
    assert.equal(response.status, 404);
    assert.equal(body.error, 'UNKNOWN_ENDPOINT');
  }],
  ['D1 failure returns a bounded unavailable response', async () => {
    const { response, body } = await request('/api/v1/status', { db: mockDb({ failStatus: true }) });
    assert.equal(response.status, 503);
    assert.equal(body.error, 'RESEARCH_DATA_UNAVAILABLE');
    assert.equal(body.message, 'গবেষণা ডেটা এখন পাওয়া যাচ্ছে না।');
  }]
];

let passed = 0;
for (const [name, run] of tests) {
  try {
    await run();
    passed++;
    console.log('PASS', name);
  } catch (error) {
    console.error('FAIL', name, '-', error?.stack || error);
  }
}
console.log(`RESULT: ${passed}/${tests.length} research API contract tests passed`);
if (passed !== tests.length) process.exit(1);
console.log('STATUS: PASS');
