import { handleResearchApi } from './research-api.js';

function isValidAyahReference(ref) {
  if (!Array.isArray(ref) || ref.length !== 2) return false;
  const [surah, ayah] = ref;
  return Number.isInteger(surah) && Number.isInteger(ayah) &&
    surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= 286;
}

export function parseAyahReference(message) {
  const raw = String(message || '').trim();
  const text = raw
    .toLocaleLowerCase()
    .replace(/[০-৯]/g, ch => String('০১২৩৪৫৬৭৮৯'.indexOf(ch)))
    .replace(/[–—]/g, '-')
    .replace(/[ًٌٍَُِّْٰٱ]/g, '')
    .replace(/[.,!?;:()[\]{}"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const surahPatterns = [
    [/(?:সূরা|সুরা)\s*(?:আল[-\s]?)?বাকারা(?:র|কে|তে)?|(?:^|\s)(?:আল[-\s]?)?বাকারা(?:র|কে|তে)?|(?:^|\s)(?:surah\s+)?al[-\s]?baqarah(?:'s)?|(?:^|\s)baqarah(?:'s)?/i, 2],
    [/(?:সূরা|সুরা)\s*(?:আল[-\s]?)?ফাত(?:ি|ে)হা(?:র|কে|তে)?|(?:^|\s)(?:আল[-\s]?)?ফাত(?:ি|ে)হা(?:র|কে|তে)?|(?:^|\s)(?:surah\s+)?al[-\s]?(?:fatiha|fatihah|fateha)(?:'s)?|(?:^|\s)(?:fatiha|fatihah|fateha)(?:'s)?/i, 1]
  ];
  let surahNumber = null;
  let surahFound = false;
  for (const [pattern, number] of surahPatterns) {
    if (pattern.test(text)) { surahNumber = number; surahFound = true; break; }
  }

  const numericPair = text.match(/(?:সূরা|সুরা|surah)\s*(\d{1,3})\s*(?:[:/.-]\s*|(?:এর\s*)?(?:আয়াত|আয়াত|ayat|verse)\s*(?:নম্বর|নং|নাম্বার|number|no\.?)?\s*)(\d{1,3})/i);
  if (numericPair) {
    const ref = [Number(numericPair[1]), Number(numericPair[2])];
    return { ref: isValidAyahReference(ref) ? ref : null, detected: true };
  }

  const ordinalMap = {
    'প্রথম': 1, '১ম': 1, 'first': 1,
    'দ্বিতীয়': 2, 'দ্বিতীয়': 2, '২য়': 2, '২য়': 2, 'second': 2,
    'তৃতীয়': 3, 'তৃতীয়': 3, '৩য়': 3, '৩য়': 3, 'third': 3,
    'চতুর্থ': 4, '৪র্থ': 4, 'fourth': 4,
    'পঞ্চম': 5, '৫ম': 5, 'fifth': 5,
    'ষষ্ঠ': 6, '৬ষ্ঠ': 6, 'sixth': 6,
    'সপ্তম': 7, '৭ম': 7, 'seventh': 7,
    'এক': 1, 'একটি': 1, 'দুই': 2, 'দুইই': 2, 'তিন': 3, 'চার': 4,
    'পাঁচ': 5, 'ছয়': 6, 'ছয়': 6, 'সাত': 7
  };
  const ordinalWords = Object.keys(ordinalMap).sort((a,b)=>b.length-a.length).join('|');
  const ordinalPattern = new RegExp('(?:^|\\\\s)(' + ordinalWords + ')\\\\s*(?:(?:নম্বর|নং|নাম্বার|number|no\\\\.?)\\\\s*)?(?:নম্বর\\\\s*)?(?:আয়াত|আয়াত|আয়াতের|আয়াতের|ayat|verse)\\\\b?', 'i');
  const ordinal = ordinalPattern.exec(text);
  const numericAyah =
    text.match(/(?:আয়াত|আয়াত|আয়াতের|আয়াতের|verse|ayat)\\s*(?:(?:নম্বর|নং|নাম্বার|number|no\\.?)\\s*)?(\\d{1,3})/i) ||
    text.match(/(\\d{1,3})\\s*(?:নম্বর|নং|নাম্বার|number|no\\.?)?\\s*(?:আয়াত|আয়াত|verse|ayat)/i) ||
    text.match(/(?:^|\\s)(?:নম্বর|নং|নাম্বার|number|no\\.?)\\s*(\\d{1,3})(?:\\s|$)/i);
  let ayahNumber = numericAyah ? Number(numericAyah[1]) : ordinal ? ordinalMap[ordinal[1]] : null;

  // Accept natural word order: "sixth ayah ... of Surah Fatiha" as well as
  // "Surah Fatiha's sixth ayah". Never guess a surah when it is omitted.
  if (surahFound && Number.isInteger(ayahNumber)) {
    const ref = [surahNumber, ayahNumber];
    return { ref: isValidAyahReference(ref) ? ref : null, detected: true };
  }

  const explicitAyah = /(?:আয়াত|আয়াত|আয়াতের|আয়াতের|verse|ayat)/i.test(text);
  const explicitSurah = /(?:সূরা|সুরা|surah)/i.test(text);
  const explicitNumericPair = /(?:সূরা|সুরা|surah)\\s*\\d{1,3}\\s*[:/.-]\\s*\\d{1,3}/i.test(text);
  return { ref: null, detected: explicitNumericPair || (explicitSurah && explicitAyah) || (surahFound && explicitAyah) };
}

export function formatResearchContextReference(ref) {
  if (!isValidAyahReference(ref)) return null;
  const [surah, ayah] = ref;
  return `${surah}:${ayah}`;
}

function buildResearchProvenance(data, surah, ayah, aiResearch=null) {
  const datasetVersion = data?.dataset_version || 'unknown';
  const ayahId = data?.ayah_id || 'S' + String(surah).padStart(3, '0') + '-A' + String(ayah).padStart(3, '0');
  const tokenIds = Array.isArray(data?.tokens) ? data.tokens.map(t => t?.token_id).filter(Boolean) : [];
  return {
    source_type: 'PROJECT_MASTER_DATASET',
    source_file: data?.source_file || data?.source?.file || data?.record_source_file || aiResearch?.source_file || 'UNKNOWN_PROJECT_SOURCE',
    dataset_version: data?.dataset_version || aiResearch?.dataset_version || datasetVersion,
    dataset_status: data?.dataset_status || 'PILOT',
    ayah_id: ayahId,
    record_scope: 'surah=' + surah + ', ayah=' + ayah,
    token_ids: tokenIds,
    text_status: data?.text_status || null,
    translation_status: data?.translation_status || null,
    analysis_status: data?.analysis_status || null,
    ai_research_status: aiResearch?.status || null,
    ai_research_record_id: aiResearch?.record_id || null,
    ai_research_version: aiResearch?.version || null,
    ai_research_source_file: aiResearch?.source_file || null,
    evidence_records: Array.isArray(data?.evidence)
      ? data.evidence.map(e => ({ evidence_id: e.evidence_id, source_type: e.source_type, name: e.name, scope: e.scope, note_bn: e.note_bn }))
      : [],
    rule: 'এই গবেষণা-রেকর্ডের বাইরে থাকা তথ্যকে প্রকল্পের verified data হিসেবে দাবি করা যাবে না।'
  };
}

export async function getResearchContext(message, env, researchApi = handleResearchApi) {
  const parsed = parseAyahReference(message);
  // Whole-surah requests must load the complete project dataset, not be treated as
  // an unscoped question. The current pilot dataset contains all seven Fatiha ayahs.
  const wholeFatiha = !parsed.detected && /(?:সূরা|সুরা)?\s*(?:আল[-\s]?)?ফাতিহা/i.test(String(message||'')) &&
    /(?:বিশ্লেষণ|গবেষণা|অনুবাদ|অর্থ|ব্যাখ্যা|শব্দ|ধাতু|ব্যাকরণ|research|analysis|translation|grammar|morphology|linguistic)/i.test(String(message||''));
  if (!parsed.detected && !wholeFatiha) return { context: '', ref: null, reference_detected: false, used: false, provenance: null };
  if (wholeFatiha) {
    const ref = [1, 0];
    try {
      const response = await researchApi(new Request('https://research.local/api/v1/surah/1', { method: 'GET' }), env);
      if (!response?.ok) return { context: '', ref, reference_detected: true, used: false, provenance: null };
      const data = await response.json();
      if (!Array.isArray(data?.ayahs) || data.ayahs.length !== 7 || data.ayahs.some(x => x?.text_status !== 'VERIFIED')) {
        return { context: '', ref, reference_detected: true, used: false, provenance: null };
      }
      const aiAyahs = [];
      let arabicGrammarGlossary = null;
      let glossaryVersion = null;
      for (let ayah = 1; ayah <= 7; ayah++) {
        const aiResponse = await researchApi(new Request('https://research.local/api/v1/ai-research/1/' + ayah, { method: 'GET' }), env);
        if (!aiResponse?.ok) return { context: '', ref, reference_detected: true, used: false, provenance: null };
        const item = await aiResponse.json();
        if (item?.status !== 'AI_RESEARCH_PROVISIONAL' || item?.ayah_id !== data.ayahs[ayah - 1]?.ayah_id) {
          return { context: '', ref, reference_detected: true, used: false, provenance: null };
        }
        if (!arabicGrammarGlossary && Array.isArray(item.arabic_grammar_glossary_bn)) {
          arabicGrammarGlossary = item.arabic_grammar_glossary_bn;
          glossaryVersion = item.glossary_version || null;
        }
        // Each per-ayah API response repeats the entire 71-entry glossary and
        // dataset metadata. Keep the glossary once at the envelope level so the
        // complete seven-ayah context remains valid JSON within the context limit.
        const { arabic_grammar_glossary_bn: _repeatedGlossary, record_id: _recordId,
          source_file: _sourceFile, dataset_version: _datasetVersion,
          glossary_version: _glossaryVersion, ...compactAyah } = item;
        aiAyahs.push(compactAyah);
      }
      const aiResearchVersion = Number(aiAyahs[0]?.version);
      if (!Number.isInteger(aiResearchVersion) || aiResearchVersion < 1 ||
          aiAyahs.some(item => Number(item.version) !== aiResearchVersion)) {
        return { context: '', ref, reference_detected: true, used: false, provenance: null };
      }
      const provenance = {
        source_type: 'PROJECT_MASTER_DATASET',
        source_file: 'data/fatiha-master-v1.json',
        dataset_version: data.dataset_version || 'unknown',
        dataset_status: data.status || 'PILOT',
        ayah_id: 'S001',
        record_scope: 'surah=1, ayahs=1-7',
        text_status: 'VERIFIED',
        translation_status: 'AI_RESEARCH_PROVISIONAL',
        analysis_status: 'AI_RESEARCH_PROVISIONAL',
        ai_research_status: 'AI_RESEARCH_PROVISIONAL',
        ai_research_record_id: 'AI-RR-S001-FATIHA-001',
        ai_research_version: aiResearchVersion
      };
      if (!Array.isArray(arabicGrammarGlossary) || !arabicGrammarGlossary.length) return { context: '', ref, reference_detected: true, used: false, provenance: null };
      const context = JSON.stringify({ provenance, record: data, ai_research: { status: 'AI_RESEARCH_PROVISIONAL', record_id: 'AI-RR-S001-FATIHA-001', version: aiResearchVersion, glossary_version: glossaryVersion, arabic_grammar_glossary_bn: arabicGrammarGlossary, ayahs: aiAyahs } }, null, 2);
      if (context.length > 80000) return { context: '', ref, reference_detected: true, used: false, provenance: null };
      return { context, ref, reference_detected: true, used: true, provenance };
    } catch {
      return { context: '', ref, reference_detected: true, used: false, provenance: null };
    }
  }
  if (!parsed.ref) return { context: '', ref: null, reference_detected: true, used: false, provenance: null };

  const [surah, ayah] = parsed.ref;
  try {
    const req = new Request('https://research.local/api/v1/ayah/' + surah + '/' + ayah, { method: 'GET' });
    const response = await researchApi(req, env);
    if (!response || !response.ok) return { context: '', ref: parsed.ref, reference_detected: true, used: false, provenance: null };
    const data = await response.json();
    if (!data || data.error) return { context: '', ref: parsed.ref, reference_detected: true, used: false, provenance: null };
    let aiResearch=null;
    try{
      const aiReq=new Request('https://research.local/api/v1/ai-research/'+surah+'/'+ayah,{method:'GET'});
      const aiResponse=await researchApi(aiReq,env);
      if(aiResponse?.ok){
        const candidate=await aiResponse.json();
        if(candidate?.status==='AI_RESEARCH_PROVISIONAL'&&candidate?.ayah_id===data.ayah_id)aiResearch=candidate;
      }
    }catch{}
    const provenance = buildResearchProvenance(data, surah, ayah, aiResearch);
    const context = JSON.stringify({ provenance, record: data, ai_research: aiResearch }, null, 2).slice(0, 30000);
    return { context, ref: parsed.ref, reference_detected: true, used: true, provenance };
  } catch {
    return { context: '', ref: parsed.ref, reference_detected: true, used: false, provenance: null };
  }
}
