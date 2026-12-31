// Deterministic, database-only aggregate analysis for complete stored Surah records.
const FATIHA_NAME = /(?:সূরা|সুরা)\\s*(?:আল[-\\s]?)?ফাত(?:ি|ে)হা(?:র|য়|তে)?/i;
const WORD_COUNT_QUESTION = /(?:কয়টি|কয়টি|কত|সংখ্যা|মোট|গণনা|count|how\\s+many|number\\s+of)/i.test ? null : null;

export function isSurahAggregateQuestion(message) {
  const q = String(message || '').normalize('NFKC').toLowerCase();
  const namesSurah = FATIHA_NAME.test(q);
  const asksAggregate = /(?:কয়টি|কয়টি|কত|সংখ্যা|মোট|গণনা|count|how\\s+many|number\\s+of)/i.test(q);
  const asksWords = /(?:শব্দ|word|words|token)/i.test(q);
  const namesSingleAyah = /(?:আয়াত|আয়াত|verse|ayat)\\s*[০-৯0-9]|[০-৯0-9]+\\s*(?:নম্বর|নং|নাম্বার)?\\s*(?:আয়াত|আয়াত|verse|ayat)/i.test(q);
  return namesSurah && asksAggregate && asksWords && !namesSingleAyah;
}

export function analyzeStoredSurahWordCount(surah) {
  const ayahs = Array.isArray(surah?.ayahs) ? surah.ayahs : [];
  const expected = Number(surah?.ayah_count || ayahs.length);
  if (!Number.isInteger(expected) || expected < 1 || ayahs.length !== expected) {
    return { ok: false, reason: 'INCOMPLETE_SURAH_RECORD' };
  }
  const ordered = [...ayahs].sort((a, b) => Number(a.ayah_number) - Number(b.ayah_number));
  if (ordered.some((ayah, index) => Number(ayah.ayah_number) !== index + 1 ||
      ayah.text_status !== 'VERIFIED' || typeof ayah.arabic_text !== 'string' || !ayah.arabic_text.trim())) {
    return { ok: false, reason: 'UNVERIFIED_OR_MISSING_AYAH_TEXT' };
  }
  const perAyah = ordered.map(ayah => {
    // Count orthographic Arabic word units separated by whitespace in the stored text.
    const words = ayah.arabic_text.trim().split(/\\s+/u).filter(Boolean);
    return { ayah_number: Number(ayah.ayah_number), count: words.length };
  });
  return {
    ok: true,
    surah_number: Number(surah.surah_number || 1),
    surah_name: surah.name_bn || surah.name_bengali || surah.name_transliteration || 'সূরা',
    ayah_count: ordered.length,
    word_count: perAyah.reduce((sum, row) => sum + row.count, 0),
    per_ayah: perAyah,
    counting_method: 'সংরক্ষিত আরবি পাঠে ফাঁকাস্থান দিয়ে পৃথক হওয়া লিখিত শব্দ-একক গণনা; যুক্ত অব্যয়/উপসর্গ আলাদা শব্দ হিসেবে ধরা হয়নি।',
    dataset_version: surah.dataset_version || null,
    source_file: surah.source_file || null
  };
}

export function renderStoredSurahWordCount(result) {
  if (!result?.ok) return '';
  const rows = result.per_ayah.map(row => 'আয়াত ' + row.ayah_number + ': ' + row.count + 'টি').join(' | ');
  return result.surah_name + ' — সংরক্ষিত ডেটাবেজের আরবি পাঠ বিশ্লেষণ\\n' +
    'মোট শব্দ: ' + result.word_count + 'টি\\n' +
    'মোট আয়াত: ' + result.ayah_count + 'টি\\n' +
    'আয়াতভিত্তিক শব্দসংখ্যা: ' + rows + '\\n' +
    'গণনার নিয়ম: ' + result.counting_method + '\\n' +
    'ডেটাসেট: ' + (result.dataset_version || 'রেকর্ডে সংস্করণ উল্লেখ নেই') + '\\n' +
    'অবস্থা: সংরক্ষিত VERIFIED আরবি পাঠ থেকে যান্ত্রিক গণনা; এটি AI_RESEARCH_PROVISIONAL ব্যাকরণগত বিশ্লেষণ নয়।';
}
