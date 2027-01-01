import assert from 'node:assert/strict';

const endpoint = process.env.WORKER_URL || 'https://al-quran-research.mosharrof0000.workers.dev/';
async function ask(message) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, mode: 'general', language: 'bn' })
  });
  const body = await response.json();
  assert.equal(response.ok, true, 'Worker HTTP response must succeed for: ' + message);
  assert.ok(body.answer, 'Worker must return an answer for: ' + message);
  return body;
}

const words = await ask('সুরা ফাতেহা কয়টি শব্দ');
assert.equal(words.provider, 'project-database-analysis');
assert.equal(words.answer_format, 'STORED_DATASET_ANALYTICS');
assert.equal(words.analysis?.count, 29);
assert.deepEqual(words.analysis?.per_ayah?.map(x => x.count), [4, 4, 2, 3, 4, 3, 9]);
assert.equal(words.knowledge_gate?.external_fallback, false);
assert.equal(words.self_learning?.evaluation?.passed, true);
assert.ok(Array.isArray(words.self_learning?.generated_questions));
assert.ok(words.self_learning.generated_questions.length > 0);
assert.equal(words.self_learning?.learning_boundary?.includes('raw user question'), true);

const ayahs = await ask('সুরা ফাতেহা কয়টি আয়াত');
assert.equal(ayahs.provider, 'project-database-analysis');
assert.equal(ayahs.answer_format, 'STORED_DATASET_ANALYTICS');
assert.equal(ayahs.analysis?.count, 7);

const letters = await ask('সুরা ফাতেহা আরবি হরফ কয়টি');
assert.equal(letters.provider, 'project-database-analysis');
assert.equal(letters.analysis?.count, 143);
assert.equal(letters.knowledge_gate?.external_fallback, false);

const table = await ask('সুরা ফাতেহার শব্দভিত্তিক টেবিল সাজাও');
assert.equal(table.provider, 'project-ai-research-record');
assert.equal(table.answer_format, 'AI_RESEARCH_PROVISIONAL');
assert.equal(table.analysis?.token_count, 31);
assert.ok(table.answer.includes('আরবি শব্দ'));

const concordance = await ask('সুরা ফাতেহার কোন শব্দের সাথে একই রকম শব্দ আছে');
assert.equal(concordance.answer_format, 'AI_RESEARCH_PROVISIONAL');
assert.equal(concordance.analysis?.repeated_word_types, 5);
assert.equal(concordance.analysis?.repeated_lemma_types, 7);

const sorted = await ask('সুরা ফাতেহা শব্দভিত্তিকভাবে সিরিয়ালে সাজিয়ে দাও');
assert.equal(sorted.answer_format, 'AI_RESEARCH_PROVISIONAL');
assert.equal(sorted.analysis?.token_count, 31);

// A bare Surah name is an overview/reading request, never an implicit grammar or root analysis.
for (const question of ['সুরা ফাতেহা', 'সূরা আল-ফাতিহা', 'সুরা ফাতেহা দেখাও']) {
  const bare = await ask(question);
  assert.equal(bare.answer_format, 'VERIFIED_STORED_TEXT', question + ' | live response: ' + JSON.stringify(bare));
  assert.equal(bare.knowledge_gate?.external_fallback, false, question);
  for (const unwanted of ['ব্যাকরণ', 'ধাতু', 'Root', 'শব্দরূপ', 'রূপতত্ত্ব', 'শব্দ ও অর্থের তালিকা', 'বাংলা উচ্চারণ:', 'বাংলা অনুবাদ:']) {
    assert.equal(String(bare.answer || '').includes(unwanted), false,
      'Bare Surah request must not include detailed research field "' + unwanted + '": ' + question);
  }
}

// Short natural wording "সূরা ফাতেহার বাংলা" selects the complete stored Bengali translation.
for (const question of ['সুরা ফাতেহার বাংলা', 'সূরা ফাতেহার বাংলা', 'ফাতেহার বাংলা', 'সূরা ফাতিহা বাংলায়']) {
  const shortTranslation = await ask(question);
  assert.equal(shortTranslation.answer_format, 'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY', question);
  assert.equal(shortTranslation.knowledge_gate?.external_fallback, false, question);
  assert.ok(shortTranslation.answer.includes('বাংলা অনুবাদ:'), question);
  assert.ok(shortTranslation.answer.includes('আয়াত 7'), question);
  assert.ok(!shortTranslation.answer.includes('ব্যাকরণ'), question);
}
const bengaliPronunciation = await ask('সুরা ফাতেহার বাংলা উচ্চারণ');
assert.equal(bengaliPronunciation.answer_format, 'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY');
const bengaliResearch = await ask('সুরা ফাতেহার বাংলা গবেষণা');
assert.equal(bengaliResearch.answer_format, 'AI_RESEARCH_PROVISIONAL');

const translation = await ask('সুরা ফাতেহার বাংলা অনুবাদ');
assert.equal(translation.answer_format, 'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY');
assert.ok(translation.answer.includes('বাংলা অনুবাদ:'));
assert.ok(!translation.answer.includes('বাংলা উচ্চারণ:'));

// Natural Bengali wording "বাংলা আয়াত" means the stored Bengali translation,
// not a Surah named "Fatehar Bangla" and not a missing-record refusal.
const bengaliAyahs = await ask('সুরা ফাতেহার বাংলা আয়াত');
assert.equal(bengaliAyahs.answer_format, 'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY');
assert.equal(bengaliAyahs.knowledge_gate?.external_fallback, false);
assert.ok(bengaliAyahs.answer.includes('বাংলা অনুবাদ:'));
assert.ok(bengaliAyahs.answer.includes('আয়াত 7'));
assert.ok(!bengaliAyahs.answer.includes('ব্যাকরণ'));
assert.ok(!bengaliAyahs.answer.includes('ধাতু'));
assert.ok(!bengaliAyahs.answer.includes('প্রয়োজনীয় রেকর্ড প্রকল্পের ডেটাবেজে পাওয়া যায়নি'));

const research = await ask('সুরা ফাতেহার বিশ্লেষণ');
assert.equal(research.answer_format, 'AI_RESEARCH_PROVISIONAL');
assert.ok(research.answer.includes('শব্দ ও অর্থের তালিকা'));

const ordinalAyah = await ask('সুরা ফাতেহার ষষ্ঠ আয়াতের বাংলা উচ্চারণ');
assert.equal(ordinalAyah.answer_format, 'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY');
assert.ok(ordinalAyah.answer.includes('বাংলা উচ্চারণ:'));
assert.ok(!ordinalAyah.answer.includes('আয়াত 1'), 'ordinal ayah request must not return the whole Surah');

const numberWordAyah = await ask('সুরা ফাতেহার ছয় নম্বর আয়াতের বাংলা উচ্চারণ');
assert.equal(numberWordAyah.answer_format, 'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY');
assert.ok(!numberWordAyah.answer.includes('আয়াত 1'), 'Bengali number-word ayah request must not return the whole Surah');

const invalidAyah = await ask('সুরা ফাতেহা 10 নম্বর আয়াত');
assert.equal(invalidAyah.model_answer_blocked, true);
assert.equal(invalidAyah.knowledge_gate?.external_fallback, false);

const missingSurah = await ask('সুরা নাস');
assert.equal(missingSurah.model_answer_blocked, true);
assert.equal(missingSurah.knowledge_gate?.external_fallback, false);

console.log('PASS: live Bengali Surah intent routing, database analytics, word tables, concordance, ordinal ayahs, and fail-closed missing records.');
