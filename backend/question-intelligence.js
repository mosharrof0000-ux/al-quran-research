/* Natural-language question intent and deterministic analytics.
   This module interprets the requested operation only. All answer facts must
   come from the matching stored project dataset; this code never supplies Quran content.
*/
export const QUESTION_INTELLIGENCE_VERSION = '1.0';

const BENGALI_DIGITS = '০১২৩৪৫৬৭৮৯';
export function normalizeQuestionText(value) {
  return String(value || '').normalize('NFKC').toLowerCase()
    .replace(/[০-৯]/g, ch => String(BENGALI_DIGITS.indexOf(ch)))
    .replace(/[ًٌٍَُِّْٰٱ]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ').trim();
}

export function extractRequestedSurahName(message) {
  const q = normalizeQuestionText(message);
  const match = q.match(/(?:সূরা|সুরা|surah)\s+(.+?)(?=\s*(?:এর|র)(?:\s|$)|\s+(?:বাংলা|কয়টি|কয়টি|কত|মোট|কোন|কোনো|কোনটি|কোন্|প্রথম|দ্বিতীয়|দ্বিতীয়|তৃতীয়|তৃতীয়|চতুর্থ|পঞ্চম|ষষ্ঠ|সপ্তম|একটি|এক|দুই|তিন|চার|পাঁচ|ছয়|ছয়|সাত|১ম|২য়|২য়|৩য়|৩য়|৪র্থ|৫ম|৬ষ্ঠ|৭ম|বিশ্লেষণ|অনুবাদ|অর্থ|উচ্চারণ|শব্দ|আয়াত|আয়াত|আরবি|টেবিল|সাজাও|দেখাও|দেখান|দিন|দাও|করুন|করো|করে|হলো|আছে|হয়|হয়|সম্পর্কে|বিষয়ে|বিষয়ে|তথ্য|$)|[।?!,]|$)/u);
  const known = q.match(/(?:^|\s)(ফাত(?:ি|ে)হা|নাস|আন[- ]নাস|বাকারা|বাকারাহ|fatiha|fatihah|fateha|nas|annas|an-nas|baqarah|al-baqarah|الفاتحة|الناس|البقرة)(?=(?:এর|র|কে|তে|য়|য়)?(?:\s|$|[।?!,]))/iu);
  const value = match?.[1] || known?.[1];
  if (!value) return null;
  return value.replace(/(?:এর|র|কে|তে)$/u, '').trim() || null;
}

export function classifyStoredQuestion(message) {
  const q = normalizeQuestionText(message);
  const surahName = extractRequestedSurahName(q);
  const ayahMatch =
    q.match(/(?:আয়াত|আয়াত|ayat|verse)\s*(?:নম্বর|নং|নাম্বার|number|no\.?)?\s*(\d{1,3})/u) ||
    q.match(/(\d{1,3})\s*(?:নম্বর|নং|নাম্বার|number|no\.?)?\s*(?:আয়াত|আয়াত|ayat|verse)/u) ||
    q.match(/(\d{1,3})\s*[:/]\s*(\d{1,3})/u);
  const ordinalMap = {প্রথম:1,একটি:1,এক:1,দ্বিতীয়:2,দ্বিতীয়:2,দুই:2,তৃতীয়:3,তৃতীয়:3,তিন:3,চতুর্থ:4,চার:4,পঞ্চম:5,পাঁচ:5,ষষ্ঠ:6,ছয়:6,ছয়:6,সপ্তম:7,সাত:7,'১ম':1,'২য়':2,'২য়':2,'৩য়':3,'৩য়':3,'৪র্থ':4,'৫ম':5,'৬ষ্ঠ':6,'৭ম':7};
  const ordinalMatch=q.match(/(?:^|\s)(প্রথম|একটি|এক|দ্বিতীয়|দ্বিতীয়|দুই|তৃতীয়|তৃতীয়|তিন|চতুর্থ|চার|পঞ্চম|পাঁচ|ষষ্ঠ|ছয়|ছয়|সপ্তম|সাত|১ম|২য়|২য়|৩য়|৩য়|৪র্থ|৫ম|৬ষ্ঠ|৭ম)\s*(?:(?:নম্বর|নং|নাম্বার)\s*)?(?:আয়াত|আয়াত|ayat|verse)/u);
  const ayahNumber = ayahMatch
    ? (ayahMatch[2] && /[:/]/.test(ayahMatch[0]) ? Number(ayahMatch[2]) : Number(ayahMatch[1]))
    : ordinalMatch ? ordinalMap[ordinalMatch[1]] : null;
  let intent = 'SURAH_OVERVIEW';
  if (ayahNumber !== null) intent = 'AYAH_LOOKUP';
  else if (/(কয়টি|কয়টি|কতটি|কত)\s*(?:টি\s*)?(?:আয়াত|আয়াত)|(?:আয়াত|আয়াত)\s*(?:সংখ্যা|কয়টি|কয়টি)|how many verses|verse count/u.test(q)) intent = 'AYAH_COUNT';
  else if (/(?:কয়টি|কয়টি|কত|মোট|সংখ্যা|গণনা|count|how many)\s*(?:টি\s*)?(?:আরবি\s*)?শব্দ|(?:শব্দ)\s*(?:কয়টি|কয়টি|সংখ্যা|গণনা|count)|word count/u.test(q)) intent = 'WORD_COUNT';
  else if (/(?:আরবি\s*)?(?:হরফ|বর্ণ|অক্ষর)\s*(?:কয়টি|কয়টি|কত|সংখ্যা|গণনা)|(?:কয়টি|কয়টি|কত)\s*(?:আরবি\s*)?(?:হরফ|বর্ণ|অক্ষর)|letter count/u.test(q)) intent = 'ARABIC_LETTER_COUNT';
  else if (/(?:সিরিয়াল|সিরিয়াল|ক্রম|সাজিয়ে|সাজিয়ে|বর্ণানুক্রম|alphabetical|sort)/u.test(q) && /শব্দ|শক্ত\s*ভিত্তিক/u.test(q) && !/(?:টেবিল|সারণি|table)/u.test(q)) intent = 'SORTED_WORDS';
  else if (/(?:একই|একইরকম|একই রকম|পুনরাবৃত্ত|বারবার|কোন শব্দ.*(?:মিলে|একই)|concordance|repeated|frequency)/u.test(q)) intent = 'WORD_CONCORDANCE';
  else if (/(?:শব্দভিত্তিক|শব্দ\s*ভিত্তিক|টেবিল|সারণি|table)/u.test(q)) intent = 'WORD_TABLE';
  else if (/(?:বিশ্লেষণ|গবেষণা|ব্যাকরণ|ধাতু|শব্দরূপ|রূপতত্ত্ব|ভাষাগত|ভাষাতাত্ত্বিক|analysis|research|grammar|morphology)/u.test(q)) intent = 'FULL_RESEARCH';
  else if (/(?:বাংলা\s*(?:(?:আয়াত|আয়াত)|অনুবাদ|তরজমা|অর্থ)|বাংলা(?:য়|তে)?(?!\s*(?:উচ্চারণ|পাঠ|গবেষণা|বিশ্লেষণ|ব্যাকরণ|ধাতু|শব্দরূপ))|(?:অনুবাদ|তরজমা)|(?:অর্থ|মানে)(?:\s*(?:দিন|দাও|বলুন))?|translation)/u.test(q)) intent = 'TRANSLATION';
  else if (/(?:উচ্চারণ|পাঠ|pronunciation|transliteration)/u.test(q)) intent = 'PRONUNCIATION';
  return {
    version: QUESTION_INTELLIGENCE_VERSION,
    intent,
    surah_name_query: surahName,
    ayah_number: ayahNumber,
    scope: ayahNumber === null ? 'SURAH' : 'AYAH',
    external_knowledge_allowed: false
  };
}

function verifiedOrderedAyahs(surah) {
  const ayahs = Array.isArray(surah?.ayahs) ? [...surah.ayahs] : [];
  const expected = Number(surah?.ayah_count || ayahs.length);
  if (!Number.isInteger(expected) || expected < 1 || ayahs.length !== expected) return null;
  ayahs.sort((a, b) => Number(a.ayah_number) - Number(b.ayah_number));
  if (ayahs.some((a, i) => Number(a.ayah_number) !== i + 1 ||
    a.text_status !== 'VERIFIED' || typeof a.arabic_text !== 'string' || !a.arabic_text.trim())) return null;
  return ayahs;
}

export function analyzeStoredSurahAyahCount(surah) {
  const ayahs = verifiedOrderedAyahs(surah);
  if (!ayahs) return { ok: false, reason: 'INCOMPLETE_OR_UNVERIFIED_SURAH_TEXT' };
  return { ok: true, metric: 'ayah_count', count: ayahs.length,
    surah_number: Number(surah.surah_number), dataset_version: surah.dataset_version || null,
    method: 'সম্পূর্ণ ধারাবাহিক VERIFIED আয়াত-রেকর্ডের সংখ্যা গণনা।' };
}

export function analyzeStoredSurahArabicLetters(surah) {
  const ayahs = verifiedOrderedAyahs(surah);
  if (!ayahs) return { ok: false, reason: 'INCOMPLETE_OR_UNVERIFIED_SURAH_TEXT' };
  const countLetters = text => Array.from(String(text).normalize('NFKC'))
    .filter(ch => /\p{Script=Arabic}/u.test(ch) && /\p{L}/u.test(ch)).length;
  const perAyah = ayahs.map(a => ({ ayah_number: Number(a.ayah_number), count: countLetters(a.arabic_text) }));
  return { ok: true, metric: 'arabic_letter_count',
    count: perAyah.reduce((sum, x) => sum + x.count, 0), per_ayah: perAyah,
    dataset_version: surah.dataset_version || null,
    method: 'সংরক্ষিত আরবি পাঠে Unicode আরবি অক্ষর গণনা; হরকত, তানউইন, মাদ্দ-চিহ্ন ও অন্যান্য চিহ্ন গণনায় ধরা হয়নি।' };
}

export function analyzeStoredSurahWordTokens(aiAyahs) {
  if (!Array.isArray(aiAyahs) || !aiAyahs.length) return { ok: false, reason: 'AI_WORD_RECORDS_MISSING' };
  const tokens = [];
  for (const ayah of aiAyahs) {
    if (ayah?.status && ayah.status !== 'AI_RESEARCH_PROVISIONAL') return { ok: false, reason: 'AI_WORD_RECORD_NOT_PROVISIONAL' };
    if (!Array.isArray(ayah?.tokens) || !ayah.tokens.length || !ayah.arabic_text) return { ok: false, reason: 'AI_WORD_RECORD_INCOMPLETE' };
    const orderedTokens = [...ayah.tokens].sort((a, b) => Number(a?.position) - Number(b?.position));
    const normalizeSurface = value => String(value || '').normalize('NFKC').replace(/[ًٌٍَُِّْٰـ]/g, '').replace(/\s+/gu, '');
    const reconstructed = orderedTokens.map(token => normalizeSurface(token?.arabic)).join('');
    const storedText = normalizeSurface(ayah.arabic_text);
    if (orderedTokens.some((token, index) => Number(token?.position) !== index + 1 || !token?.arabic) ||
        reconstructed !== storedText) {
      return { ok: false, reason: 'AI_WORD_TOKENS_DO_NOT_MATCH_STORED_AYAH_TEXT' };
    }
    for (const token of orderedTokens) {
      if (!token?.arabic || !Number.isInteger(Number(token.position))) return { ok: false, reason: 'AI_WORD_TOKEN_INVALID' };
      tokens.push({ ayah_number: Number(ayah.ayah_number), position: Number(token.position),
        arabic: token.arabic, normalized: String(token.arabic).normalize('NFKC').replace(/[ًٌٍَُِّْٰـ]/g, ''),
        lemma: token.lemma || null, root_candidates: Array.isArray(token.root_candidates) ? token.root_candidates : [],
        pronunciation_bn: token.pronunciation_bn || null, gloss_bn: token.gloss_bn || null,
        morphology_bn: token.morphology_bn || null, syntax_bn: token.syntax_bn || null,
        root_status: token.root_status || null, certainty: token.confidence || null });
    }
  }
  return { ok: true, tokens, count: tokens.length, status: 'AI_RESEARCH_PROVISIONAL' };
}

export function buildStoredWordConcordance(tokenAnalysis) {
  if (!tokenAnalysis?.ok) return tokenAnalysis;
  const groups = new Map();
  for (const token of tokenAnalysis.tokens) {
    const key = token.normalized;
    if (!groups.has(key)) groups.set(key, { word: token.arabic, normalized: key, occurrences: [] });
    groups.get(key).occurrences.push({ ayah_number: token.ayah_number, position: token.position });
  }
  const repeated = [...groups.values()].filter(x => x.occurrences.length > 1)
    .sort((a, b) => b.occurrences.length - a.occurrences.length || a.word.localeCompare(b.word, 'ar'));
  const lemmas = new Map();
  for (const token of tokenAnalysis.tokens) {
    if (!token.lemma) continue;
    const key = String(token.lemma).normalize('NFKC').replace(/[ًٌٍَُِّْٰـ]/g, '');
    if (!lemmas.has(key)) lemmas.set(key, { lemma: token.lemma, forms: new Set(), occurrences: [] });
    const group = lemmas.get(key);
    group.forms.add(token.arabic);
    group.occurrences.push({ ayah_number: token.ayah_number, position: token.position });
  }
  const repeatedLemmas = [...lemmas.values()].filter(x => x.occurrences.length > 1)
    .map(x => ({ lemma: x.lemma, forms: [...x.forms], occurrences: x.occurrences }))
    .sort((a, b) => b.occurrences.length - a.occurrences.length || a.lemma.localeCompare(b.lemma, 'ar'));
  return { ok: true, groups: repeated, lemma_groups: repeatedLemmas, unique_word_count: groups.size,
    repeated_word_types: repeated.length, repeated_lemma_types: repeatedLemmas.length,
    status: 'AI_RESEARCH_PROVISIONAL',
    method: 'সংরক্ষিত AI গবেষণা-রেকর্ডের শব্দ-একক থেকে হরকত বাদ দিয়ে একই লিখিত শব্দ মেলানো হয়েছে; পাশাপাশি একই lemma-তে চিহ্নিত ভিন্ন শব্দরূপ আলাদা গোষ্ঠীতে দেখানো হয়েছে।' };
}

export function renderStoredSurahOverview(surah, ayahs) {
  if (!Array.isArray(ayahs) || !ayahs.length) return '';
  const name = surah.name_bn || surah.name_bengali || surah.name_transliteration || 'সংরক্ষিত সূরা';
  return name + ' — প্রকল্পের সংরক্ষিত আরবি পাঠ\n\n' +
    ayahs.map(a => '**' + a.ayah_number + '.** ' + a.arabic_text).join('\n\n') +
    '\n\nউৎস: প্রকল্পের ডেটাবেজ (' + (surah.dataset_version || 'সংস্করণ উল্লেখ নেই') + ')।';
}
