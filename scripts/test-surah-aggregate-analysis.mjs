import assert from 'node:assert/strict';
import { isSurahAggregateQuestion, analyzeStoredSurahWordCount, renderStoredSurahWordCount } from '../backend/surah-analytics.js';

const base = {
  surah_number: 1, name_bn: 'সূরা আল-ফাতিহা', ayah_count: 7,
  dataset_version: 'test-v1', source_file: 'data/fatiha-master-v1.json',
  ayahs: [
    { ayah_number: 1, text_status: 'VERIFIED', arabic_text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
    { ayah_number: 2, text_status: 'VERIFIED', arabic_text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
    { ayah_number: 3, text_status: 'VERIFIED', arabic_text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
    { ayah_number: 4, text_status: 'VERIFIED', arabic_text: 'مَالِكِ يَوْمِ الدِّينِ' },
    { ayah_number: 5, text_status: 'VERIFIED', arabic_text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
    { ayah_number: 6, text_status: 'VERIFIED', arabic_text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
    { ayah_number: 7, text_status: 'VERIFIED', arabic_text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' }
  ]
};
assert.equal(isSurahAggregateQuestion('সুরা ফাতেহা কয়টি শব্দ'), true);
assert.equal(isSurahAggregateQuestion('সূরা ফাতিহায় মোট কত শব্দ আছে'), true);
assert.equal(isSurahAggregateQuestion('সুরা ফাতেহা চার নাম্বার আয়াতের আরবি উচ্চারণ দিন'), false);
assert.equal(isSurahAggregateQuestion('সূরা ফাতিহা ৪ নম্বর আয়াতের শব্দ বিশ্লেষণ'), false);
const result = analyzeStoredSurahWordCount(base);
assert.equal(result.ok, true);
assert.deepEqual(result.per_ayah.map(x => x.count), [4,4,2,3,4,3,9]);
assert.equal(result.word_count, 29);
assert.match(renderStoredSurahWordCount(result), /মোট শব্দ: 29টি/);
assert.equal(analyzeStoredSurahWordCount({...base, ayahs: base.ayahs.slice(0,6)}).ok, false);
assert.equal(analyzeStoredSurahWordCount({...base, ayahs: base.ayahs.map((a,i)=>i===5?{...a,text_status:'PENDING'}:a)}).ok, false);
console.log('PASS: natural Bengali whole-Surah word-count requests analyze only complete VERIFIED stored ayah text.');
