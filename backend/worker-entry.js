/* আল-কুরআন গবেষণা — Worker Entry Wrapper v4.6
   Research API + Gemini chat + Cloudflare AI recovery + AI Research Brain.
   Project context, provenance, read-only versioned research memory and save proposals are attached before Gemini.
*/
import worker from './worker.js';
import { handleResearchApi } from './research-api.js';
import { recoverChat } from './chat-recovery.js';
import { BRAIN_VERSION, BRAIN_SYSTEM, buildBrainPrompt } from './ai-research-brain.js';
import { RESEARCH_OUTPUT_STYLE, RESEARCH_OUTPUT_STYLE_VERSION } from './research-output-style.js';
import { loadProjectContext } from './research-project-context.js';
import { loadResearchMemory } from './research-memory.js';
import { buildResearchRecordProposal } from './research-record-gate.js';
import { handlePrivateResearch } from './private-research.js';
import { classifyResearchQuery } from './research-intelligence-router.js';
// Existing Quran Researcher remains the sole user-facing chat; Research Center is a read-only backend engine.
import { loadResearchCenterLexicon } from './research-center-lexicon.js';
import { formatResearchContextReference, getResearchContext } from './research-context.js';
import { isSurahAggregateQuestion, analyzeStoredSurahWordCount, renderStoredSurahWordCount } from './surah-analytics.js';
import { generateSelfQuestions, evaluateStoredResearchOutcome, recordLearningObservation } from './self-learning-engine.js';
import { classifyStoredQuestion, extractRequestedSurahName, analyzeStoredSurahAyahCount, analyzeStoredSurahArabicLetters, analyzeStoredSurahWordTokens, buildStoredWordConcordance, renderStoredSurahOverview } from './question-intelligence.js';
import { executeResearchTeam } from './research-center-runtime.js';
import { evaluateProjectKnowledgeGate, projectKnowledgeRefusal, extractApprovedEvidenceStrings, validateGroundedAnswer, approvedMemoryRecordsForMessage, projectGovernanceAnswer } from './project-knowledge-gate.js';

const ALLOWED_ORIGINS=['https://mosharrof0000-ux.github.io'];
function corsHeaders(origin){return {'Access-Control-Allow-Origin':ALLOWED_ORIGINS.includes(origin)?origin:ALLOWED_ORIGINS[0],'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Content-Type':'application/json; charset=utf-8','Vary':'Origin'};}
function json(data,status,origin){return new Response(JSON.stringify(data),{status,headers:corsHeaders(origin)});}

async function readerProxy(request,env){
 const url=new URL(request.url);const origin=request.headers.get('Origin')||'';
 if(!url.pathname.startsWith('/reader/'))return null;
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:corsHeaders(origin)});
 return json({ok:false,error:'READER_EXTERNAL_SOURCES_DISABLED',message:'বাইরের কুরআন ডেটা-উৎস বন্ধ। কেবল প্রকল্পে সংরক্ষিত তথ্য ব্যবহার করা হবে।',provider:'project-database-only'},410,origin);
}

async function diagnostic(request,env){
 const url=new URL(request.url);const origin=request.headers.get('Origin')||'';
 if(url.pathname!=='/diagnostic' && url.pathname!=='/diagnostic/research' && url.pathname!=='/diagnostic/ai-research')return null;
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:corsHeaders(origin)});
 if(request.method!=='GET')return json({ok:false,error:'শুধু GET অনুরোধ গ্রহণ করা হয়।'},405,origin);
 if(url.pathname==='/diagnostic/ai-research'){
   const message=String(url.searchParams.get('message')||'').trim();
   if(!message)return json({ok:false,error:'message parameter required'},400,origin);
   try{
     const research=await getResearchContext(message,env);
     return json({ok:true,service:'ai-research-route-diagnostic',message,research_context_ref:research.ref?research.ref[0]+':'+research.ref[1]:null,research_context_used:research.used,research_provenance:research.provenance||null,fail_closed:Boolean(research.reference_detected&&!research.used),research_reference_detected:research.reference_detected},200,origin);
   }catch(e){return json({ok:false,error:'AI_RESEARCH_ROUTE_DIAGNOSTIC_FAILED',detail:String(e?.message||e).slice(0,300)},200,origin);}
 }
 if(url.pathname==='/diagnostic/research'){
   const surah=Number(url.searchParams.get('surah')||1);
   const ayah=Number(url.searchParams.get('ayah')||1);
   try{
     const response=await handleResearchApi(new Request(`https://research.local/api/v1/ayah/${surah}/${ayah}`,{method:'GET'}),env);
     const data=response?await response.json():null;
     return json({ok:Boolean(response?.ok),research_api_status:response?.status||null,requested:{surah,ayah},record_found:Boolean(response?.ok&&data&&!data.error),dataset_version:data?.dataset_version||'embedded-in-record',surah_number:data?.surah_number||null,ayah_number:data?.ayah_number||null,arabic_text:data?.arabic_text||null,analysis_status:data?.analysis_status||null,token_count:Array.isArray(data?.tokens)?data.tokens.length:null},200,origin);
   }catch(e){return json({ok:false,error:'RESEARCH_DIAGNOSTIC_FAILED',detail:String(e?.message||e).slice(0,300)},200,origin);}
 }
 const out={ok:true,service:'al-quran-research-diagnostic',worker_runtime:'reachable',brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,research_api:'available',gemini_key_present:Boolean(env.GEMINI_API_KEY),workers_ai_binding_present:Boolean(env.AI),gemini_test:'not-run',research_center_runtime:env.QRC_TEAM_RUNTIME_ENABLED==='true'?'enabled':'disabled'};
 if(!env.GEMINI_API_KEY){out.ok=false;out.gemini_test='skipped-key-missing';return json(out,200,origin);}
 try{const model=env.GEMINI_MODEL||'gemini-2.5-flash';const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{role:'user',parts:[{text:'Reply with exactly: OK'}]}],generationConfig:{maxOutputTokens:8,temperature:0}})});out.gemini_model=model;out.gemini_http_status=r.status;out.gemini_test=r.ok?'success':'failed';if(!r.ok){out.ok=false;out.gemini_error=(await r.text().catch(()=>'' )).slice(0,300);}}catch(e){out.ok=false;out.gemini_test='network-error';out.gemini_error=String(e?.message||e).slice(0,300);}return json(out,200,origin);
}


function normalizeArabicTerm(value){return String(value||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/أ|إ|آ/g,'ا').trim();}
function bengaliizeResearchText(value){
 return String(value||'')
  .replace(/object pronoun/gi,'কর্মবাচক সর্বনাম')
  .replace(/relative pronoun/gi,'সম্পর্কবাচক সর্বনাম')
  .replace(/prepositional complement/gi,'অব্যয়-সম্পর্কিত অংশ')
  .replace(/apposition/gi,'ব্যাখ্যামূলক অনুসারী পদ')
  .replace(/verbal noun/gi,'ক্রিয়াবাচক বিশেষ্য')
  .replace(/active participle/gi,'কর্তৃবাচক গুণবাচক রূপ')
  .replace(/passive participle/gi,'কর্মবাচক গুণবাচক রূপ')
  .replace(/masculine singular/gi,'পুংলিঙ্গ একবচন')
  .replace(/masculine plural/gi,'পুংলিঙ্গ বহুবচন')
  .replace(/semantic nuance/gi,'অর্থের সূক্ষ্মতা')
  .replace(/semantic scope/gi,'অর্থের পরিসর')
  .replace(/semantic/gi,'অর্থগত')
  .replace(/intensive/gi,'প্রবলতাসূচক')
  .replace(/implicit/gi,'উহ্য')
  .replace(/suffix/gi,'প্রত্যয়')
  .replace(/prefix/gi,'উপসর্গ')
  .replace(/Form X/gi,'দশম ক্রিয়ারূপ')
  .replace(/Form IV/gi,'চতুর্থ ক্রিয়ারূপ')
  .replace(/object/gi,'কর্ম')
  .replace(/Confidence/gi,'নিশ্চিততার মাত্রা')
  .replace(/HIGH/g,'উচ্চ').replace(/MEDIUM/g,'মাঝারি').replace(/LOW/g,'নিম্ন')
  .replace(/ESTABLISHED/g,'প্রতিষ্ঠিত').replace(/DISPUTED/g,'মতভেদপূর্ণ')
  .replace(/NOT_APPLICABLE/g,'প্রযোজ্য নয়').replace(/PENDING/g,'অপেক্ষমাণ');
}
function matchingArabicGrammarTerms(item, glossary){
 const source=normalizeArabicTerm([item.sentence_analysis_bn||'',...(item.tokens||[]).flatMap(t=>[t.morphology_bn||'',t.syntax_bn||'',t.uncertainty_bn||''])].join(' '));
 const isArabicChar=ch=>Boolean(ch)&&/[\u0600-\u06FF]/u.test(ch);
 const containsWholeTerm=term=>{
  const needle=normalizeArabicTerm(term);
  let at=source.indexOf(needle);
  while(at>=0){
   const before=at>0?source[at-1]:'';
   const after=source[at+needle.length]||'';
   if(!isArabicChar(before)&&!isArabicChar(after))return true;
   at=source.indexOf(needle,at+1);
  }
  return false;
 };
 return (Array.isArray(glossary)?glossary:[])
  .filter(entry=>entry&&typeof entry.term_ar==='string'&&containsWholeTerm(entry.term_ar))
  .sort((a,b)=>b.term_ar.length-a.term_ar.length);
}
export function renderStoredAiResearchAyah(item, glossary=[]){
 if(!item||item.status!=='AI_RESEARCH_PROVISIONAL'||!Array.isArray(item.tokens)||!item.tokens.length)return '';
 if(typeof item.proposed_pronunciation_bn!=='string'||!item.proposed_pronunciation_bn.trim()||item.pronunciation_status!=='AI_RESEARCH_PROVISIONAL')return '';
 const terms=matchingArabicGrammarTerms(item,glossary);
 const cell=value=>String(value??'—').replace(/\|/g,'\\|').replace(/\r?\n/g,' ').trim()||'—';
 const table=(headers,rows)=>[
  '| '+headers.join(' | ')+' |',
  '| '+headers.map(()=> '---').join(' | ')+' |',
  ...rows.map(row=>'| '+row.map(cell).join(' | ')+' |')
 ].join('\n');
 const lines=[
  '### আয়াত '+(item.ayah_number||''),
  '**'+cell(item.arabic_text)+'**',
  'বাংলা উচ্চারণ: '+cell(item.proposed_pronunciation_bn),
  'কৃত্রিম বুদ্ধিমত্তার বাংলা অনুবাদ-প্রস্তাব: '+cell(item.proposed_translation_bn),
  item.sentence_analysis_bn?'#### বাক্যগঠন ও সামগ্রিক ব্যাকরণ\n'+table(['বিষয়','ব্যাখ্যা'],[['বাক্যগঠন',bengaliizeResearchText(item.sentence_analysis_bn)]]):'',
  '#### ১. শব্দ ও অর্থের তালিকা',
  table(['আরবি শব্দ','বাংলা উচ্চারণ','বাংলা অর্থ'],item.tokens.map(token=>[
   token.arabic,token.pronunciation_bn||'প্রকল্পের ডেটায় নেই',token.gloss_bn||'অর্থ উল্লেখ নেই'
  ])),
  '#### ২. মূল শব্দ, ধাতু ও শব্দগঠন',
  table(['আরবি শব্দ','মূল শব্দ','মূল শব্দের উচ্চারণ','ধাতু / মূল অক্ষর','ধাতুর উচ্চারণ','শব্দের গঠন'],item.tokens.map(token=>[
   token.arabic,token.lemma||'উল্লেখ নেই',token.lemma_pronunciation_bn||'প্রকল্পের ডেটায় নেই',
   Array.isArray(token.root_candidates)&&token.root_candidates.length?token.root_candidates.join(' / '):'প্রযোজ্য নয়/নির্ধারিত নয়',
   token.root_pronunciation_bn||'প্রকল্পের ডেটায় নেই',
   bengaliizeResearchText(token.morphology_bn||'উল্লেখ নেই')+'; অবস্থা: '+bengaliizeResearchText(token.root_status||'অনির্দিষ্ট')
  ])),
  '#### ৩. বাক্যে ভূমিকা, নিশ্চিততা ও অনিশ্চয়তা',
  table(['আরবি শব্দ','ব্যাকরণগত ভূমিকা','নিশ্চিততার মাত্রা','অনিশ্চয়তা / ভাষাগত কারণ'],item.tokens.map(token=>[
   token.arabic,bengaliizeResearchText(token.syntax_bn||'উল্লেখ নেই'),
   bengaliizeResearchText(token.confidence||'উল্লেখ নেই'),
   bengaliizeResearchText(token.uncertainty_bn||'উল্লেখ নেই')
  ]))
 ];
 if(terms.length){
  lines.push('#### ৪. আরবি ব্যাকরণ-শব্দের বাংলা উচ্চারণ ও অর্থ');
  lines.push(table(['আরবি পরিভাষা','বাংলা উচ্চারণ','বাংলা অর্থ'],terms.map(term=>[
   term.term_ar,term.pronunciation_bn,term.meaning_bn
  ])));
 }
 if(Array.isArray(item.uncertainties)&&item.uncertainties.length){
  lines.push('#### ৫. আয়াত-সংক্রান্ত অনিশ্চয়তা');
  lines.push(table(['ক্রম','অনিশ্চয়তা / বিকল্প বিশ্লেষণ'],item.uncertainties.map((note,index)=>[String(index+1),note])));
 }
 return lines.filter(Boolean).join('\n\n');
}

export function isPronunciationOnlyRequest(message){
 const q=String(message||'').normalize('NFKC').toLowerCase();
 const asksPronunciation=/(?:আরবি|আরবী)\s*(?:উচ্চারণ|পাঠ)|(?:উচ্চারণ|পাঠ)\s*(?:দিন|দাও|চাই|করুন)?|pronunciation|transliteration/i.test(q);
 const asksOtherTask=/(?:বাংলা\s*(?:অনুবাদ|তরজমা)|অনুবাদ|তরজমা|ধাতু|ব্যাকরণ|শব্দরূপ|রূপতত্ত্ব|প্রতিটি\s*শব্দ|শব্দে\s*শব্দে|ভাষাতাত্ত্বিক|ভাষাগত\s*বিশ্লেষণ|গবেষণা|বিশ্লেষণ|morphology|grammar|root\s+analysis)/i.test(q);
 return asksPronunciation&&!asksOtherTask;
}
export function buildStoredAiPronunciationAnswer(research){
 try{
  const envelope=JSON.parse(research?.context||'{}');
  const ai=envelope?.ai_research;
  const item=Array.isArray(ai?.ayahs)?ai.ayahs[0]:ai;
  const arabic=String(item?.arabic_text||'').trim();
  const pronunciation=String(item?.proposed_pronunciation_bn||'').trim();
  if(!arabic||!pronunciation||item?.pronunciation_status!=='AI_RESEARCH_PROVISIONAL')return '';
  return 'আরবি আয়াত: '+arabic+'\n\nবাংলা উচ্চারণ: '+pronunciation+'\n\n*অবস্থা: AI_RESEARCH_PROVISIONAL — প্রাথমিক AI গবেষণা; মানব-যাচাইকৃত নয়।*';
 }catch{return '';}
}
export function isTranslationOnlyRequest(message){
 const q=String(message||'').normalize('NFKC').toLowerCase();
 const asksTranslation=/(?:বাংলা\s*(?:আয়াত|আয়াত|অনুবাদ|তরজমা|অর্থ)|বাংলা(?:য়|তে)?(?!\s*(?:উচ্চারণ|পাঠ|গবেষণা|বিশ্লেষণ|ব্যাকরণ|ধাতু|শব্দরূপ))|অনুবাদ\s*(?:দিন|দাও|চাই|করুন)?|তরজমা|অর্থ\s*(?:দিন|দাও|চাই|বলুন)?|মানে|translate\s+into\s+bengali|bengali\s+translation)/i.test(q);
 const asksDeepResearch=/(?:ধাতু|ব্যাকরণ|শব্দরূপ|রূপতত্ত্ব|প্রতিটি\s*শব্দ|শব্দে\s*শব্দে|ভাষাতাত্ত্বিক|ভাষাগত\s*বিশ্লেষণ|গবেষণা|বিশ্লেষণ|morphology|grammar|root\s+analysis)/i.test(q);
 return asksTranslation&&!asksDeepResearch;
}
export function buildStoredAiTranslationAnswer(research){
 try{
  const envelope=JSON.parse(research?.context||'{}');
  const ai=envelope?.ai_research;
  const item=Array.isArray(ai?.ayahs)?ai.ayahs[0]:ai;
  const translation=String(item?.proposed_translation_bn||'').trim();
  if(!translation||item?.translation_status!=='AI_RESEARCH_PROVISIONAL')return '';
  return 'বাংলা অনুবাদ: '+translation+'\n\n*অবস্থা: AI_RESEARCH_PROVISIONAL — প্রাথমিক AI গবেষণা; মানব-যাচাইকৃত নয়।*';
 }catch{return '';}
}

function buildStoredAiWholeSurahFieldAnswer(research,field){
 try{
  const envelope=JSON.parse(research?.context||'{}');
  const ai=envelope?.ai_research;
  const ayahs=Array.isArray(ai?.ayahs)?ai.ayahs:[];
  const config=field==='translation'
   ? {value:'proposed_translation_bn',status:'translation_status',label:'বাংলা অনুবাদ'}
   : {value:'proposed_pronunciation_bn',status:'pronunciation_status',label:'বাংলা উচ্চারণ'};
  if(ai?.status!=='AI_RESEARCH_PROVISIONAL'||ayahs.length!==7)return '';
  if(ayahs.some(item=>!String(item?.arabic_text||'').trim()||!String(item?.[config.value]||'').trim()||item?.[config.status]!=='AI_RESEARCH_PROVISIONAL'))return '';
  const lines=['সূরা আল-ফাতিহা — সংরক্ষিত '+config.label,'অবস্থা: AI_RESEARCH_PROVISIONAL — প্রাথমিক AI গবেষণা; মানব-যাচাইকৃত নয়।'];
  for(const item of ayahs){
   lines.push('আয়াত '+item.ayah_number);
   lines.push(item.arabic_text);
   lines.push(config.label+': '+item[config.value]);
  }
  lines.push('উৎস: '+(envelope.provenance?.source_file||'প্রকল্পের AI গবেষণা রেকর্ড')+'; রেকর্ড: '+(ai.record_id||'AI গবেষণা রেকর্ড')+'; সংস্করণ: '+(ai.version||1));
  return lines.join('\n\n');
 }catch{return '';}
}

function buildStoredAiResearchAnswer(research){
 try{
  const envelope=JSON.parse(research?.context||'{}');
  const ai=envelope?.ai_research;
  if(!ai||ai.status!=='AI_RESEARCH_PROVISIONAL'||!Array.isArray(ai.arabic_grammar_glossary_bn)||!ai.arabic_grammar_glossary_bn.length)return '';
  const ayahs=Array.isArray(ai.ayahs)?ai.ayahs:[ai];
  if(!ayahs.length||ayahs.some(item=>!renderStoredAiResearchAyah(item,ai.arabic_grammar_glossary_bn)))return '';
  const whole=ayahs.length===7;
  return [
   whole?'সূরা আল-ফাতিহা — প্রকল্পে সংরক্ষিত AI ভাষাগত গবেষণা':'সূরা আল-ফাতিহা — আয়াতভিত্তিক AI ভাষাগত গবেষণা',
   'গবেষণার অবস্থা: কৃত্রিম বুদ্ধিমত্তার প্রাথমিক গবেষণা-খসড়া; মানব-যাচাইকৃত নয়।',
   'উৎস: '+(envelope.provenance?.source_file||'প্রকল্পের AI গবেষণা রেকর্ড')+'; রেকর্ড: '+(ai.record_id||'AI গবেষণা রেকর্ড')+'; সংস্করণ: '+(ai.version||1),
   ...ayahs.map(item=>renderStoredAiResearchAyah(item,ai.arabic_grammar_glossary_bn)),
   'নীতি: ব্যাকরণ, ধাতু ও অর্থে মতভেদ/অনিশ্চয়তা থাকলে তা আলাদাভাবে দেখানো হয়েছে। এই ফলাফলকে মানব-যাচাইকৃত বা VERIFIED বলা হচ্ছে না।'
  ].join('\n\n');
 }catch{return '';}
}


function isFullFatihaReadingRequest(message){
 const text=String(message||'').normalize('NFKC').toLowerCase();
 if(!/(?:সূরা|সুরা)\s*(?:আল[-\s]?)?ফাত(?:ি|ে)হা(?:র|কে|তে)?/.test(text))return false;
 // A named single ayah must continue through the ordinary ayah route.
 if(/(?:১|1)\s*[:：/]\s*[১-৭1-7]|(?:প্রথম|একটি|এক|দ্বিতীয়|দ্বিতীয়|দুই|তৃতীয়|তৃতীয়|তিন|চতুর্থ|চার|পঞ্চম|পাঁচ|ষষ্ঠী?|ছয়|ছয়|সপ্তম|সাত|১ম|২য়|২য়|৩য়|৩য়|৪র্থ|৫ম|৬ষ্ঠ|৭ম)\s*(?:নং|নম্বর|নাম্বার)?\s*(?:আয়াত|আয়াত)|(?:আয়াত|আয়াত)\s*[০-৯0-9]|[০-৯0-9]+\s*(?:নম্বর|নং|নাম্বার)\s*(?:আয়াত|আয়াত)|[০-৯0-9]+\s*(?:তম|ষ্ঠ)?\s*আয়াত/.test(text))return false;
 const asksWholeResearch=/(?:বিশ্লেষণ|গবেষণা|বাংলা\s*(?:আয়াত|আয়াত)|বাংলা(?:য়|তে)?(?!\s*(?:উচ্চারণ|পাঠ|গবেষণা|বিশ্লেষণ|ব্যাকরণ|ধাতু|শব্দরূপ))|অনুবাদ|তরজমা|অর্থ|উচ্চারণ|ধাতু|ব্যাকরণ|research|analysis|translation|grammar|morphology|linguistic)/i.test(text);
 // A bare Surah name (with or without a courtesy verb) is an overview request.
 // Enter the full reader only when the user explicitly asks for the text/whole Surah.
 return asksWholeResearch||/(?:পাঠ|সম্পূর্ণ|পুরো|সাতটি|৭|7|সব\s*আয়াত|আয়াতগুলো)/.test(text)||/(?:সূরা|সুরা)\s*(?:আল[-\s]?)?ফাত(?:ি|ে)হা(?:র|কে|তে)?\s*দিন\s*$/.test(text);
}
async function storedFatihaReaderResponse(message,mode,origin,env){
 // Explicit whole-surah research must use the versioned AI research records,
 // including per-word analysis and the Bengali Arabic-grammar glossary.
 const asksForResearch=/(?:গবেষণা|বিশ্লেষণ|শব্দভিত্তিক|শব্দের\s*(?:গঠন|বিশ্লেষণ)|ধাতু|ব্যাকরণ|রূপতত্ত্ব|ভাষাতাত্ত্বিক|ভাষাগত|বাংলা\s*(?:আয়াত|আয়াত|অনুবাদ|তরজমা|অর্থ)|বাংলা(?:য়|তে)?(?!\s*(?:উচ্চারণ|পাঠ|গবেষণা|বিশ্লেষণ|ব্যাকরণ|ধাতু|শব্দরূপ))|অনুবাদ|তরজমা|অর্থ|উচ্চারণ|pronunciation|research|analysis|translation|grammar|morphology|linguistic)/i.test(String(message||''));
 if(asksForResearch){
  const research=await getResearchContext(message,env);
  if(!research?.used||!research.reference_detected||research.ref?.[0]!==1||research.ref?.[1]!==0||
     research.provenance?.text_status!=='VERIFIED'||
     research.provenance?.ai_research_status!=='AI_RESEARCH_PROVISIONAL'){
   return json({answer:'সূরা ফাতিহার পূর্ণ ভাষাগত গবেষণার জন্য প্রকল্পের নিজস্ব ডাটাবেজ থেকে সাতটি আয়াত ও সংশ্লিষ্ট AI গবেষণা-রেকর্ড একসঙ্গে মেলানো যায়নি। তাই অসম্পূর্ণ বা বাইরের তথ্য দিয়ে উত্তর তৈরি করা হয়নি।',mode,language:'bn',provider:'project-ai-research-record',model_answer_blocked:true,answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:false,reason:'INCOMPLETE_WHOLE_SURAH_AI_RESEARCH',external_fallback:false}},200,origin);
  }
  if(isTranslationOnlyRequest(message)||classifyStoredQuestion(message).intent==='TRANSLATION'){
   const translation=buildStoredAiWholeSurahFieldAnswer(research,'translation');
   if(!translation)return json({answer:'সূরা ফাতিহার সাতটি আয়াতের সম্পূর্ণ সংরক্ষিত বাংলা অনুবাদ পাওয়া যায়নি। তাই অনুমান করে অনুবাদ দেওয়া হয়নি।',mode,language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'STORED_TRANSLATION_NOT_FOUND',external_fallback:false}},200,origin);
   return json({answer:translation,mode,language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY',model_answer_blocked:true,knowledge_gate:{allowed:true,reason:'EXACT_STORED_SURAH_TRANSLATIONS_ONLY',external_fallback:false,evidence_refs:[research.provenance?.source_file||'project-database',research.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_context_ref:'1:0',research_provenance:research.provenance},200,origin);
  }
  if(isPronunciationOnlyRequest(message)){
   const pronunciation=buildStoredAiWholeSurahFieldAnswer(research,'pronunciation');
   if(!pronunciation)return json({answer:'সূরা ফাতিহার সাতটি আয়াতের সম্পূর্ণ সংরক্ষিত বাংলা উচ্চারণ পাওয়া যায়নি। তাই অনুমান করে উচ্চারণ দেওয়া হয়নি।',mode,language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'STORED_PRONUNCIATION_NOT_FOUND',external_fallback:false}},200,origin);
   return json({answer:pronunciation,mode,language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY',model_answer_blocked:true,knowledge_gate:{allowed:true,reason:'EXACT_STORED_SURAH_PRONUNCIATIONS_ONLY',external_fallback:false,evidence_refs:[research.provenance?.source_file||'project-database',research.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_context_ref:'1:0',research_provenance:research.provenance},200,origin);
  }
  const answer=buildStoredAiResearchAnswer(research);
  if(!answer){
   return json({answer:'ডাটাবেজে গবেষণার রেকর্ড পাওয়া গেলেও প্রতিটি শব্দের বাংলা উচ্চারণ ও ব্যাকরণ-পরিভাষার বাংলা সহায়িকাসহ সম্পূর্ণ উত্তর তৈরি করা যায়নি। তাই অসম্পূর্ণ গবেষণা দেখানো হয়নি।',mode,language:'bn',provider:'project-ai-research-record',model_answer_blocked:true,answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:false,reason:'STORED_AI_RESEARCH_RENDER_FAILED',external_fallback:false}},200,origin);
  }
  let envelope={};try{envelope=JSON.parse(research.context||'{}')}catch{}
  return json({answer,mode,language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:true,reason:'AI_RESEARCH_ALLOWED_PROVISIONAL',external_fallback:false,evidence_refs:[research.provenance.source_file||'data/fatiha-master-v1.json',research.provenance.ai_research_record_id]},research_context_used:true,research_reference_detected:true,research_context_ref:research.ref?String(research.ref[0])+':'+String(research.ref[1]):null,research_provenance:research.provenance,research_record:{record_id:envelope.ai_research?.record_id||research.provenance.ai_research_record_id,version:envelope.ai_research?.version||research.provenance.ai_research_version,status:'AI_RESEARCH_PROVISIONAL',glossary_version:envelope.ai_research?.glossary_version||null},research_record_proposal:{record_type:'AI_RESEARCH',status:'AI_RESEARCH_PROVISIONAL',persisted:false,record_id:research.provenance.ai_research_record_id,source_file:research.provenance.ai_research_source_file||'data/ai-research/fatiha-ai-research-v2.json'}},200,origin);
 }
 let data=null;
 try{
  const response=await handleResearchApi(new Request('https://research.local/api/v1/surah/1',{method:'GET'}),env);
  if(response?.ok)data=await response.json();
 }catch{}
 const ayahs=Array.isArray(data?.ayahs)?data.ayahs:[];
 const missing=[];
 const stored=[];
 if(ayahs.length!==7)missing.push('সূরা ফাতিহার সম্পূর্ণ ৭টি আরবি আয়াতের রেকর্ড');
 for(let i=0;i<7;i++){
  const ayah=ayahs[i];
  if(!ayah){missing.push('আয়াত '+(i+1)+'-এর মূল রেকর্ড');continue;}
  if(Number(ayah.ayah_number)!==i+1)missing.push('আয়াত '+(i+1)+'-এর ক্রমিক/ক্রম');
  if(typeof ayah.arabic_text!=='string'||!ayah.arabic_text.trim()||ayah.text_status!=='VERIFIED')missing.push('আয়াত '+(i+1)+'-এর VERIFIED আরবি পাঠ');
  let research=null;
  try{
   const response=await handleResearchApi(new Request('https://research.local/api/v1/ai-research/1/'+(i+1),{method:'GET'}),env);
   if(response?.ok)research=await response.json();
  }catch{}
  if(!research||research.status!=='AI_RESEARCH_PROVISIONAL'||research.ayah_id!==ayah.ayah_id||research.arabic_text!==ayah.arabic_text||research.dataset_version!==data.dataset_version){
   missing.push('আয়াত '+(i+1)+'-এর মিলযুক্ত সংরক্ষিত AI গবেষণা রেকর্ড');
   continue;
  }
  const pronunciation=research.proposed_pronunciation_bn;
  const translation=research.proposed_translation_bn;
  if(typeof pronunciation!=='string'||!pronunciation.trim()||research.pronunciation_status!=='AI_RESEARCH_PROVISIONAL')missing.push('আয়াত '+(i+1)+'-এর সংরক্ষিত বাংলা উচ্চারণ');
  if(typeof translation!=='string'||!translation.trim()||research.translation_status!=='AI_RESEARCH_PROVISIONAL')missing.push('আয়াত '+(i+1)+'-এর সংরক্ষিত বাংলা অনুবাদ');
  stored.push({ayah,pronunciation,translation,research});
 }
 if(missing.length||stored.length!==7){
  const unique=[...new Set(missing)];
  return json({
   answer:'প্রকল্পের নিজস্ব ডেটাবেসে সূরা আল-ফাতিহার সম্পূর্ণ বইয়ের বিন্যাসে পাঠ দেওয়ার জন্য প্রয়োজনীয় সব সংরক্ষিত রেকর্ড পাওয়া যায়নি। তাই বাইরের উৎস বা AI-এর তাৎক্ষণিক জ্ঞান থেকে কোনো তথ্য এনে পূরণ করা হয়নি।\n\nঅনুপস্থিত/মিল-যাচাই অসম্পূর্ণ: '+(unique.join('؛ ')||'সাতটি সম্পূর্ণ রেকর্ড')+'।',
   mode,language:'bn',provider:'project-database-only',model_answer_blocked:true,
   answer_format:'STORED_QURAN_BOOK_LAYOUT',knowledge_gate:{allowed:false,reason:'INCOMPLETE_PROJECT_SURAH_RECORD',external_fallback:false,missing_fields:unique}
  },200,origin);
 }
 const lines=['# بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ','# সূরা আল-ফাতিহা','*سُورَةُ الْفَاتِحَةِ — ৭টি আয়াত*','_সংরক্ষিত AI গবেষণা সংস্করণ ২ • AI_RESEARCH_PROVISIONAL_',''];
 for(let i=0;i<7;i++){
  const item=stored[i];
  lines.push('### ۞ '+['প্রথম','দ্বিতীয়','তৃতীয়','চতুর্থ','পঞ্চম','ষষ্ঠ','সপ্তম'][i]+' আয়াত');
  lines.push('**'+item.ayah.arabic_text+'**');
  lines.push('**বাংলা উচ্চারণ:** '+item.pronunciation);
  lines.push('**বাংলা অনুবাদ:** '+item.translation);
  lines.push('');
 }
 return json({
  answer:lines.join('\n\n'),mode,language:'bn',provider:'project-database-only',
  answer_format:'STORED_QURAN_BOOK_LAYOUT',
  knowledge_gate:{allowed:true,reason:'EXACT_STORED_PROJECT_RECORDS',external_fallback:false},
  dataset_version:data.dataset_version||null,
  research_record:{record_id:'AI-RR-S001-FATIHA-001',version:stored[0]?.research?.version||null,status:'AI_RESEARCH_PROVISIONAL',source_file:'data/ai-research/fatiha-ai-research-v2.json',glossary_version:stored[0]?.research?.glossary_version||null}
 },200,origin);
}


function normalizeStoredSurahName(value){
 return String(value||'').normalize('NFKC').toLowerCase()
  .replace(/^(?:সূরা|সুরা)\s*/u,'')
  .replace(/^(?:আল|al)[\s-]*/iu,'')
  .replace(/[ًٌٍَُِّْٰـ]/g,'')
  .replace(/ফাতেহা/g,'ফাতিহা')
  .replace(/[^A-Za-z০-৯ঀ-৿؀-ۿ]/g,'');
}
async function loadStoredSurahForQuestion(message,env){
 const target=extractRequestedSurahName(message);
 if(!target)return {ok:false,reason:'SURAH_NAME_NOT_RECOGNIZED'};
 const indexResponse=await handleResearchApi(new Request('https://research.local/api/v1/surahs?limit=114',{method:'GET'}),env);
 if(!indexResponse?.ok)return {ok:false,reason:'SURAH_INDEX_UNAVAILABLE',target};
 const index=await indexResponse.json();
 const needle=normalizeStoredSurahName(target);
 const rows=Array.isArray(index?.results)?index.results:[];
 const aliasNumber=/^(?:(?:আল|al)[- ]?)?(?:ফাতিহা|ফাতেহা|fatiha|fatihah|fateha)$/iu.test(target)?1:
  /^(?:নাস|আননাস|আন[- ]নাস|nas|annas|an-nas|الناس)$/iu.test(target)?114:
  /^(?:বাকারা|বাকারাহ|baqarah|albaqarah)$/iu.test(target)?2:null;
 const match=rows.find(row=>{
  const names=[row.name_bn,row.name_transliteration,row.name_ar].filter(Boolean).map(normalizeStoredSurahName);
  return names.some(name=>name===needle||name.includes(needle)||needle.includes(name));
 }) || (aliasNumber?rows.find(row=>Number(row.surah_number)===aliasNumber):null);
 if(!match)return {ok:false,reason:'SURAH_RECORD_NOT_FOUND',target};
 const response=await handleResearchApi(new Request('https://research.local/api/v1/surah/'+Number(match.surah_number),{method:'GET'}),env);
 if(!response?.ok)return {ok:false,reason:'SURAH_TEXT_RECORD_NOT_FOUND',target,surah_number:match.surah_number};
 const surah=await response.json();
 return {ok:true,target,surah};
}
function verifiedSurahAyahs(surah){
 const ayahs=Array.isArray(surah?.ayahs)?[...surah.ayahs].sort((a,b)=>Number(a.ayah_number)-Number(b.ayah_number)):[];
 const expected=Number(surah?.ayah_count||ayahs.length);
 if(!expected||ayahs.length!==expected||ayahs.some((a,i)=>Number(a.ayah_number)!==i+1||a.text_status!=='VERIFIED'||!String(a.arabic_text||'').trim()))return null;
 return ayahs;
}
function projectOnlyRefusal(message,reason,origin,mode='general'){
 const requested=extractRequestedSurahName(message)||'এই সূরা';
 const answer=reason==='SURAH_RECORD_NOT_FOUND'||reason==='SURAH_TEXT_RECORD_NOT_FOUND'
  ? requested+'-এর প্রয়োজনীয় রেকর্ড প্রকল্পের ডেটাবেজে পাওয়া যায়নি। তাই বাইরের তথ্য দিয়ে উত্তর তৈরি করা হয়নি।'
  : 'প্রকল্পের ডেটাবেজে এই প্রশ্নের জন্য প্রয়োজনীয় সম্পূর্ণ ও যাচাইকৃত রেকর্ড পাওয়া যায়নি। তাই অনুমান করে উত্তর দেওয়া হয়নি।';
 return json({answer,mode,language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason,external_fallback:false}},200,origin);
}
async function loadStoredAiAyahs(surah,env){
 const source=Array.isArray(surah?.ayahs)?surah.ayahs:[];
 const out=[];
 for(const ayah of source){
  const response=await handleResearchApi(new Request('https://research.local/api/v1/ai-research/'+Number(surah.surah_number)+'/'+Number(ayah.ayah_number),{method:'GET'}),env);
  if(!response?.ok)return null;
  const item=await response.json();
  if(item?.status!=='AI_RESEARCH_PROVISIONAL'||item?.ayah_id!==ayah.ayah_id||item?.arabic_text!==ayah.arabic_text)return null;
  out.push(item);
 }
 return out;
}
async function storedDatabaseQuestionResponse(message,mode,origin,env){
 const query=classifyStoredQuestion(message);
 if(!query.surah_name_query||query.intent==='AYAH_LOOKUP')return null;
 const loaded=await loadStoredSurahForQuestion(message,env);
 if(!loaded.ok)return projectOnlyRefusal(message,loaded.reason,origin,mode);
 const surah=loaded.surah;
 const ayahs=verifiedSurahAyahs(surah);
 if(!ayahs)return projectOnlyRefusal(message,'INCOMPLETE_OR_UNVERIFIED_SURAH_TEXT',origin,mode);
 const name=surah.name_bn||surah.name_transliteration||loaded.target;
 let answer='',analysis=null,recordStatus='STORED_DATASET_ANALYTICS';
 if(query.intent==='SURAH_OVERVIEW'){
  recordStatus='VERIFIED_STORED_TEXT';
  answer=renderStoredSurahOverview(surah,ayahs);
 }else if(query.intent==='AYAH_COUNT'){
  const result=analyzeStoredSurahAyahCount(surah);if(!result.ok)return projectOnlyRefusal(message,result.reason,origin,mode);
  answer=name+'-এ মোট '+result.count+'টি আয়াত আছে।\n\nউৎস: প্রকল্পের সংরক্ষিত ধারাবাহিক VERIFIED আয়াত-রেকর্ড।';
  analysis={metric:result.metric,count:result.count,method:result.method,dataset_version:result.dataset_version};
 }else if(query.intent==='WORD_COUNT'){
  const result=analyzeStoredSurahWordCount(surah);if(!result.ok)return projectOnlyRefusal(message,result.reason,origin,mode);
  answer=renderStoredSurahWordCount({...result,surah_name:name});
  analysis={metric:'orthographic_word_count',count:result.word_count,word_count:result.word_count,ayah_count:result.ayah_count,method:result.counting_method,per_ayah:result.per_ayah,dataset_version:result.dataset_version};
 }else if(query.intent==='ARABIC_LETTER_COUNT'){
  const result=analyzeStoredSurahArabicLetters(surah);if(!result.ok)return projectOnlyRefusal(message,result.reason,origin,mode);
  answer=name+'-এর আরবি পাঠে মোট '+result.count+'টি আরবি অক্ষর পাওয়া গেছে।\n\nআয়াতভিত্তিক সংখ্যা: '+result.per_ayah.map(x=>'আয়াত '+x.ayah_number+': '+x.count).join(' | ')+'।\n\nগণনার নিয়ম: '+result.method+'\nডেটাসেট: '+(result.dataset_version||'সংস্করণ উল্লেখ নেই');
  analysis={metric:result.metric,count:result.count,method:result.method,per_ayah:result.per_ayah,dataset_version:result.dataset_version};
 }else if(['WORD_TABLE','WORD_CONCORDANCE','SORTED_WORDS'].includes(query.intent)){
  const aiAyahs=await loadStoredAiAyahs(surah,env);if(!aiAyahs)return projectOnlyRefusal(message,'AI_WORD_RECORDS_INCOMPLETE',origin,mode);
  const tokens=analyzeStoredSurahWordTokens(aiAyahs);if(!tokens.ok)return projectOnlyRefusal(message,tokens.reason,origin,mode);
  recordStatus='AI_RESEARCH_PROVISIONAL';
  const cell=v=>String(v||'—').replace(/\|/g,'\\|').replace(/[\r\n]/g,' ');
  const table=(headers,rows)=>['| '+headers.join(' | ')+' |','| '+headers.map(()=> '---').join(' | ')+' |',...rows.map(row=>'| '+row.map(cell).join(' | ')+' |')].join('\n');
  if(query.intent==='WORD_CONCORDANCE'){
   const result=buildStoredWordConcordance(tokens);
   if(!result.ok||(!result.groups.length&&!result.lemma_groups.length))return projectOnlyRefusal(message,'NO_REPEATED_WORDS_IN_STORED_AI_RECORD',origin,mode);
   const sections=[];
   if(result.groups.length)sections.push('#### একই লিখিত শব্দ\n'+table(['শব্দ','কতবার','যে আয়াত ও অবস্থানে আছে'],result.groups.map(g=>[g.word,String(g.occurrences.length),g.occurrences.map(o=>'আয়াত '+o.ayah_number+', শব্দ '+o.position).join('; ')])));
   if(result.lemma_groups.length)sections.push('#### একই lemma-তে থাকা শব্দরূপ\n'+table(['Lemma','সংরক্ষিত শব্দরূপ','কতবার','অবস্থান'],result.lemma_groups.map(g=>[g.lemma,g.forms.join(' / '),String(g.occurrences.length),g.occurrences.map(o=>'আয়াত '+o.ayah_number+', শব্দ '+o.position).join('; ')])));
   answer=name+' — পুনরাবৃত্ত ও সম্পর্কিত শব্দ\n\n'+sections.join('\n\n')+'\n\nমিলের নিয়ম: '+result.method+'\nঅবস্থা: AI_RESEARCH_PROVISIONAL';
   analysis={metric:'repeated_surface_and_lemma_words',unique_word_count:result.unique_word_count,repeated_word_types:result.repeated_word_types,repeated_lemma_types:result.repeated_lemma_types,groups:result.groups,lemma_groups:result.lemma_groups};
  }else{
   const alphabetical=/(?:বর্ণানুক্রম|alphabetical)/u.test(message);
   const sorted=[...tokens.tokens].sort((a,b)=>alphabetical?a.arabic.localeCompare(b.arabic,'ar'):a.ayah_number-b.ayah_number||a.position-b.position);
   answer=name+' — শব্দভিত্তিক ধারাবাহিক তালিকা\n\n'+table(['ক্রম','আয়াত','আরবি শব্দ','মূল শব্দ','ধাতু','বাংলা অর্থ'],sorted.map((t,i)=>[String(i+1),'আয়াত '+t.ayah_number,t.arabic,t.lemma||'রেকর্ডে নেই',t.root_candidates.join(' / ')||'রেকর্ডে নেই',t.gloss_bn||'রেকর্ডে নেই']))+'\n\nউৎস: প্রকল্পের সংরক্ষিত AI গবেষণা-রেকর্ড। অবস্থা: AI_RESEARCH_PROVISIONAL; অনুপস্থিত ঘর অনুমান করে পূরণ করা হয়নি।';
   analysis={metric:'stored_word_sequence',token_count:tokens.count,status:tokens.status};
  }
 }else{
  return null;
 }
 const provider=recordStatus==='AI_RESEARCH_PROVISIONAL'?'project-ai-research-record':'project-database-analysis';
 const knowledgeGate={allowed:true,reason:'ANSWER_DERIVED_ONLY_FROM_STORED_PROJECT_RECORDS',external_fallback:false,evidence_refs:[surah.source_file||'project-database',surah.dataset_version].filter(Boolean)};
 const selfQuestions=generateSelfQuestions({intent:query.intent,surahName:name,scope:'SURAH'});
 const selfEvaluation=evaluateStoredResearchOutcome({answer,answerFormat:recordStatus,provider,knowledgeGate,researchContextUsed:true,recordStatus,sourceFile:surah.source_file||null,datasetVersion:surah.dataset_version||null,modelAnswerBlocked:true});
 const learningRegistry=await recordLearningObservation(env,{intent:query.intent,scope:'SURAH',datasetVersion:surah.dataset_version||null,questions:selfQuestions,evaluation:selfEvaluation});
 if(!selfEvaluation.passed)return projectOnlyRefusal(message,'SELF_EVALUATION_POLICY_CHECK_FAILED',origin,mode);
 // Self-generated follow-up questions remain in structured learning metadata only.
 // Never append them to the user's answer: a bare Surah overview must stay a plain reading.
 return json({answer,mode,language:'bn',provider,answer_format:recordStatus,model_answer_blocked:true,knowledge_gate:knowledgeGate,research_context_used:true,research_context_ref:String(surah.surah_number)+':0',analysis,self_learning:{engine_version:selfEvaluation.engine_version,evaluation:selfEvaluation,generated_questions:selfQuestions,registry:learningRegistry,learning_boundary:'শুধু প্রশ্নের intent-এর সামষ্টিক গণনা ও প্রশ্ন-টেমপ্লেট শেখা হয়; raw user question, Quran text বা research claim সংরক্ষণ/পরিবর্তন করা হয় না।'}},200,origin);
}

async function directGemini(request,env,origin){
 if(request.method!=='POST'||!env.GEMINI_API_KEY)return null;let body;try{body=await request.clone().json();}catch{return null;}
 const message=String(body?.message||'').trim();if(!message)return null;
 const mode=String(body?.mode||'general');
 if(mode==='voice')return null;
 const routing=classifyResearchQuery(message);
 const research=await getResearchContext(message,env);
 let projectContext='';
 try{projectContext=await loadProjectContext();}catch{projectContext='';}
 const loadedMemory=await loadResearchMemory(message);
 const approvedMemoryRecords=approvedMemoryRecordsForMessage(loadedMemory.records||[],message,research.reference_detected?research.ref:null);
 const memory={...loadedMemory,records:approvedMemoryRecords,used:approvedMemoryRecords.length>0,
   context:approvedMemoryRecords.length?JSON.stringify({memory_type:'APPROVED_READ_ONLY_RESEARCH_MEMORY',records:approvedMemoryRecords},null,2).slice(0,16000):''};
 const lexicon=await loadResearchCenterLexicon(message);
 const brain=buildBrainPrompt(message,research.context);
 if(research.reference_detected&&!research.used){
   return json({answer:'এই আয়াতের জন্য প্রকল্পের Research API থেকে যাচাইযোগ্য গবেষণা-রেকর্ড পাওয়া যায়নি। তাই আমি সাধারণ তাফসির বা অনুমান দিয়ে প্রকল্পের তথ্যের বিকল্প উত্তর দিচ্ছি না। আগে Research API সংযোগ/ডেটা যাচাই করতে হবে।',mode,language:'bn',provider:'research-api',brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,intent:brain.type,research_routing:routing,research_context_used:false,research_reference_detected:true,research_context_ref:formatResearchContextReference(research.ref),research_memory_used:memory.used},200,origin);
 }
 const provenanceInstruction=`\n\nগবেষণা-উৎস ও গবেষণা-মেমরি ব্যবহারের বাধ্যতামূলক নিয়ম:\n- যদি PROJECT_MASTER_DATASET context দেওয়া থাকে, প্রতিটি গবেষণা-দাবির পাশে প্রকল্পের সুনির্দিষ্ট উৎস দাও।\n- উৎসের ন্যূনতম পরিচয়: source_file, dataset_version, ayah_id; শব্দ-স্তরে token_id থাকলে সেটিও দাও।\n- কোন তথ্য VERIFIED/ESTABLISHED/DISPUTED/PENDING তা রেকর্ডের status অনুযায়ী বলো।\n- প্রকল্পের রেকর্ডে কোনো তথ্য না থাকলে ঠিক এই অর্থে বলো: “প্রকল্পের ডেটায় নেই”। নিজের সাধারণ জ্ঞান দিয়ে অনুপস্থিত তথ্য পূরণ করবে না।\n- evidence_records থাকলে সেগুলোকে বাহ্যিক reference হিসেবে আলাদা দেখাও; বাহ্যিক উৎসকে নিজস্ব verified data বানিও না।
- ai_research field থাকলে সেটি একই আয়াতের পূর্ববর্তী AI_RESEARCH_PROVISIONAL খসড়া; master VERIFIED data নয়। সেটিকে context হিসেবে ব্যবহার করতে পারো, কিন্তু স্বাধীনভাবে ভাষাগত যুক্তি পরীক্ষা করবে এবং ভুল/অনিশ্চয়তা থাকলে সংশোধন করবে।\n- source_file বা record না থাকলে কোনো কাল্পনিক ফাইল/রেকর্ড/লাইন নম্বর তৈরি করবে না।\n- READ_ONLY_VERSIONED_RESEARCH_MEMORY context থাকলে সেটিকে পূর্ববর্তী গবেষণার context হিসেবে ব্যবহার করো; record_id, version, status, scope ও source_refs স্পষ্ট রাখো।\n- পুরোনো record-কে নতুন ফল বলে উপস্থাপন করবে না। SUPERSEDED/PENDING_REVIEW/DISPUTED record-এর status গোপন করবে না।\n- AI নিজে থেকে GitHub research record লিখেছে বা VERIFIED করেছে—এমন দাবি করবে না। নতুন গবেষণা-ফল সংরক্ষণের প্রয়োজন হলে সংরক্ষণযোগ্য record প্রস্তাব করবে।`;
 const aiResearchAllowed=Boolean(research.reference_detected&&research.used&&research.provenance?.text_status==='VERIFIED'&&(/(?:অনুবাদ|তরজমা|অর্থ|মানে|ব্যাখ্যা|বিশ্লেষণ|শব্দ|root|রুট|ধাতু|ব্যাকরণ|morphology|সর্ফ|গবেষণা|প্রমাণ|উৎস)/i.test(message)));
 if(aiResearchAllowed&&research.provenance?.ai_research_record_id){
   const storedAnswer=buildStoredAiResearchAnswer(research);
   if(storedAnswer)return json({answer:storedAnswer,mode,language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:true,reason:'AI_RESEARCH_ALLOWED_PROVISIONAL',evidence_refs:[research.provenance.source_file||'data/fatiha-master-v1.json',research.provenance.ai_research_record_id]},research_context_used:true,research_reference_detected:true,research_context_ref:formatResearchContextReference(research.ref),research_provenance:research.provenance,research_record_proposal:{record_type:'AI_RESEARCH',status:'AI_RESEARCH_PROVISIONAL',persisted:false,record_id:research.provenance.ai_research_record_id,source_file:research.provenance.source_file}});
 }
 const evidenceStrings=extractApprovedEvidenceStrings({research,memory,message});
 if(!aiResearchAllowed&&!evidenceStrings.length){
   return json({answer:projectKnowledgeRefusal('NO_APPROVED_PROJECT_EVIDENCE'),mode,language:'bn',provider:'project-knowledge-gate',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'EMPTY_APPROVED_EVIDENCE_CONTEXT',evidence_refs:[]}},200,origin);
 }
 const quoteOnlyInstruction='প্রশ্নের উদ্দেশ্য বুঝে প্রকল্পের অনুমোদিত রেকর্ডগুলো মিলিয়ে সহজ বাংলায় ব্যাখ্যা তৈরি করো। কেবল PROJECT MASTER DATASET এবং VERIFIED, scope-matched project memory-তে থাকা তথ্য ব্যবহার করবে; নিজের প্রশিক্ষণ-স্মৃতি, সাধারণ জ্ঞান, বাইরের উৎস, অনুমান বা অপ্রদত্ত তথ্য ব্যবহার করবে না। কেবল প্রকল্পের রেকর্ডে থাকা তথ্য দিয়ে উত্তর দেওয়া সম্ভব না হলে status=INSUFFICIENT_PROJECT_EVIDENCE দেবে এবং কোন তথ্য/রেকর্ড অনুপস্থিত তা বলবে। উত্তর JSON হবে: {"answer":"...","evidence_quotes":["প্রকল্পের রেকর্ড থেকে হুবহু উদ্ধৃতি"],"status":"AI_GENERATED_FROM_PROJECT_RECORDS"}। প্রতিটি গুরুত্বপূর্ণ তথ্যের জন্য অন্তত একটি হুবহু evidence quote দেবে; quote-গুলো অবশ্যই সরবরাহ করা project evidence-এর exact substring হবে। status কেবল AI_GENERATED_FROM_PROJECT_RECORDS অথবা INSUFFICIENT_PROJECT_EVIDENCE। আরবি মূল পাঠ/আয়াত নিজে থেকে পুনর্লিখবে না; দরকার হলে হুবহু সংরক্ষিত পাঠ উদ্ধৃত করবে। JSON-এর বাইরে কিছু লিখবে না।';
 const aiResearchInstruction='তুমি এখন AI_RESEARCH মোডে কাজ করবে। context-এ একই আয়াতের ai_research থাকলে সেটি পূর্ববর্তী AI-উৎপন্ন provisional গবেষণা; master VERIFIED তথ্য নয়। সেটিকে সমালোচনামূলকভাবে পরীক্ষা করে প্রয়োজনমতো সংশোধন করবে, অন্ধভাবে অনুলিপি করবে না। কেবল আরবি ভাষাতাত্ত্বিক বিশ্লেষণ করবে: শব্দবিভাগ, সম্ভাব্য lemma/root, morphology, i\u2018rab/grammar, বাক্যগঠন, আক্ষরিক অর্থ ও বাংলা অনুবাদ-প্রস্তাব। কোনো আকিদা, মাজহাব, ধর্মীয় মতবাদ, তাফসিরি মত বা মতাদর্শ গ্রহণ/প্রাধান্য দেবে না। প্রতিটি অনিশ্চিত বা বিতর্কিত বিশ্লেষণ স্পষ্টভাবে চিহ্নিত করবে; confidence দেবে; অনুমানকে প্রতিষ্ঠিত তথ্য বলবে না। কেবল প্রকল্পের দেওয়া আরবি পাঠকে আয়াতের পাঠ হিসেবে ধরবে; পাঠের বাইরে নতুন আয়াত/শব্দ যোগ করবে না। উত্তর বাংলায় একটি JSON object: {"answer":"সম্পূর্ণ গবেষণা","uncertainties":["অনিশ্চয়তা"],"status":"AI_RESEARCH_PROVISIONAL"}। AI_RESEARCH-কে VERIFIED বলবে না।';
 const outputInstruction=aiResearchAllowed?aiResearchInstruction:quoteOnlyInstruction;
 const prompt=brain.prompt+'\n\nফ্রন্টএন্ডের মোড: '+mode+'\n\nপ্রকল্পের file-based context (নীতি/স্থাপত্য; এটি নিজে উত্তর-প্রমাণ নয়):\n'+projectContext+'\n\nপ্রকল্পের read-only research record ও provenance:\n'+research.context+'\n\nপূর্ববর্তী versioned research memory (read-only):\n'+memory.context+'\n\nResearch Center lexicon context (read-only; provisional only):\n'+lexicon.context+provenanceInstruction+'\n\nLEXICON SAFETY: প্রতিটি অভিধান রেকর্ডের status হুবহু বজায় রাখবে। PROPOSED/PILOT_PROPOSALS-কে VERIFIED বা চূড়ান্ত বলবে না। একই root থাকা মানেই সমার্থক শব্দ নয়; Bengali gloss-এর relation_class/ধরন না দেখে exact synonym দাবি করবে না.\n\n'+outputInstruction;
 const systemInstruction=BRAIN_SYSTEM+'\n\n'+RESEARCH_OUTPUT_STYLE+'\n\n'+outputInstruction;
 const teamContext=[brain.prompt,'PROJECT FILE CONTEXT:\\n'+projectContext,'VERIFIED RESEARCH RECORD AND SOURCE CONTEXT:\\n'+research.context,'READ-ONLY APPROVED MEMORY:\\n'+memory.context,'PROVISIONAL LEXICON CONTEXT:\\n'+lexicon.context,provenanceInstruction].join('\\n\\n');
 if(aiResearchAllowed&&env.QRC_TEAM_RUNTIME_ENABLED==='true'){
   const team=await executeResearchTeam({
     message,routing,context:teamContext,
     runModel:async(rolePrompt,task,signal)=>{
       const model=env.GEMINI_MODEL||'gemini-3.6-flash';
       const roleSystem='You are an isolated specialist in the Al-Quran Research Center. Return plain Bengali text, not JSON. Use only the supplied project context. Conduct linguistic analysis only; do not privilege any creed, sect, school, or ideology. Never invent Quran text, citations, source identifiers, corpus counts, or verification. Separate observations from hypotheses and state uncertainty. Every result is AI-generated and provisional; never claim human verification.';
       const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
         method:'POST',signal,
         headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
         body:JSON.stringify({systemInstruction:{parts:[{text:roleSystem}]},contents:[{role:'user',parts:[{text:rolePrompt}]}],generationConfig:{maxOutputTokens:4096,temperature:0}})
       });
       if(!response.ok)throw new Error('GEMINI_HTTP_'+response.status);
       const data=await response.json();
       const output=data?.candidates?.[0]?.content?.parts?.map(part=>part?.text||'').join('').trim();
       if(!output)throw new Error('GEMINI_EMPTY_ROLE_OUTPUT');
       return output;
     }
   });
   if(team.runtime_status!=='EVALUATED_PROVISIONAL'||!team.final_answer){
     return json({answer:'Research Center-এর স্বাধীন মূল্যায়ন সম্পন্ন হয়নি; তাই অসম্পূর্ণ ফল প্রকাশ করা হয়নি। পরে আবার চেষ্টা করুন।',mode,language:'bn',provider:'al-quran-research-center',answer_format:'AI_RESEARCH_PROVISIONAL',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'RESEARCH_CENTER_EVALUATION_INCOMPLETE',external_fallback:false},research_center:{status:team.runtime_status,execution_report:team.execution_report,plan:team.plan,role_results:team.role_results}},503,origin);
   }
   return json({answer:team.final_answer,mode,language:'bn',provider:'al-quran-research-center-eight-role-runtime',answer_format:'AI_RESEARCH_PROVISIONAL',model_answer_blocked:true,knowledge_gate:{allowed:true,reason:'VERIFIED_PROJECT_TEXT_WITH_AI_LINGUISTIC_RESEARCH',external_fallback:false,evidence_refs:[research.provenance?.source_file||'project-database',research.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_reference_detected:true,research_context_ref:formatResearchContextReference(research.ref),research_provenance:research.provenance,research_center:{status:team.runtime_status,team_id:team.plan.team_id,orchestrator_version:team.plan.orchestrator_version,execution_report:team.execution_report,plan:team.plan,role_results:team.role_results,curator_proposal:{persisted:false,status:'AI_RESEARCH_PROVISIONAL',proposal:team.curator_proposal}},research_record_proposal:{record_type:'AI_RESEARCH',status:'AI_RESEARCH_PROVISIONAL',persisted:false,scope:{ayah_id:research.provenance?.ayah_id||null},source_file:research.provenance?.source_file||null,dataset_version:research.provenance?.dataset_version||null,question:message,findings:[{text:team.final_answer,status:'AI_RESEARCH_PROVISIONAL'}],uncertainties:team.role_results.flatMap(role=>role.uncertainties||[]),save_policy:'AI_RESEARCH_MUST_REMAIN_SEPARATE_FROM_VERIFIED_MASTER'}},200,origin);
 }
 const models=[env.GEMINI_MODEL||'gemini-2.5-flash','gemini-2.5-flash-lite'].filter((v,i,a)=>a.indexOf(v)===i);
 let outputRejected=false;
 for(const model of models){try{
   const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:systemInstruction}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:4096,temperature:0,responseMimeType:'application/json'}})});
   if(!r.ok)continue;
   const data=await r.json();
   const rawAnswer=data?.candidates?.[0]?.content?.parts?.map(p=>p?.text||'').join('').trim();
   if(!rawAnswer)continue;
   let answer,recordProposal,answerFormat,gateReason;
   if(aiResearchAllowed){
     let parsed;try{parsed=JSON.parse(rawAnswer);}catch{outputRejected=true;continue;}
     if(!parsed||typeof parsed.answer!=='string'||!parsed.answer.trim()||parsed.status!=='AI_RESEARCH_PROVISIONAL'||!Array.isArray(parsed.uncertainties)){outputRejected=true;continue;}
     answer=parsed.answer.trim();
     answerFormat='AI_RESEARCH_PROVISIONAL';
     gateReason='AI_RESEARCH_ALLOWED_PROVISIONAL';
     recordProposal={record_type:'AI_RESEARCH',status:'AI_RESEARCH_PROVISIONAL',persisted:false,scope:{ayah_id:research.provenance?.ayah_id||null},source_file:research.provenance?.source_file||null,dataset_version:research.provenance?.dataset_version||null,question:message,findings:[{text:answer,status:'AI_RESEARCH_PROVISIONAL'}],uncertainties:parsed.uncertainties,created_at:new Date().toISOString(),save_policy:'AI_RESEARCH_MUST_REMAIN_SEPARATE_FROM_VERIFIED_MASTER'};
   }else{
     const validated=validateGroundedAnswer(rawAnswer,evidenceStrings);
     if(!validated.ok){outputRejected=true;continue;}
     if(validated.status==='INSUFFICIENT_PROJECT_EVIDENCE'){
       return json({answer:validated.answer,mode,language:'bn',provider:'project-knowledge-gate',answer_format:'INSUFFICIENT_PROJECT_EVIDENCE',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'INSUFFICIENT_MATCHING_PROJECT_RECORDS',evidence_refs:[]}},200,origin);
     }
     answer=validated.answer+'\n\nপ্রকল্পের সংরক্ষিত প্রমাণ:\n'+validated.evidence_quotes.map((quote,index)=>(index+1)+'. “'+quote+'”').join('\n');
     answerFormat='AI_GENERATED_FROM_PROJECT_RECORDS';
     gateReason='GROUNDED_PROJECT_EVIDENCE';
     recordProposal=buildResearchRecordProposal({message,answer,researchProvenance:research.provenance,memoryRecords:memory.records});
   }
   return json({answer,mode,language:'bn',provider:model,answer_format:answerFormat,knowledge_gate:{allowed:true,reason:gateReason,evidence_refs:[...(research.provenance?.source_file?[research.provenance.source_file]:[]),...memory.records.filter(r=>r.status==='VERIFIED').map(r=>r.record_id)]},brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,intent:brain.type,research_routing:routing,research_context_used:research.used,research_reference_detected:research.reference_detected,research_context_ref:research.ref?String(research.ref[0])+':'+String(research.ref[1]):null,research_memory_used:memory.used,research_center_lexicon_used:lexicon.used,research_center_lexicon_status:lexicon.status,research_center_lexicon_entry_ids:lexicon.entry_ids,research_memory_records:memory.records.map(r=>({record_id:r.record_id,version:r.version,status:r.status,ayah_id:r.scope?.ayah_id||null})),project_context_loaded:Boolean(projectContext),research_provenance:research.provenance,research_record_proposal:recordProposal},200,origin);
 }catch{}}
 if(outputRejected){
   return json({answer:'AI-এর তৈরি উত্তরটি প্রকল্পের সংরক্ষিত প্রমাণের সঙ্গে মেলানো যায়নি। তাই সেটি প্রকাশ করা হয়নি।',mode,language:'bn',provider:'project-knowledge-gate',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'OUTPUT_NOT_VERIFIABLE',evidence_refs:[]}},200,origin);
 }
 return null;
}

export default {async fetch(request,env,ctx){const origin=request.headers.get('Origin')||'';
  // Defense in depth: remove the optional "quran" project label even if a request
  // reaches this entrypoint without passing through the outer CORS wrapper.
  // Live deployment checks cover bare keyword routing and all seven Fatiha ayahs.
  if(request.method==='POST'){
    let taggedBody=null;try{taggedBody=await request.clone().json();}catch{}
    if(typeof taggedBody?.message==='string'){
      const taggedMessage=taggedBody.message.normalize('NFKC').trim();
      const tag=/^(?:qur['’]an|quran|al[-\\s]?quran|কুরআন|আল[-\\s]?কুরআন)(?=$|[\\s:：\\-–—|]|[\\u0980-\\u09ff\\u0600-\\u06ff])(?:[\\s:：\\-–—|]*)/i;
      const taggedMatch=taggedMessage.match(tag);
      if(taggedMatch){
        const remainder=taggedMessage.slice(taggedMatch[0].length).trim();
        if(!remainder)return json({answer:'কুরআন বিষয়ে ভাষাভিত্তিক গবেষণা করতে প্রস্তুত। কোন সূরা ও আয়াত নিয়ে কাজ করব? উদাহরণ: “সূরা ফাতিহা ১:২-এর শব্দ, ধাতু, রূপতত্ত্ব ও ব্যাকরণ বিশ্লেষণ করুন।”',mode:String(taggedBody.mode||'general'),language:'bn',provider:'research-request-router',next_step:'SPECIFY_SURAH_AND_AYAH',model_answer_blocked:false},200,origin);
        const headers=new Headers(request.headers);headers.delete('content-length');
        request=new Request(request.url,{method:'POST',headers,body:JSON.stringify({...taggedBody,message:remainder})});
      }
    }
  }const privateResearch=await handlePrivateResearch(request,env);if(privateResearch)return privateResearch;const rp=await readerProxy(request,env);if(rp)return rp;const d=await diagnostic(request,env);if(d)return d;if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':ALLOWED_ORIGINS.includes(origin)?origin:ALLOWED_ORIGINS[0],'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Content-Type':'application/json; charset=utf-8','Vary':'Origin'}});const research=await handleResearchApi(request,env);if(research)return research;
  // Project-governance questions are answered from the controlling policy before Qur'an-evidence gates.
  if(request.method==='POST'){
    let governanceBody=null;try{governanceBody=await request.clone().json();}catch{}
    const governanceMessage=String(governanceBody?.message||'').trim();
    const governanceAnswer=projectGovernanceAnswer(governanceMessage);
    if(governanceAnswer)return json({answer:governanceAnswer,mode:String(governanceBody?.mode||'general'),language:'bn',provider:'project-governance-policy',governance_policy:'AI_INSTRUCTIONS.md',governance_policy_version:'FINAL-LANGUAGE-FIRST-2026-12-31',model_answer_blocked:false},200,origin);
  }
  // STRICT PROJECT-ONLY ANSWER BOUNDARY: understand the request, but never let a model
  // supply Quran facts. All Quran-domain answers must be rendered from stored project records.
  if(request.method==='POST'){
    let projectOnlyBody=null;try{projectOnlyBody=await request.clone().json();}catch{}
    const projectOnlyMessage=String(projectOnlyBody?.message||'').trim();
    const isQuranDomain=/(?:কুরআন|কোরআন|qur['’]?an|সূরা|সুরা|আয়াত|আয়াত|ayat|verse|আরবি পাঠ|arabic text|তিলাওয়াত|ফাত(?:ি|ে)হা|নাস|বাকারা|fatiha|fatihah|fateha|baqarah|an-nas|\u0627\u0644\u0641\u0627\u062a\u062d\u0629|\u0627\u0644\u0646\u0627\u0633|[\u0600-\u06FF])/i.test(projectOnlyMessage);
    // Route whole-Surah Fatiha translation requests before the generic project-only
    // research renderer. This keeps short wording such as "ফাতেহার বাংলা"
    // on the exact stored translation path even when no explicit "অনুবাদ" token appears.
    if(isQuranDomain){
      const earlyIntent=classifyStoredQuestion(projectOnlyMessage);
      if(earlyIntent.intent==='TRANSLATION'&&earlyIntent.ayah_number===null&&
         /(?:(?:সূরা|সুরা)\s*)?(?:আল[-\s]?)?ফাত(?:ি|ে)হা/i.test(projectOnlyMessage)){
        let translationSurah=null;
        try{
          const surahResponse=await handleResearchApi(new Request('https://research.local/api/v1/surah/1',{method:'GET'}),env);
          if(surahResponse?.ok)translationSurah=await surahResponse.json();
        }catch{}
        const verifiedTranslationAyahs=verifiedSurahAyahs(translationSurah);
        const storedTranslationAyahs=verifiedTranslationAyahs?await loadStoredAiAyahs(translationSurah,env):null;
        if(!verifiedTranslationAyahs||verifiedTranslationAyahs.length!==7||!storedTranslationAyahs||storedTranslationAyahs.length!==7||
           storedTranslationAyahs.some((item,index)=>Number(item.ayah_number)!==index+1||
             item.status!=='AI_RESEARCH_PROVISIONAL'||item.arabic_text!==verifiedTranslationAyahs[index].arabic_text||
             item.translation_status!=='AI_RESEARCH_PROVISIONAL'||!String(item.proposed_translation_bn||'').trim())){
          return json({answer:'সূরা ফাতিহার সম্পূর্ণ সংরক্ষিত বাংলা অনুবাদের জন্য সাতটি VERIFIED আয়াত ও সাতটি মিলযুক্ত AI অনুবাদ-রেকর্ড পাওয়া যায়নি। তাই অসম্পূর্ণ বা বাইরের তথ্য দিয়ে অনুবাদ তৈরি করা হয়নি।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-only',model_answer_blocked:true,answer_format:'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY',knowledge_gate:{allowed:false,reason:'INCOMPLETE_STORED_TRANSLATION_RECORDS',external_fallback:false}},200,origin);
        }
        const translationLines=['সূরা আল-ফাতিহা — প্রকল্পে সংরক্ষিত বাংলা অনুবাদ','অবস্থা: AI_RESEARCH_PROVISIONAL — প্রাথমিক AI গবেষণা; মানব-যাচাইকৃত নয়।'];
        for(const item of storedTranslationAyahs){
          translationLines.push('আয়াত '+item.ayah_number);
          translationLines.push(item.arabic_text);
          translationLines.push('বাংলা অনুবাদ: '+item.proposed_translation_bn);
        }
        translationLines.push('উৎস: প্রকল্পের ডেটাবেজ ('+(translationSurah.dataset_version||'সংস্করণ উল্লেখ নেই')+'); AI গবেষণা রেকর্ড: '+(storedTranslationAyahs[0].record_id||'AI_RESEARCH_PROVISIONAL')+'।');
        const storedTranslation=translationLines.join('\n\n');
        return json({answer:storedTranslation,mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY',model_answer_blocked:true,knowledge_gate:{allowed:true,reason:'EXACT_STORED_SURAH_TRANSLATIONS_ONLY',external_fallback:false,evidence_refs:[translationSurah.source_file||'project-database',storedTranslationAyahs[0].record_id||'AI_RESEARCH_PROVISIONAL'].filter(Boolean)},research_context_used:true,research_context_ref:'1:0',research_provenance:{text_status:'VERIFIED',ai_research_status:'AI_RESEARCH_PROVISIONAL',dataset_version:translationSurah.dataset_version||null}},200,origin);
      }
    }
    if(isQuranDomain&&!isFullFatihaReadingRequest(projectOnlyMessage)){
      const questionIntent=classifyStoredQuestion(projectOnlyMessage);
      if(questionIntent.surah_name_query&&questionIntent.intent!=='AYAH_LOOKUP'){
        const intelligentResponse=await storedDatabaseQuestionResponse(projectOnlyMessage,String(projectOnlyBody?.mode||'general'),origin,env);
        if(intelligentResponse)return intelligentResponse;
      }
      // Whole-Surah aggregate questions are answered by deterministic analysis of
      // the complete VERIFIED Arabic text already stored in the project database.
      if(isSurahAggregateQuestion(projectOnlyMessage)){
        let surahData=null;
        try{
          const response=await handleResearchApi(new Request('https://research.local/api/v1/surah/1',{method:'GET'}),env);
          if(response?.ok)surahData=await response.json();
        }catch{}
        if(!surahData||!Array.isArray(surahData.ayahs)||surahData.ayahs.length!==7){
          return json({answer:'সূরা ফাতিহার সম্পূর্ণ সাতটি আয়াতের সংরক্ষিত রেকর্ড পাওয়া যায়নি। তাই শব্দসংখ্যা গণনা করা হয়নি।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-analysis',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'INCOMPLETE_SURAH_DATASET',external_fallback:false}},200,origin);
        }
        const metrics=analyzeStoredSurahWordCount({...surahData,ayah_count:7,name_bn:'সূরা আল-ফাতিহা'});
        if(!metrics.ok){
          return json({answer:'সূরা ফাতিহার সব আয়াতের VERIFIED আরবি পাঠ নিশ্চিত করা যায়নি। তাই অসম্পূর্ণ তথ্য থেকে শব্দসংখ্যা দেওয়া হচ্ছে না।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-analysis',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:metrics.reason,external_fallback:false}},200,origin);
        }
        return json({answer:renderStoredSurahWordCount(metrics),mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-analysis',answer_format:'STORED_DATASET_ANALYTICS',knowledge_gate:{allowed:true,reason:'DETERMINISTIC_ANALYSIS_OF_COMPLETE_VERIFIED_STORED_TEXT',external_fallback:false,evidence_refs:[surahData.source_file||'data/fatiha-master-v1.json']},research_context_used:true,research_context_ref:'1:0',analysis:{metric:'orthographic_word_count',method:metrics.counting_method,word_count:metrics.word_count,ayah_count:metrics.ayah_count,per_ayah:metrics.per_ayah,dataset_version:metrics.dataset_version}},200,origin);
      }
      const projectResearch=await getResearchContext(projectOnlyMessage,env);
      if(!projectResearch?.used||!projectResearch?.reference_detected){
        return json({answer:'আপনার প্রশ্নের উদ্দেশ্য বুঝেছি, কিন্তু এই প্রশ্নের নির্দিষ্ট প্রকল্প-রেকর্ড শনাক্ত করা যায়নি। সূরা ও আয়াত উল্লেখ করুন। প্রকল্পের ডেটাবেজে তথ্য না থাকলে উত্তর দেওয়া হবে না; বাইরের উৎস বা AI-এর নিজস্ব জ্ঞান ব্যবহার করা হবে না।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'PROJECT_RECORD_NOT_RESOLVED',external_fallback:false}},200,origin);
      }
      if(isPronunciationOnlyRequest(projectOnlyMessage)){
        const pronunciationAnswer=buildStoredAiPronunciationAnswer(projectResearch);
        if(!pronunciationAnswer)return json({answer:'এই আয়াতের সংরক্ষিত বাংলা উচ্চারণ পাওয়া যায়নি। তাই অনুমান করে উচ্চারণ দেওয়া হচ্ছে না।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'STORED_PRONUNCIATION_NOT_FOUND',external_fallback:false}},200,origin);
        return json({answer:pronunciationAnswer,mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL_PRONUNCIATION_ONLY',knowledge_gate:{allowed:true,reason:'EXACT_STORED_PRONUNCIATION_ONLY',external_fallback:false,evidence_refs:[projectResearch.provenance?.source_file||'project-database',projectResearch.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_context_ref:projectResearch.ref?String(projectResearch.ref[0])+':'+String(projectResearch.ref[1]):null,research_provenance:projectResearch.provenance,research_record:{record_id:projectResearch.provenance?.ai_research_record_id,status:'AI_RESEARCH_PROVISIONAL'}},200,origin);
      }
      if(isTranslationOnlyRequest(projectOnlyMessage)||classifyStoredQuestion(projectOnlyMessage).intent==='TRANSLATION'){
        const translationAnswer=buildStoredAiTranslationAnswer(projectResearch);
        if(!translationAnswer)return json({answer:'এই আয়াতের সংরক্ষিত বাংলা অনুবাদ পাওয়া যায়নি। তাই অনুমান করে অনুবাদ দেওয়া হচ্ছে না।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-only',model_answer_blocked:true,knowledge_gate:{allowed:false,reason:'STORED_TRANSLATION_NOT_FOUND',external_fallback:false}},200,origin);
        return json({answer:translationAnswer,mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL_TRANSLATION_ONLY',knowledge_gate:{allowed:true,reason:'EXACT_STORED_TRANSLATION_ONLY',external_fallback:false,evidence_refs:[projectResearch.provenance?.source_file||'project-database',projectResearch.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_context_ref:projectResearch.ref?String(projectResearch.ref[0])+':'+String(projectResearch.ref[1]):null,research_provenance:projectResearch.provenance,research_record:{record_id:projectResearch.provenance?.ai_research_record_id,status:'AI_RESEARCH_PROVISIONAL'}},200,origin);
      }
      const storedAnswer=buildStoredAiResearchAnswer(projectResearch);
      const canStartResearchCenter=env.QRC_TEAM_RUNTIME_ENABLED==='true' &&
        Boolean(projectResearch?.reference_detected&&projectResearch?.used&&projectResearch.provenance?.text_status==='VERIFIED'&&
          /(?:অনুবাদ|তরজমা|অর্থ|মানে|ব্যাখ্যা|বিশ্লেষণ|শব্দ|root|রুট|ধাতু|ব্যাকরণ|morphology|সর্ফ|গবেষণা|প্রমাণ|উৎস)/i.test(projectOnlyMessage));
      if(!storedAnswer&&!canStartResearchCenter){
        return json({answer:'এই প্রশ্নের জন্য প্রয়োজনীয় সম্পূর্ণ AI গবেষণা-রেকর্ড প্রকল্পের ডেটাবেজে পাওয়া যায়নি। নতুন AI গবেষণা বর্তমানে নিরাপত্তা/ব্যয়-নিয়ন্ত্রণের কারণে বন্ধ; অনুমোদিত গবেষণা-রেকর্ড ছাড়া অনুমান বা বাইরের তথ্য যোগ করা হবে না।',mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-database-only',model_answer_blocked:true,answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:false,reason:'STORED_RESEARCH_RECORD_INCOMPLETE_OR_RUNTIME_DISABLED',external_fallback:false},research_provenance:projectResearch.provenance||null},200,origin);
      }
      if(storedAnswer){
        let storedEnvelope={};try{storedEnvelope=JSON.parse(projectResearch.context||'{}')}catch{}
        return json({answer:storedAnswer,mode:String(projectOnlyBody?.mode||'general'),language:'bn',provider:'project-ai-research-record',answer_format:'AI_RESEARCH_PROVISIONAL',knowledge_gate:{allowed:true,reason:'EXACT_STORED_PROJECT_RECORD',external_fallback:false,evidence_refs:[projectResearch.provenance?.source_file||'project-database',projectResearch.provenance?.ai_research_record_id].filter(Boolean)},research_context_used:true,research_reference_detected:true,research_context_ref:projectResearch.ref?String(projectResearch.ref[0])+':'+String(projectResearch.ref[1]):null,research_provenance:projectResearch.provenance,research_record:{record_id:storedEnvelope.ai_research?.record_id||projectResearch.provenance?.ai_research_record_id,version:storedEnvelope.ai_research?.version||projectResearch.provenance?.ai_research_version,status:'AI_RESEARCH_PROVISIONAL',glossary_version:storedEnvelope.ai_research?.glossary_version||null},model_answer_blocked:true},200,origin);
      }
    }
  }
  // A bare Qur'an keyword is an incomplete research request, not a project-evidence failure.
  if(request.method==='POST'){
    let briefBody=null;try{briefBody=await request.clone().json();}catch{}
    const briefMessage=String(briefBody?.message||'').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
    if(/^(?:quran|qur'an|al quran|al-quran|কুরআন|আল কুরআন|আল-কুরআন)$/.test(briefMessage)){
      return json({answer:'কুরআন বিষয়ে ভাষাভিত্তিক গবেষণা করতে প্রস্তুত। কোন সূরা ও আয়াত নিয়ে কাজ করব? উদাহরণ: “সূরা ফাতিহা ১:২-এর শব্দ, ধাতু, রূপতত্ত্ব ও ব্যাকরণ বিশ্লেষণ করুন।”',mode:String(briefBody?.mode||'general'),language:'bn',provider:'research-request-router',next_step:'SPECIFY_SURAH_AND_AYAH',model_answer_blocked:false},200,origin);
    }
    if(/^(?:research|analysis|ayah|verse|গবেষণা|বিশ্লেষণ|আয়াত|আয়াত)$/.test(briefMessage)){
      return json({answer:'গবেষণার বিষয় বা নির্দিষ্ট আয়াতটি উল্লেখ করুন। উদাহরণ: “সূরা ফাতিহার ষষ্ঠ আয়াত বিশ্লেষণ করুন” অথবা “সূরা ফাতিহার সম্পূর্ণ ভাষাগত গবেষণা দেখান।”',mode:String(briefBody?.mode||'general'),language:'bn',provider:'research-request-router',next_step:'SPECIFY_RESEARCH_SCOPE',model_answer_blocked:false},200,origin);
    }
  }

  // Whole-Surah Fatiha reading is served only from complete, VERIFIED project records.
  // It never calls Gemini, the external Reader proxy, or any third-party Quran source.
  if(request.method==='POST'){
    let surahBody=null;try{surahBody=await request.clone().json();}catch{}
    const surahMessage=String(surahBody?.message||'').trim();
    if(surahMessage&&isFullFatihaReadingRequest(surahMessage)){
      return await storedFatihaReaderResponse(surahMessage,String(surahBody?.mode||'general'),origin,env);
    }
  }
  // Fail-closed project evidence gate: runs before every conversational provider/fallback.
  if(request.method==='POST'){
    let chatBody=null;try{chatBody=await request.clone().json();}catch{}
    const chatMessage=String(chatBody?.message||'').trim();
    const chatMode=String(chatBody?.mode||'general');
    if(chatMessage&&chatMode!=='voice'){
      const [chatResearch,chatMemory]=await Promise.all([
        getResearchContext(chatMessage,env),
        loadResearchMemory(chatMessage)
      ]);
      const gate=evaluateProjectKnowledgeGate({message:chatMessage,research:chatResearch,memory:chatMemory});
      if(!gate.allowed){
        return json({
          answer:projectKnowledgeRefusal(gate.reason),
          mode:chatMode,language:'bn',provider:'project-knowledge-gate',
          knowledge_gate:{allowed:false,reason:gate.reason,evidence_refs:[]},
          model_answer_blocked:true
        },200,origin);
      }
    }
  }
  // Deterministic Fatiha 1:1 word-analysis route uses the already verified
  // project fixture and must not be blocked by an unavailable external model.
  if(request.method==='POST'){
    let deterministicBody=null;try{deterministicBody=await request.clone().json();}catch{}
    const deterministicMessage=String(deterministicBody?.message||'');
    if(/(?:সূরা|সুরা)\s*(?:আল[-\s]?)?ফাতিহা\s*(?:১|1)(?:\s*নম্বর)?\s*আয়াত/i.test(deterministicMessage) &&
       /(?:শব্দ|ধাতু|ব্যাকরণ|বিশ্লেষণ|root)/i.test(deterministicMessage)){
      const deterministic=await worker.fetch(request.clone(),env,ctx);
      if(deterministic.status<500){
        const check=await deterministic.clone().json().catch(()=>null);
        if(check?.provider==='verified-project-data')return deterministic;
      }
    }
  }
  const gemini=await directGemini(request,env,origin);if(gemini)return gemini;
  // Never fall through to context-free legacy/recovery models for conversational answers.
  if(request.method==='POST'){
    let fallbackBody=null;try{fallbackBody=await request.clone().json();}catch{}
    if(fallbackBody?.message&&String(fallbackBody?.mode||'general')!=='voice'){
      return json({
        answer:'প্রকল্পের অনুমোদিত তথ্য পাওয়া গেলেও নিরাপদ উত্তর-সেবা বর্তমানে উপলব্ধ নয়। তাই কোনো বিকল্প AI দিয়ে উত্তর তৈরি করা হয়নি।',
        mode:String(fallbackBody?.mode||'general'),language:'bn',
        provider:'project-knowledge-gate',model_answer_blocked:true,
        knowledge_gate:{allowed:false,reason:'APPROVED_EVIDENCE_PROVIDER_UNAVAILABLE',evidence_refs:[]}
      },503,origin);
    }
  }
  const response=await worker.fetch(request.clone(),env,ctx);if(response.status<500)return response;const recovery=await recoverChat(request.clone(),env);if(recovery)return recovery;return response;}};
