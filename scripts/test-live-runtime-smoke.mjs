#!/usr/bin/env node
'use strict';

import assert from 'node:assert/strict';

const WORKER = 'https://al-quran-research.mosharrof0000.workers.dev';
const PAGES = 'https://mosharrof0000-ux.github.io/al-quran-research/';
const EXPECTED_VERSION = '2026-09-11-response-limit-fix';
const VERIFIED_ARABIC = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchBounded(url, options = {}, label = url) {
  const maxRetries = 2;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(10000)
      });
      if (response.status !== 429 && response.status < 500) return response;
      if (attempt === maxRetries) return response;
      console.warn(`RETRY ${label}: transient HTTP ${response.status}; attempt ${attempt + 2}/${maxRetries + 1}`);
    } catch (error) {
      if (attempt === maxRetries) throw new Error(`${label} failed after ${maxRetries + 1} bounded attempts: ${error?.message || error}`);
      console.warn(`RETRY ${label}: transient network/timeout error; attempt ${attempt + 2}/${maxRetries + 1}`);
    }
    await sleep(500 * (attempt + 1));
  }
  throw new Error(`${label} exhausted retries`);
}

async function main() {
  // Check the deployed version first. Do not POST if production does not advertise
  // the version whose deterministic verified-data route this test expects.
  const health = await fetchBounded(`${WORKER}/health`, { method: 'GET' }, 'Worker health');
  assert.equal(health.status, 200, `Worker health HTTP status was ${health.status}`);
  const healthBody = await health.json();
  assert.equal(healthBody.ok, true, 'Worker health must report ok=true');
  assert.equal(healthBody.service, 'al-quran-research-chat', 'Unexpected Worker service');
  assert.equal(healthBody.version, EXPECTED_VERSION, 'Production version mismatch; skipped POST to avoid any model-provider call');
  console.log('PASS Worker health: service and expected version confirmed');

  const apiStatusResponse = await fetchBounded(`${WORKER}/api/v1/status`, { method: 'GET' }, 'Research API status');
  assert.equal(apiStatusResponse.status, 200, `Research API status HTTP status was ${apiStatusResponse.status}`);
  const apiStatus = await apiStatusResponse.json();
  assert.equal(apiStatus.api_version, '1.1', 'Live Research API must expose version 1.1');
  assert.ok(['D1', 'github-json-fallback'].includes(apiStatus.storage), `Unexpected Research API storage mode: ${apiStatus.storage}`);
  assert.ok(typeof apiStatus.dataset_version === 'string' && apiStatus.dataset_version.length > 0, 'Research API must report a dataset version');
  console.log(`PASS live Research API status: v${apiStatus.api_version}, storage=${apiStatus.storage}, dataset=${apiStatus.dataset_version}`);

  const ayahResponse = await fetchBounded(`${WORKER}/api/v1/ayah/1/1`, { method: 'GET' }, 'Research API Fatiha 1:1');
  assert.equal(ayahResponse.status, 200, `Research API Fatiha 1:1 HTTP status was ${ayahResponse.status}`);
  const ayah = await ayahResponse.json();
  assert.equal(ayah.arabic_text, VERIFIED_ARABIC, 'Live Research API must return the exact Fatiha 1:1 Arabic fixture');
  assert.ok(['D1', 'master-dataset'].includes(ayah.source), `Unexpected ayah source: ${ayah.source}`);
  console.log(`PASS live Research API Fatiha 1:1: source=${ayah.source}`);

  const page = await fetchBounded(PAGES, { method: 'GET' }, 'Live Pages');
  assert.equal(page.status, 200, `Live Pages HTTP status was ${page.status}`);
  assert.match(page.headers.get('content-type') || '', /text\/html/i, 'Live Pages must return HTML');
  const html = await page.text();
  assert.ok(html.length > 100, 'Live Pages HTML response is unexpectedly short');
  console.log('PASS Live Pages: HTTP 200 and HTML document received');

  // This exact prompt resolves to the stored provisional research record.
  // The Worker must return the D1-backed record and block all model fallback.
  const message = 'সূরা ১ আয়াত ২-এর শব্দ, ধাতু, রূপতত্ত্ব, ব্যাকরণ ও আক্ষরিক বাংলা অর্থ ভাষাতাত্ত্বিকভাবে বিশ্লেষণ করুন';
  const chat = await fetchBounded(WORKER, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'https://mosharrof0000-ux.github.io'
    },
    body: JSON.stringify({ message, mode: 'ayah' })
  }, 'Verified Bengali chat round-trip');
  assert.equal(chat.status, 200, `Bengali chat HTTP status was ${chat.status}`);
  const chatBody = await chat.json();
  assert.equal(chatBody.provider, 'project-ai-research-record', 'Expected exact stored project research record');
  assert.equal(chatBody.answer_format, 'AI_RESEARCH_PROVISIONAL');
  assert.equal(chatBody.knowledge_gate?.reason, 'EXACT_STORED_PROJECT_RECORD');
  assert.equal(chatBody.knowledge_gate?.external_fallback, false);
  assert.equal(chatBody.model_answer_blocked, true);
  assert.equal(chatBody.research_context_ref, '1:2');
  assert.equal(chatBody.research_record?.status, 'AI_RESEARCH_PROVISIONAL');
  assert.ok(typeof chatBody.answer === 'string' && chatBody.answer.trim().length > 0, 'Stored research answer must be non-empty');
  console.log('PASS live Bengali chat round-trip: exact D1 research record; model fallback blocked');
  console.log('RESULT: 5/5 live runtime smoke checks passed');
}

main().catch((error) => {
  console.error('FAIL live runtime smoke:', error?.stack || error);
  process.exitCode = 1;
});
