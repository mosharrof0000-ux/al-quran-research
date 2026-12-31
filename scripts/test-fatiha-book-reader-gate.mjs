import assert from 'node:assert/strict';
import entry, { renderStoredAiResearchAyah } from '../backend/worker-entry.js';

const pronunciationFixture={
  status:'AI_RESEARCH_PROVISIONAL',ayah_number:6,arabic_text:'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
  proposed_pronunciation_bn:'ইহদিনাস সিরাতাল মুস্তাকীম',pronunciation_status:'AI_RESEARCH_PROVISIONAL',
  proposed_translation_bn:'আমাদের সঠিক পথ দেখাও।',tokens:[{position:1,arabic:'اهْدِنَا',gloss_bn:'আমাদের পথ দেখাও'}]
};
const grammarGlossary=[{term_ar:'مفعول به',pronunciation_bn:'মাফউল বিহি',meaning_bn:'ক্রিয়ার সরাসরি কর্ম',status:'AI_RESEARCH_PROVISIONAL'},{term_ar:'مجرور',pronunciation_bn:'মাজরুর',meaning_bn:'কাসরা-যুক্ত পদ',status:'AI_RESEARCH_PROVISIONAL'},{term_ar:'وَ',pronunciation_bn:'ওয়া',meaning_bn:'এবং',status:'AI_RESEARCH_PROVISIONAL'}];
pronunciationFixture.tokens[0].syntax_bn='مفعول به; منصوب নয়, مجرور।';
pronunciationFixture.tokens[0].pronunciation_bn='ইহদিনা';
pronunciationFixture.tokens[0].lemma='هَدَى';
pronunciationFixture.tokens[0].lemma_pronunciation_bn='হাদা';
pronunciationFixture.tokens[0].root_pronunciation_bn='হা-দাল-ইয়া';
const singleAyahOutput=renderStoredAiResearchAyah(pronunciationFixture,grammarGlossary);
assert.match(singleAyahOutput,/বাংলা উচ্চারণ: ইহদিনাস সিরাতাল মুস্তাকীম/);
assert.match(singleAyahOutput,/\| আরবি শব্দ \| বাংলা উচ্চারণ \| বাংলা অর্থ \|/);
assert.match(singleAyahOutput,/\| اهْدِنَا \| ইহদিনা \| আমাদের পথ দেখাও \|/);
assert.match(singleAyahOutput,/মূল শব্দ, ধাতু ও শব্দগঠন/);
assert.match(singleAyahOutput,/\| هَدَى \| হাদা \|/);
assert.match(singleAyahOutput,/বাক্যে ভূমিকা, নিশ্চিততা ও অনিশ্চয়তা/);
assert.match(singleAyahOutput,/আরবি ব্যাকরণ-শব্দের বাংলা উচ্চারণ ও অর্থ/);
assert.match(singleAyahOutput,/\| مفعول به \| মাফউল বিহি \| ক্রিয়ার সরাসরি কর্ম \|/);
assert.match(singleAyahOutput,/\| مجرور \| মাজরুর \| কাসরা-যুক্ত পদ \|/);
assert.doesNotMatch(singleAyahOutput,/وَ — উচ্চারণ: ওয়া/,'single-letter Arabic conjunction must not match inside another Arabic word');
assert.doesNotMatch(singleAyahOutput,/Lemma:|Root:|Confidence:|object pronoun|relative pronoun|HIGH|DISPUTED/);
assert.equal(renderStoredAiResearchAyah({...pronunciationFixture,proposed_pronunciation_bn:''},grammarGlossary),'','missing pronunciation must fail closed');
assert.equal(renderStoredAiResearchAyah({...pronunciationFixture,pronunciation_status:'PENDING'},grammarGlossary),'','non-provisional pronunciation must fail closed');

const originalFetch=globalThis.fetch;
const originalCaches=globalThis.caches;
let dataset;
let aiResearchData;
let modelCalls=0;
globalThis.caches={default:{match:async()=>null,put:async()=>{}}};
globalThis.fetch=async url=>{
  const target=String(url);
  if(target.endsWith('/data/fatiha-master-v1.json')){
    return new Response(JSON.stringify(dataset),{status:200,headers:{'Content-Type':'application/json'}});
  }
  if(target.endsWith('/data/ai-research/fatiha-ai-research-v2.json')){
    return new Response(JSON.stringify(aiResearchData),{status:200,headers:{'Content-Type':'application/json'}});
  }
  if(target.includes('generativelanguage.googleapis.com')){modelCalls++;throw new Error('Quran reader must never call a model');}
  throw new Error('Unexpected external source request: '+target);
};
async function ask(message){
  const response=await entry.fetch(new Request('https://worker.test/',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,mode:'general'})
  }),{GEMINI_API_KEY:'test-only-key'});
  return {response,body:await response.json()};
}
const baseAyahs=[
  'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  'الرَّحْمَٰنِ الرَّحِيمِ',
  'مَالِكِ يَوْمِ الدِّينِ',
  'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
  'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
  'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'
].map((arabic_text,i)=>({ayah_id:'S001-A00'+(i+1),ayah_number:i+1,arabic_text,text_status:'VERIFIED'}));

try{
  dataset={dataset_version:'test-project-db-v1',status:'PILOT',surah:{surah_id:'S001',surah_number:1,name_ar:'الفاتحة',name_bn:'সূরা আল-ফাতিহা',ayah_count:7,status:'ACTIVE'},ayahs:baseAyahs};
  aiResearchData={record_id:'AI-RR-S001-FATIHA-001',version:3,status:'AI_RESEARCH_PROVISIONAL',glossary_version:'arabic-grammar-bn-v1',arabic_grammar_glossary_bn:[{term_ar:'مجرور',pronunciation_bn:'মাজরুর',meaning_bn:'কাসরা-যুক্ত পদ',status:'AI_RESEARCH_PROVISIONAL'}],scope:{surah_number:1,dataset_version:'test-project-db-v1'},ayahs:baseAyahs.map((ayah,i)=>({...ayah,proposed_translation_bn:'অনুবাদ-'+(i+1),translation_status:'AI_RESEARCH_PROVISIONAL'}))};
  const incomplete=await ask('সূরা ফাতিহার সাতটি আয়াত দিন');
  assert.equal(incomplete.response.status,200);
  assert.equal(incomplete.body.provider,'project-database-only');
  assert.equal(incomplete.body.knowledge_gate.reason,'INCOMPLETE_PROJECT_SURAH_RECORD');
  assert.equal(incomplete.body.knowledge_gate.external_fallback,false);
  assert.equal(incomplete.body.model_answer_blocked,true);
  assert.match(incomplete.body.answer,/বাইরের উৎস বা AI-এর তাৎক্ষণিক জ্ঞান/);
  assert.equal(modelCalls,0);

  aiResearchData.ayahs=aiResearchData.ayahs.map((ayah,i)=>({
    ...ayah,
    proposed_pronunciation_bn:'উচ্চারণ-'+(i+1),
    pronunciation_status:'AI_RESEARCH_PROVISIONAL'
  }));
  const complete=await ask('সূরা ফাতিহা দিন');
  assert.equal(complete.body.provider,'project-database-only');
  assert.equal(complete.body.answer_format,'STORED_QURAN_BOOK_LAYOUT');
  assert.equal(complete.body.knowledge_gate.allowed,true);
  assert.equal(complete.body.research_record.version,3);
  assert.equal(complete.body.research_record.status,'AI_RESEARCH_PROVISIONAL');
  for(let i=1;i<=7;i++){
    assert.ok(complete.body.answer.includes('উচ্চারণ-'+i));
    assert.ok(complete.body.answer.includes('অনুবাদ-'+i));
  }
  assert.ok(complete.body.answer.indexOf('**'+baseAyahs[0].arabic_text+'**')<complete.body.answer.indexOf('উচ্চারণ-1'));

  const translationOnly=await ask('সূরা ফাতিহার বাংলা অনুবাদ');
  assert.equal(translationOnly.body.answer_format,'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY');
  assert.ok(translationOnly.body.answer.includes('অনুবাদ-1'));
  assert.ok(!translationOnly.body.answer.includes('উচ্চারণ:'));

  const pronunciationOnly=await ask('সূরা ফাতিহার বাংলা উচ্চারণ');
  assert.equal(pronunciationOnly.body.answer_format,'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY');
  assert.ok(pronunciationOnly.body.answer.includes('উচ্চারণ-1'));
  assert.ok(!pronunciationOnly.body.answer.includes('অনুবাদ:'));
  assert.equal(modelCalls,0);

  aiResearchData.arabic_grammar_glossary_bn=[
    {term_ar:'مفعول به',pronunciation_bn:'মাফউল বিহি',meaning_bn:'ক্রিয়ার সরাসরি কর্ম',status:'AI_RESEARCH_PROVISIONAL'}
  ];
  aiResearchData.ayahs=aiResearchData.ayahs.map((ayah,i)=>({
    ...ayah,
    tokens:[{position:1,arabic:'اهْدِنَا',pronunciation_bn:'ইহদিনা',lemma:'هَدَى',lemma_pronunciation_bn:'হাদা',root_candidates:['ه-د-ي'],root_pronunciation_bn:'হা-দাল-ইয়া',gloss_bn:'পথ দেখাও',syntax_bn:i===5?'مفعول به':'فعل'}]
  }));
  const wholeResearch=await ask('quran সূরা ফাতিহার সাতটি আয়াতের সম্পূর্ণ research analysis ও ব্যাকরণ দিন');
  assert.equal(wholeResearch.body.provider,'project-ai-research-record');
  assert.equal(wholeResearch.body.answer_format,'AI_RESEARCH_PROVISIONAL');
  assert.equal(wholeResearch.body.research_context_ref,'1:0');
  assert.equal(wholeResearch.body.research_record.glossary_version,'arabic-grammar-bn-v1');
  assert.equal(wholeResearch.body.knowledge_gate.allowed,true);
  assert.match(wholeResearch.body.answer,/শব্দ ও অর্থের তালিকা/);
  assert.match(wholeResearch.body.answer,/\| আরবি শব্দ \| বাংলা উচ্চারণ \| বাংলা অর্থ \|/);
  assert.match(wholeResearch.body.answer,/আয়াত 7/);
  assert.match(wholeResearch.body.answer,/\| مفعول به \| মাফউল বিহি \| ক্রিয়ার সরাসরি কর্ম \|/);
  assert.equal(modelCalls,0,'whole-surah stored research must not call a model');

  const numericSingle=await ask('সূরা আল-ফাতিহার ৬ নম্বর আয়াতের প্রতিটি আরবি শব্দের বাংলা উচ্চারণ, ধাতু, শব্দরূপ, ব্যাকরণগত ভূমিকা এবং বাংলা অনুবাদ বিশ্লেষণ করুন। প্রতিটি সিদ্ধান্তের ভাষাগত কারণ দেখান। গবেষণাটি প্রকল্পের সংরক্ষিত তথ্যের ভিত্তিতে দিন এবং AI_RESEARCH_PROVISIONAL হিসেবে চিহ্নিত করুন।');
  assert.equal(numericSingle.body.provider,'project-ai-research-record','a numbered single-ayah request must not enter the whole-surah gate');
  assert.equal(numericSingle.body.research_context_ref,'1:6');
  assert.equal(numericSingle.body.answer_format,'AI_RESEARCH_PROVISIONAL');
  assert.equal(numericSingle.body.knowledge_gate.allowed,true);
  assert.match(numericSingle.body.answer,/اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ/);
  assert.equal(modelCalls,0,'a numbered single-ayah request should use the stored provisional record');

  const missingVerseRecord=await ask('সূরা বাকারা ১ নম্বর আয়াতের শব্দ ও ব্যাকরণ বুঝিয়ে দিন');
  assert.equal(missingVerseRecord.body.provider,'project-database-only');
  assert.equal(missingVerseRecord.body.model_answer_blocked,true);
  assert.equal(missingVerseRecord.body.knowledge_gate.allowed,false);
  assert.equal(missingVerseRecord.body.knowledge_gate.external_fallback,false);
  assert.match(missingVerseRecord.body.answer,/ডেটাবেজে|ডাটাবেজে|রেকর্ড/);
  assert.equal(modelCalls,0,'a Quran question without a stored record must never call Gemini');

  const readerResponse=await entry.fetch(new Request('https://worker.test/reader/translation/1',{method:'GET'}),{});
  const readerBody=await readerResponse.json();
  assert.equal(readerResponse.status,410,'external reader proxy must be disabled');
  assert.equal(readerBody.error,'READER_EXTERNAL_SOURCES_DISABLED');

  const specific=await ask('সূরা ফাতিহার ষষ্ঠী আয়াত দিন');
  assert.notEqual(specific.body.answer_format,'STORED_QURAN_BOOK_LAYOUT','a single-ayah request must not be expanded into the full surah');
  console.log('PASS: Arabic grammar terms render with Bengali pronunciation and meaning; English labels are removed; missing pronunciation fails closed.');
  assert.equal(aiResearchData.version,3);
  assert.ok(aiResearchData.arabic_grammar_glossary_bn.length>=1);
  assert.ok(aiResearchData.arabic_grammar_glossary_bn.every(x=>x.term_ar&&x.pronunciation_bn&&x.meaning_bn));
  console.log('PASS: D1-bound AI research record includes a complete provisional Bengali grammar glossary.');
} finally {
  globalThis.fetch=originalFetch;
  if(originalCaches===undefined)delete globalThis.caches;else globalThis.caches=originalCaches;
}
