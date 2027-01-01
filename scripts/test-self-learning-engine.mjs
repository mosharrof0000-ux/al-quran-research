import assert from 'node:assert/strict';
import {
  SELF_LEARNING_ENGINE_VERSION, SELF_QUESTION_TEMPLATE_COUNT, generateSelfQuestions,
  evaluateStoredResearchOutcome, recordLearningObservation
} from '../backend/self-learning-engine.js';

const intents = [
  'SURAH_OVERVIEW', 'AYAH_COUNT', 'WORD_COUNT', 'ARABIC_LETTER_COUNT',
  'WORD_TABLE', 'WORD_CONCORDANCE', 'SORTED_WORDS', 'FULL_RESEARCH',
  'TRANSLATION', 'PRONUNCIATION'
];
assert.equal(SELF_QUESTION_TEMPLATE_COUNT, 50);
for (const intent of intents) {
  const questions = generateSelfQuestions({intent, surahName:'সূরা আল-ফাতিহা'});
  assert.equal(questions.length, 5, intent + ' must provide five self-questions');
  assert.equal(new Set(questions).size, 5, intent + ' questions must be unique');
  assert.ok(questions.every(q => typeof q === 'string' && q.trim()), intent + ' questions must be non-empty');
}
assert.equal(generateSelfQuestions({intent:'WORD_COUNT', limit:3}).length, 3);
assert.equal(generateSelfQuestions({intent:'WORD_COUNT', limit:0}).length, 0);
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
  questions:generateSelfQuestions({intent:'WORD_COUNT'}), evaluation:valid
});
assert.equal(saved.persisted, true);
assert.equal(saved.stored_raw_question, false);
assert.match(sql, /ON CONFLICT/);
assert.ok(!sql.includes('\\n'), 'SQL must contain a real line break, not a literal \\n escape');
assert.match(sql, /failure_count=ai_learning_pattern\.failure_count\+excluded\.failure_count/);
assert.equal(values[0], 'WORD_COUNT:SURAH');
assert.equal(JSON.parse(values[5]).length, 5, 'the registry should retain up to five safe question templates');
const failedSaved = await recordLearningObservation(mockEnv, {intent:'WORD_COUNT',evaluation:unsafe});
assert.equal(failedSaved.persisted, true);
assert.equal(values[3], 0, 'failed evaluations must not increase success_count');
assert.equal(values[4], 1, 'failed evaluations must increase only aggregate failure_count');
assert.equal(await recordLearningObservation({}, {intent:'WORD_COUNT',evaluation:valid}).then(x=>x.persisted), false);
console.log('PASS: 50 self-question templates, policy self-evaluation, and privacy-preserving aggregate learning registry.');
