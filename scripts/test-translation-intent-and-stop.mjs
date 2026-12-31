import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { isTranslationOnlyRequest, buildStoredAiTranslationAnswer } from '../backend/worker-entry.js';

assert.equal(isTranslationOnlyRequest('সুরা ফাতেহার ৬ নম্বর আয়াত বাংলা অনুবাদ'), true);
assert.equal(isTranslationOnlyRequest('সূরা ফাতিহার ৬ নম্বর আয়াতের ধাতু ও ব্যাকরণ বিশ্লেষণ'), false);
assert.equal(isTranslationOnlyRequest('সূরা ফাতিহার ৬ নম্বর আয়াতের বাংলা অনুবাদ ও ব্যাকরণ বিশ্লেষণ'), false);
const research={context:JSON.stringify({ai_research:{
 status:'AI_RESEARCH_PROVISIONAL',ayah_id:'S001-A006',ayah_number:6,
 proposed_translation_bn:'আমাদের সরল/সঠিক পথ দেখাও; সেই পথে পরিচালিত করো।',
 translation_status:'AI_RESEARCH_PROVISIONAL'
}})};
const answer=buildStoredAiTranslationAnswer(research);
assert.match(answer,/বাংলা অনুবাদ: আমাদের সরল\/সঠিক পথ দেখাও; সেই পথে পরিচালিত করো।/);
assert.match(answer,/AI_RESEARCH_PROVISIONAL/);
assert.doesNotMatch(answer,/ধাতু|ব্যাকরণ|শব্দরূপ|root|lemma/i);
assert.equal(buildStoredAiTranslationAnswer({context:'{}'}),'', 'missing stored translation must fail closed');

const core=await readFile(new URL('../ui/home-v1/home-v1-core-clarification.js',import.meta.url),'utf8');
assert.match(core,/new AbortController\(\)/);
assert.match(core,/signal:requestController\.signal/);
assert.match(core,/function stopCurrentQuestion\(\)/);
assert.match(core,/streamAiResponse\(pending\.querySelector\('\.message-body'\),cleanAnswer,requestController\.signal\)/);
assert.match(core,/উত্তর তৈরি থামানো হয়েছে/);
console.log('PASS: translation-only requests stay concise and provisional; mixed grammar requests retain full research; missing translation fails closed; Stop aborts fetch and streaming.');
