import assert from 'node:assert/strict';
import {
  SELF_LEARNING_ENGINE_VERSION, generateSelfQuestions,
  evaluateStoredResearchOutcome, recordLearningObservation
} from '../backend/self-learning-engine.js';

const questions = generateSelfQuestions({intent:'WORD_COUNT',surahName:'সূরা আল-ফাতিহা'});
assert.equal(questions.length, 3);
assert.ok(questions.every(q => q.includes('শব্দ')));
assert.equal(generateSelfQuestions({intent:'UNSUPPORTED'}).length, 0);

const valid = evaluateStoredResearchOutcome({
  answer:'মোট শব্দ: 29টি', answerFormat:'STORED_DATASET_ANALYTICS',
  provider:'project-database-analysis',
  knowledgeGate:{allowed:true,external_fallback:false},
  researchContextUsed:true, recordStatus:'STORED_DATASET_ANALYTICS', modelAnswerBlocked:true,
  sourceFile:'data/fatiha-master-v1.json', datasetVersion:'fatiha-master-v1'
});
assert.equal(valid.passed, true);
assert.equal(valid.engine_version, SELF_LEARNING_ENGINE_VERSION);

const unsafe = evaluateStoredResearchOutcome({
  answer:'অনুমানভিত্তিক উত্তর', provider:'gemini',
  knowledgeGate:{allowed:true,external_fallback:true},
  researchContextUsed:false, recordStatus:'AI_RESEARCH_PROVISIONAL', modelAnswerBlocked:false
});
assert.equal(unsafe.passed, false);
assert.ok(unsafe.failed_checks.includes('EXTERNAL_FALLBACK_DISABLED'));
assert.ok(unsafe.failed_checks.includes('PROJECT_CONTEXT_USED'));

let sql = '';
let values = [];
const mockEnv = {DB:{prepare(statement){sql=statement;return {bind(...args){values=args;return {async run(){return {success:true}}}}}}}};
const saved = await recordLearningObservation(mockEnv, {
  intent:'WORD_COUNT', scope:'SURAH', datasetVersion:'fatiha-master-v1',
  questions, evaluation:valid
});
assert.equal(saved.persisted, true);
assert.equal(saved.stored_raw_question, false);
assert.match(sql, /ON CONFLICT/);
assert.ok(!sql.includes('\\\\n'), 'SQL must contain a real line break, not a literal \\n escape');
assert.match(sql, /failure_count=ai_learning_pattern\\.failure_count\\+excluded\\.failure_count/);
assert.equal(values[0], 'WORD_COUNT:SURAH');
const failedSaved = await recordLearningObservation(mockEnv, {intent:'WORD_COUNT',evaluation:unsafe});
assert.equal(failedSaved.persisted, true);
assert.equal(values[3], 0, 'failed evaluations must not increase success_count');
assert.equal(values[4], 1, 'failed evaluations must increase only aggregate failure_count');
assert.equal(await recordLearningObservation({}, {intent:'WORD_COUNT',evaluation:valid}).then(x=>x.persisted), false);
console.log('PASS: self-question generation, policy self-evaluation, and privacy-preserving aggregate learning registry.');
