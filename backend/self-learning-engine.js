/* Safe self-learning engine.
   Learns only aggregate intent patterns and testable workflow metadata.
   It never stores raw user questions or changes Quran/research records.
*/
export const SELF_LEARNING_ENGINE_VERSION = '1.1.0';

const QUESTION_TEMPLATES = {
  SURAH_OVERVIEW: [
    'এই সূরার প্রতিটি আয়াতে কতটি লিখিত শব্দ আছে?',
    'সংরক্ষিত আরবি পাঠে মোট কতটি অক্ষর আছে?',
    'কোন শব্দগুলো একাধিক আয়াতে পুনরাবৃত্ত হয়েছে?',
    'প্রতিটি আয়াতের পাঠের দৈর্ঘ্য কীভাবে তুলনা করা যায়?',
    'সূরার কোন তথ্যগুলো প্রকল্পের ডেটাবেজে অনুপস্থিত?'
  ],
  AYAH_COUNT: [
    'প্রতিটি আয়াতে শব্দসংখ্যার তালিকা কী?',
    'সংরক্ষিত আরবি পাঠে মোট কতটি অক্ষর আছে?',
    'প্রতিটি আয়াতের শব্দসংখ্যা যোগ করলে মোট কত হয়?',
    'আয়াতগুলোর দৈর্ঘ্যের পার্থক্য কত?',
    'আয়াত গণনার জন্য কোন ধারাবাহিক রেকর্ড ব্যবহার হয়েছে?'
  ],
  WORD_COUNT: [
    'প্রতি আয়াতে শব্দসংখ্যার তালিকা কী?',
    'লিখিত শব্দ-একক ও ভাষাগত টোকেনের সংখ্যার পার্থক্য কী?',
    'শব্দগুলো কোন কোন আয়াতে পুনরাবৃত্ত হয়েছে?',
    'শব্দ গণনায় বিরামচিহ্ন ও সংযুক্ত অব্যয় কীভাবে বিবেচিত হয়েছে?',
    'কোন আয়াতে সবচেয়ে বেশি এবং সবচেয়ে কম লিখিত শব্দ আছে?'
  ],
  ARABIC_LETTER_COUNT: [
    'প্রতি আয়াতে আরবি অক্ষরের সংখ্যা কত?',
    'শব্দভিত্তিক টেবিলে প্রতিটি শব্দের অবস্থান কী?',
    'অক্ষর গণনায় হরকত ও তাশকিল কীভাবে বিবেচিত হয়েছে?',
    'প্রতিটি আয়াতের অক্ষরসংখ্যার পার্থক্য কত?',
    'গণনার নিয়ম ও ডেটাসেট সংস্করণ কীভাবে পুনরায় যাচাই করা যায়?'
  ],
  WORD_TABLE: [
    'কোন লিখিত শব্দ একাধিকবার এসেছে?',
    'একই lemma-তে চিহ্নিত ভিন্ন শব্দরূপগুলো কী?',
    'কোন শব্দের ধাতু বা ব্যাকরণগত ভূমিকা অনিশ্চিত?',
    'কোন শব্দের বাংলা অর্থের রেকর্ড অনুপস্থিত?',
    'প্রতিটি শব্দের অবস্থান ও উৎস-রেকর্ড কী?'
  ],
  WORD_CONCORDANCE: [
    'একই lemma-তে থাকা শব্দরূপগুলোর তালিকা কী?',
    'কোন আয়াতে একই লিখিত শব্দ পুনরাবৃত্ত হয়েছে?',
    'পুনরাবৃত্ত শব্দের অবস্থানগুলো কী?',
    'একই lemma-র শব্দরূপে কী কী রূপতাত্ত্বিক পার্থক্য আছে?',
    'মিল নির্ধারণে লিখিত রূপ নাকি lemma ব্যবহার হয়েছে?'
  ],
  SORTED_WORDS: [
    'শব্দগুলো ধাতু অনুযায়ী সাজালে কেমন হয়?',
    'একই lemma-র শব্দরূপগুলো একত্র করলে কী পাওয়া যায়?',
    'শব্দগুলো আয়াত ও অবস্থান অনুযায়ী সাজালে কী ক্রম হয়?',
    'বর্ণানুক্রমিক তালিকায় কোন শব্দ আগে ও পরে আসে?',
    'যেসব শব্দের ধাতু অনির্ধারিত সেগুলো কীভাবে আলাদা দেখানো যায়?'
  ],
  FULL_RESEARCH: [
    'কোন শব্দগুলোর ধাতু অনিশ্চিত বা বিকল্পযুক্ত?',
    'কোন শব্দের ব্যাকরণগত ভূমিকার ব্যাখ্যায় অনিশ্চয়তা আছে?',
    'প্রতিটি সিদ্ধান্তের পক্ষে কোন সংরক্ষিত রেকর্ড আছে?',
    'কোন ভাষাগত দাবির জন্য আরও প্রমাণ প্রয়োজন?',
    'বিকল্প বিশ্লেষণগুলোর মধ্যে কোন পার্থক্যগুলো নথিভুক্ত আছে?'
  ],
  TRANSLATION: [
    'অনুবাদে কোন শব্দের একাধিক সংরক্ষিত অর্থ-সম্ভাবনা আছে?',
    'কোন অনুবাদ-প্রস্তাবের ভাষাগত ভিত্তি স্পষ্টভাবে নথিভুক্ত?',
    'কোন শব্দের অনুবাদে অনিশ্চয়তা বা বিকল্প অর্থ আছে?',
    'অনুবাদে আরবি বাক্যগঠনের কোন বৈশিষ্ট্য প্রতিফলিত হয়েছে?',
    'কোন অনুবাদ-তথ্য AI_RESEARCH_PROVISIONAL হিসেবে চিহ্নিত?'
  ],
  PRONUNCIATION: [
    'কোন শব্দের উচ্চারণ-রেকর্ড অনুপস্থিত বা অসম্পূর্ণ?',
    'কোন শব্দে দীর্ঘ স্বরধ্বনি বা দ্বিত্বধ্বনির চিহ্ন আছে?',
    'বাংলা উচ্চারণ কোন আরবি শব্দ-এককের সঙ্গে মেলে?',
    'উচ্চারণের কোন অংশে বিকল্প পাঠ বা অনিশ্চয়তা নথিভুক্ত?',
    'উচ্চারণ-রেকর্ডের উৎস ও সংস্করণ কী?'
  ]
};

export const SELF_QUESTION_TEMPLATE_COUNT =
  Object.values(QUESTION_TEMPLATES).reduce((total, templates) => total + templates.length, 0);

export function generateSelfQuestions({ intent, surahName = 'এই সূরা', scope = 'SURAH', limit = 5 } = {}) {
  const templates = QUESTION_TEMPLATES[intent] || [];
  const requestedLimit = Number(limit);
  const maxQuestions = Number.isFinite(requestedLimit)
    ? Math.max(0, Math.min(5, Math.floor(requestedLimit)))
    : 5;
  return templates.slice(0, maxQuestions)
    .map(question => question.replaceAll('এই সূরা', surahName))
    .map(question => scope === 'AYAH' ? question.replaceAll('এই সূরা', 'এই আয়াত') : question);
}

export function evaluateStoredResearchOutcome({
  answer, answerFormat, provider, knowledgeGate, researchContextUsed,
  recordStatus, sourceFile, datasetVersion, modelAnswerBlocked
} = {}) {
  const checks = [
    { id: 'ANSWER_PRESENT', ok: typeof answer === 'string' && answer.trim().length > 0 },
    { id: 'PROJECT_CONTEXT_USED', ok: researchContextUsed === true },
    { id: 'EXTERNAL_FALLBACK_DISABLED', ok: knowledgeGate?.external_fallback === false },
    { id: 'PROJECT_MODEL_BLOCKED', ok: knowledgeGate?.allowed === true && provider !== 'gemini' && modelAnswerBlocked === true },
    { id: 'SOURCE_PROVENANCE_PRESENT', ok: typeof sourceFile === 'string' && sourceFile.length > 0 && typeof datasetVersion === 'string' && datasetVersion.length > 0 },
    { id: 'RESEARCH_STATUS_VALID', ok: ['VERIFIED_STORED_TEXT', 'STORED_DATASET_ANALYTICS', 'AI_RESEARCH_PROVISIONAL'].includes(recordStatus) }
  ];
  const failed = checks.filter(check => !check.ok).map(check => check.id);
  return {
    engine_version: SELF_LEARNING_ENGINE_VERSION,
    status: failed.length ? 'FAILED' : 'PASSED',
    passed: failed.length === 0,
    checks,
    failed_checks: failed,
    limitation: 'এই পরীক্ষা provenance ও policy compliance যাচাই করে; ভাষাগত সিদ্ধান্তের সত্যতা প্রমাণ করে না।'
  };
}

export async function recordLearningObservation(env, {
  intent, scope = 'SURAH', datasetVersion = null, questions = [], evaluation
} = {}) {
  if (!env?.DB || !evaluation || !/^[A-Z_]{2,40}$/.test(String(intent || ''))) {
    return { persisted: false, reason: 'D1_OR_VALIDATED_OBSERVATION_UNAVAILABLE' };
  }
  const now = new Date().toISOString();
  const patternKey = String(intent) + ':' + String(scope);
  try {
    await env.DB.prepare(`INSERT INTO ai_learning_pattern
      (pattern_key,intent,scope,success_count,failure_count,suggested_questions_json,
       source_dataset_version,engine_version,first_seen_at,last_seen_at,status)
      VALUES(?,?,?,?,?,?,?,?,?,?,'OBSERVED')
      ON CONFLICT(pattern_key) DO UPDATE SET
        success_count=ai_learning_pattern.success_count+excluded.success_count,
        failure_count=ai_learning_pattern.failure_count+excluded.failure_count,
        suggested_questions_json=excluded.suggested_questions_json,
        source_dataset_version=excluded.source_dataset_version,
        engine_version=excluded.engine_version,last_seen_at=excluded.last_seen_at`)
      .bind(patternKey, String(intent), String(scope), evaluation.passed ? 1 : 0, evaluation.passed ? 0 : 1,
        JSON.stringify(questions.slice(0, 5)), datasetVersion, SELF_LEARNING_ENGINE_VERSION, now, now).run();
    return { persisted: true, pattern_key: patternKey, stored_raw_question: false };
  } catch {
    // Learning telemetry is best-effort and must never change the answer path.
    return { persisted: false, reason: 'LEARNING_REGISTRY_UNAVAILABLE' };
  }
}
