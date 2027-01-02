import assert from 'node:assert/strict';
import {
  classifyStoredQuestion, extractRequestedSurahName,
  analyzeStoredSurahAyahCount, analyzeStoredSurahArabicLetters,
  analyzeStoredSurahWordTokens, buildStoredWordConcordance
} from '../backend/question-intelligence.js';

const cases = [
  ['সুরা ফাতেহা', 'SURAH_OVERVIEW'],
  ['সূরা নাস', 'SURAH_OVERVIEW'],
  ['সুরা ফাতেহা 7 নম্বর আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহার ষষ্ঠ আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহার ছয় নম্বর আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহা সাত নম্বর আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহার সপ্তম আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহা 10 নম্বর আয়াত', 'AYAH_LOOKUP'],
  ['সুরা ফাতেহার কয়টি শব্দ', 'WORD_COUNT'],
  ['সুরা ফাতেহা আরবি হরফ কয়টি', 'ARABIC_LETTER_COUNT'],
  ['সুরা ফাতেহার বিশ্লেষণ করে দাও', 'FULL_RESEARCH'],
  ['সুরা ফাতেহার শব্দভিত্তিক টেবিল সাজাও', 'WORD_TABLE'],
  ['সুরা ফাতেহার কোন শব্দের সাথে একই রকম শব্দ আছে', 'WORD_CONCORDANCE'],
  ['সুরা ফাতেহা শব্দভিত্তিকভাবে সিরিয়ালে সাজিয়ে দাও', 'SORTED_WORDS'],
  ['সুরা ফাতেহা শক্ত ভিত্তিকভাবে সিরিয়ালে সাজিয়ে দাও', 'SORTED_WORDS'],
  ['সুরা ফাতেহা কয়টি আয়াত', 'AYAH_COUNT'],
  ['সুরা ফাতেহার বাংলা', 'TRANSLATION'],
  ['সূরা ফাতেহার বাংলা', 'TRANSLATION'],
  ['ফাতেহার বাংলা', 'TRANSLATION'],
  ['সূরা ফাতিহা বাংলায়', 'TRANSLATION'],
  ['সুরা ফাতেহার বাংলা উচ্চারণ', 'PRONUNCIATION'],
  ['সুরা ফাতেহার বাংলা গবেষণা', 'FULL_RESEARCH'],
  ['সুরা ফাতেহার বাংলা অনুবাদ', 'TRANSLATION'],
  ['সুরা ফাতেহার বাংলা আয়াত', 'TRANSLATION'],
  ['সুরা ফাতেহার অর্থ', 'TRANSLATION'],
  ['ফাতেহার বাংলা', 'TRANSLATION'],
  ['ফাতিহার বাংলা', 'TRANSLATION'],
  ['ফাতেহার ষষ্ঠ আয়াত', 'AYAH_LOOKUP'],
  ['ফাতেহার ছয় নম্বর আয়াত', 'AYAH_LOOKUP'],
  ['ফাতেহার কয়টি আয়াত', 'AYAH_COUNT'],
  ['ফাতেহার শব্দভিত্তিক টেবিল', 'WORD_TABLE']
];
for (const [question, intent] of cases) {
  assert.equal(classifyStoredQuestion(question).intent, intent, question);
}
assert.equal(extractRequestedSurahName('সুরা ফাতেহার কয়টি শব্দ'), 'ফাতেহা');
assert.equal(extractRequestedSurahName('সুরা ফাতেহার বাংলা আয়াত'), 'ফাতেহা');
assert.equal(extractRequestedSurahName('সুরা ফাতেহার ষষ্ঠ আয়াত'), 'ফাতেহা');
assert.equal(extractRequestedSurahName('সুরা ফাতেহার ছয় নম্বর আয়াত'), 'ফাতেহা');
assert.equal(extractRequestedSurahName('সূরা আল-ফাতিহা সম্পর্কে তথ্য দিন'), 'আল-ফাতিহা');
assert.equal(extractRequestedSurahName('সুরা নাস'), 'নাস');
assert.equal(extractRequestedSurahName('Fatiha'), 'fatiha');
assert.equal(extractRequestedSurahName('ফাতেহার বাংলা'), 'ফাতেহা');
assert.equal(extractRequestedSurahName('ফাতিহার ষষ্ঠ আয়াত'), 'ফাতিহা');
assert.equal(extractRequestedSurahName('ফাতেহার কয়টি আয়াত'), 'ফাতেহা');

const surah = {
  surah_number: 1, ayah_count: 2, dataset_version: 'test-v1',
  ayahs: [
    { ayah_number: 1, text_status: 'VERIFIED', arabic_text: 'بِسْمِ اللَّهِ' },
    { ayah_number: 2, text_status: 'VERIFIED', arabic_text: 'الرَّحْمَٰنِ' }
  ]
};
assert.equal(analyzeStoredSurahAyahCount(surah).count, 2);
const letters = analyzeStoredSurahArabicLetters(surah);
assert.equal(letters.ok, true);
assert.equal(letters.count, 13);
assert.equal(analyzeStoredSurahAyahCount({...surah, ayahs: surah.ayahs.slice(0,1)}).ok, false);

const tokens = analyzeStoredSurahWordTokens([
  { ayah_number: 1, status: 'AI_RESEARCH_PROVISIONAL', arabic_text: 'الرَّحْمَٰنِ الرَّحِيمِ',
    tokens: [{position:1,arabic:'الرَّحْمَٰنِ',lemma:'رَحْمَٰن'},{position:2,arabic:'الرَّحِيمِ',lemma:'رَحِيم'}] },
  { ayah_number: 2, status: 'AI_RESEARCH_PROVISIONAL', arabic_text: 'الرَّحْمَٰنِ',
    tokens: [{position:1,arabic:'الرَّحْمَٰنِ',lemma:'رَحْمَٰن'}] }
]);
assert.equal(tokens.ok, true);
const concordance = buildStoredWordConcordance(tokens);
assert.equal(concordance.groups.length, 1);
assert.equal(concordance.groups[0].occurrences.length, 2);
assert.equal(concordance.lemma_groups.length, 1);
const splitClitic = analyzeStoredSurahWordTokens([
  {ayah_number:1,status:'AI_RESEARCH_PROVISIONAL',arabic_text:'وَإِيَّاكَ',
   tokens:[{position:1,arabic:'وَ'},{position:2,arabic:'إِيَّاكَ'}]}
]);
assert.equal(splitClitic.ok, true, 'linguistic tokenization may split attached conjunctions while reconstructing the exact stored ayah text');
console.log('PASS: Bengali question intents and database-only ayah/letter/token analytics.');
