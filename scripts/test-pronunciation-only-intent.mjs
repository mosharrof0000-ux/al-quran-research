import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isPronunciationOnlyRequest, buildStoredAiPronunciationAnswer } from '../backend/worker-entry.js';

assert.equal(isPronunciationOnlyRequest('সুরা ফাতেহা চার নাম্বার আয়াতের আরবি উচ্চারণ দিন'), true);
assert.equal(isPronunciationOnlyRequest('সূরা ফাতিহার ৪ নম্বর আয়াতের উচ্চারণ দিন'), true);
assert.equal(isPronunciationOnlyRequest('সূরা ফাতিহার ৪ নম্বর আয়াতের আরবি উচ্চারণ ও বাংলা অনুবাদ দিন'), false);
assert.equal(isPronunciationOnlyRequest('সূরা ফাতিহার ৪ নম্বর আয়াতের উচ্চারণ ও ব্যাকরণ বিশ্লেষণ'), false);
const research={context:JSON.stringify({ai_research:{
 status:'AI_RESEARCH_PROVISIONAL',ayah_id:'S001-A004',ayah_number:4,
 arabic_text:'مَالِكِ يَوْمِ الدِّينِ',
 proposed_pronunciation_bn:'মালিকি ইয়াওমিদ্দীন',
 pronunciation_status:'AI_RESEARCH_PROVISIONAL'
}})};
const answer=buildStoredAiPronunciationAnswer(research);
assert.match(answer,/আরবি আয়াত: مَالِكِ يَوْمِ الدِّينِ/);
assert.match(answer,/বাংলা উচ্চারণ: মালিকি ইয়াওমিদ্দীন/);
assert.match(answer,/AI_RESEARCH_PROVISIONAL/);
assert.doesNotMatch(answer,/ধাতু|ব্যাকরণ|শব্দরূপ|lemma|root/i);
assert.equal(buildStoredAiPronunciationAnswer({context:'{}'}),'', 'missing stored pronunciation must fail closed');

const core=await readFile(new URL('../ui/home-v1/home-v1-core-clarification.js',import.meta.url),'utf8');
assert.match(core,/new AbortController\(\)/);
assert.match(core,/signal:requestController\.signal/);
console.log('PASS: pronunciation-only requests return only stored Arabic text and pronunciation; mixed requests retain full analysis; missing pronunciation fails closed.');
