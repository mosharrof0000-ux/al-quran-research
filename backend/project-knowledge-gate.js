/* Project Knowledge Gate v1
   Server-side, fail-closed authorization for conversational answers.
   AI providers are never allowed to answer unless approved project evidence
   covers the requested scope. Draft and pending records are not answer sources.
*/
const TRANSLATION_QUERY=/(?:অনুবাদ|তরজমা|অর্থ|মানে)/i;
const TEXT_QUERY=/(?:আরবি|পাঠ|লিখুন|দেখান|arabic|text)/i;
const ANALYSIS_QUERY=/(?:ব্যাখ্যা|বিশ্লেষণ|শব্দ|root|রুট|ধাতু|ব্যাকরণ|morphology|সর্ফ|তাফসির|তাফসীর|গবেষণা|প্রমাণ|উৎস)/i;

function isVerifiedRecord(record){
  if(!record||record.status!=='VERIFIED')return false;
  if(!Array.isArray(record.findings)||record.findings.length===0)return false;
  if(!record.findings.every(item=>item&&item.status==='VERIFIED'&&typeof item.text==='string'&&item.text.trim()))return false;
  return Array.isArray(record.source_refs)&&record.source_refs.length>0;
}
function recordCoversMessage(record,message,reference){
  const scope=record?.scope||{};
  if(reference){
    const ayahId='S'+String(reference[0]).padStart(3,'0')+'-A'+String(reference[1]).padStart(3,'0');
    return String(scope.ayah_id||'').toUpperCase()===ayahId;
  }
  // An ayah-scoped record cannot substantiate a whole-surah or general claim.
  if(scope.ayah_id)return false;
  if(scope.surah_number){
    const numeric=message.match(/(?:সূরা|সুরা)\s*(\d{1,3})/i);
    if(numeric)return Number(numeric[1])===Number(scope.surah_number);
  }
  const recorded=String(scope.surah_name_bn||scope.surah_name||'').trim().toLowerCase();
  if(recorded)return message.toLowerCase().includes(recorded);
  if(/(?:সূরা|সুরা)\s+/i.test(message))return false;
  return scope.scope_type==='project'&&scope.approval_scope==='CHAT_ANSWER';
}

export function approvedMemoryRecordsForMessage(records=[],message='',reference=null){
  return (Array.isArray(records)?records:[]).filter(isVerifiedRecord).filter(record=>recordCoversMessage(record,String(message||''),reference));
}

export function evaluateProjectKnowledgeGate({message='',research=null,memory=null}={}){
  const query=String(message||'').trim();
  if(!query)return {allowed:false,reason:'EMPTY_QUESTION',evidence_refs:[]};
  const reference=research?.reference_detected&&Array.isArray(research.ref)?research.ref:null;
  if(research?.reference_detected&&!research?.used){
    return {allowed:false,reason:'REQUESTED_AYAH_RECORD_MISSING',evidence_refs:[]};
  }

  const approvedMemory=approvedMemoryRecordsForMessage(memory?.records||[],query,reference);

  if(reference){
    const p=research?.provenance||{};
    const textVerified=p.text_status==='VERIFIED';
    const translationVerified=p.translation_status==='VERIFIED';
    const analysisVerified=p.analysis_status==='VERIFIED';
    const approvedAyahMemory=approvedMemory.length>0;
    // AI may perform language-only research from verified Arabic text.
    // Such output is always provisional and is never promoted to VERIFIED.
    const languageResearchRequested=TRANSLATION_QUERY.test(query)||ANALYSIS_QUERY.test(query);
    if(languageResearchRequested&&textVerified){
      return {allowed:true,reason:'AI_RESEARCH_ALLOWED_PROVISIONAL',evidence_refs:[
        ...(p.source_file?[p.source_file]:[]),
        ...approvedMemory.map(r=>r.record_id)
      ]};
    }
    if(TRANSLATION_QUERY.test(query)&&!translationVerified&&!approvedAyahMemory){
      return {allowed:false,reason:'TRANSLATION_NOT_APPROVED',evidence_refs:[]};
    }
    if(ANALYSIS_QUERY.test(query)&&!analysisVerified&&!approvedAyahMemory){
      return {allowed:false,reason:'ANALYSIS_NOT_APPROVED',evidence_refs:[]};
    }
    if(!TRANSLATION_QUERY.test(query)&&!ANALYSIS_QUERY.test(query)&&(!TEXT_QUERY.test(query)||!textVerified)&&!approvedAyahMemory){
      return {allowed:false,reason:TEXT_QUERY.test(query)?'AYAH_TEXT_NOT_APPROVED':'QUESTION_TYPE_NOT_APPROVED',evidence_refs:[]};
    }
    return {allowed:true,reason:'APPROVED_AYAH_EVIDENCE',evidence_refs:[
      ...(p.source_file?[p.source_file]:[]),
      ...approvedMemory.map(r=>r.record_id)
    ]};
  }

  if(approvedMemory.length){
    return {allowed:true,reason:'APPROVED_SCOPED_RESEARCH_RECORD',evidence_refs:approvedMemory.map(r=>r.record_id)};
  }
  return {allowed:false,reason:'NO_APPROVED_PROJECT_EVIDENCE',evidence_refs:[]};
}

export function projectKnowledgeRefusal(reason='NO_APPROVED_PROJECT_EVIDENCE'){
  const messages={
    EMPTY_QUESTION:'প্রশ্নটি খালি।',
    REQUESTED_AYAH_RECORD_MISSING:'এই আয়াতের জন্য প্রকল্পে যাচাইযোগ্য রেকর্ড নেই। তাই অনুমান বা বাইরের সাধারণ জ্ঞান দিয়ে উত্তর দেওয়া হবে না।',
    TRANSLATION_NOT_APPROVED:'এই আয়াতের বাংলা অনুবাদ এখনো প্রকল্পে অনুমোদিত হয়নি। অনুমোদিত অনুবাদ ছাড়া উত্তর দেওয়া হবে না।',
    ANALYSIS_NOT_APPROVED:'এই আয়াতের বিশ্লেষণ এখনো প্রকল্পে অনুমোদিত হয়নি। অনুমোদিত গবেষণা সম্পন্ন না হওয়া পর্যন্ত উত্তর দেওয়া হবে না।',
    AYAH_TEXT_NOT_APPROVED:'এই আয়াতের পাঠ এখনো প্রকল্পে অনুমোদিত নয়। যাচাই সম্পন্ন না হওয়া পর্যন্ত পাঠ বা তথ্য তৈরি করা হবে না.',
    QUESTION_TYPE_NOT_APPROVED:'এই প্রশ্নের ধরনটি সমর্থন করার মতো অনুমোদিত প্রকল্প-তথ্য এখনো নেই। তাই অনুমান করে উত্তর দেওয়া হবে না.',
    NO_APPROVED_PROJECT_EVIDENCE:'এই বিষয়ে প্রকল্পের অনুমোদিত গবেষণা-তথ্য এখনো পাওয়া যায়নি। তাই AI-এর নিজস্ব জ্ঞান বা বাইরের তথ্য দিয়ে উত্তর দেওয়া হবে না।'
  };
  return messages[reason]||messages.NO_APPROVED_PROJECT_EVIDENCE;
}

function collectKeyedStrings(value,out=[],keyPath='',depth=0,allow=()=>true){
  if(depth>16||value===null||value===undefined)return out;
  if(typeof value==='string'){if(allow(keyPath)&&value.trim())out.push(value.trim());return out;}
  if(Array.isArray(value)){for(const item of value)collectKeyedStrings(item,out,keyPath,depth+1,allow);return out;}
  if(typeof value==='object'){
    for(const [key,item] of Object.entries(value)){
      const next=keyPath?keyPath+'.'+key:key;
      collectKeyedStrings(item,out,next,depth+1,allow);
    }
  }
  return out;
}

export function extractApprovedEvidenceStrings({research=null,memory=null,message=''}={}){
  const values=[];
  let envelope=null;
  try{if(typeof research?.context==='string')envelope=JSON.parse(research.context);}catch{}
  const record=envelope?.record;
  const provenance=envelope?.provenance||research?.provenance||{};
  const query=String(message||'');
  if(record&&TRANSLATION_QUERY.test(query)&&provenance.translation_status==='VERIFIED'){
    collectKeyedStrings(record,values,'',0,key=>/(?:translation|tarjama|bengali_translation|bn_translation|অনুবাদ|তরজমা)/i.test(key));
  }else if(record&&ANALYSIS_QUERY.test(query)&&provenance.analysis_status==='VERIFIED'){
    collectKeyedStrings(record,values,'',0,key=>provenance.translation_status==='VERIFIED'||!/(?:translation|tarjama|bengali_translation|bn_translation|অনুবাদ|তরজমা)/i.test(key));
  }else if(record&&TEXT_QUERY.test(query)&&provenance.text_status==='VERIFIED'){
    collectKeyedStrings(record,values,'',0,key=>/(?:arabic_text|ayah_id|surah_name|surah_number|ayah_number)/i.test(key));
  }
  if(Array.isArray(memory?.records)){
    const reference=research?.reference_detected&&Array.isArray(research.ref)?research.ref:null;
    for(const item of approvedMemoryRecordsForMessage(memory.records,message,reference)){
      for(const finding of item.findings)if(finding.status==='VERIFIED'&&typeof finding.text==='string')values.push(finding.text.trim());
    }
  }
  return [...new Set(values.filter(Boolean))];
}


export function validateGroundedAnswer(rawAnswer,evidenceStrings=[]){
  let parsed;
  try{parsed=JSON.parse(String(rawAnswer||''));}catch{return {ok:false,reason:'INVALID_JSON'};}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||
     !['answer','evidence_quotes','status'].every(key=>Object.hasOwn(parsed,key))||
     Object.keys(parsed).some(key=>!['answer','evidence_quotes','status'].includes(key))||
     typeof parsed.answer!=='string'||!parsed.answer.trim()||parsed.answer.length>6000||
     !Array.isArray(parsed.evidence_quotes)||parsed.evidence_quotes.length>8||
     !['AI_GENERATED_FROM_PROJECT_RECORDS','INSUFFICIENT_PROJECT_EVIDENCE'].includes(parsed.status)){
    return {ok:false,reason:'INVALID_GROUNDED_ANSWER_SCHEMA'};
  }
  const answer=parsed.answer.trim();
  const quotes=parsed.evidence_quotes.map(value=>typeof value==='string'?value.trim():'');
  if(quotes.some(value=>!value||value.length>4000)||new Set(quotes).size!==quotes.length){
    return {ok:false,reason:'INVALID_GROUNDED_EVIDENCE_QUOTES'};
  }
  if(parsed.status==='INSUFFICIENT_PROJECT_EVIDENCE'){
    if(quotes.length!==0)return {ok:false,reason:'INSUFFICIENT_STATUS_MUST_NOT_CITE'};
    return {ok:true,status:parsed.status,answer,evidence_quotes:[]};
  }
  if(quotes.length===0)return {ok:false,reason:'GROUNDED_ANSWER_REQUIRES_EVIDENCE'};
  const sources=Array.isArray(evidenceStrings)?evidenceStrings:[];
  if(!quotes.every(quote=>sources.some(source=>typeof source==='string'&&source.includes(quote)))){
    return {ok:false,reason:'EVIDENCE_QUOTE_NOT_IN_PROJECT_RECORD'};
  }
  return {ok:true,status:parsed.status,answer,evidence_quotes:quotes};
}

export function validateQuotedAnswer(rawAnswer,evidenceStrings=[]){
  let parsed;
  try{parsed=JSON.parse(String(rawAnswer||''));}catch{return {ok:false,reason:'INVALID_JSON',quotes:[]};}
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||
     Object.keys(parsed).length!==1||!Array.isArray(parsed.quotes)||
     parsed.quotes.length<1||parsed.quotes.length>8){
    return {ok:false,reason:'INVALID_QUOTE_SCHEMA',quotes:[]};
  }
  const quotes=parsed.quotes.map(value=>typeof value==='string'?value.trim():'');
  if(quotes.some(value=>!value||value.length>4000))return {ok:false,reason:'INVALID_QUOTE_VALUE',quotes:[]};
  if(new Set(quotes).size!==quotes.length)return {ok:false,reason:'DUPLICATE_QUOTE',quotes:[]};
  const sources=Array.isArray(evidenceStrings)?evidenceStrings:[];
  if(!quotes.every(quote=>sources.some(source=>typeof source==='string'&&source.includes(quote)))){
    return {ok:false,reason:'QUOTE_NOT_IN_PROJECT_EVIDENCE',quotes:[]};
  }
  return {ok:true,reason:'EXACT_PROJECT_QUOTES',quotes};
}

// Governance questions are answered from the project's controlling instruction,
// not from Qur'an verse evidence. This does not authorize religious/linguistic claims.
export function projectGovernanceAnswer(message=''){
  const q=String(message||'').trim();
  if(!/(প্রকল্পের|এই প্রকল্প|প্রজেক্ট).*(মূল ধারা|মূল নীতি|প্রধান নীতি|উদ্দেশ্য|নীতি কী|কী নীতি)|মূল ধারা.*প্রকল্প|main principle|project principles/i.test(q))return null;
  return 'এই প্রকল্পের মূল ধারা হলো: AI নিজেই কুরআনের আরবি ভাষাভিত্তিক গবেষণা, অনুবাদ ও বিশ্লেষণ করবে। গবেষণার ভিত্তি হবে আরবি পাঠ, শব্দ, ধাতু (root), রূপতত্ত্ব (morphology), ব্যাকরণ, বাক্যগঠন, অর্থপরিসর এবং যাচাইযোগ্য ভাষাগত প্রমাণ। কোনো মানুষের আকিদা, মাজহাব, মতবাদ বা ধর্মীয় কর্তৃত্ব AI-এর ভিত্তি বা অনুমোদন-শর্ত হবে না। AI কোনো আকিদা গ্রহণ করবে না; মতবাদভিত্তিক দাবি এলে সেটিকে ভাষাগত প্রশ্ন হিসেবে বিশ্লেষণ করবে। প্রতিটি ফলাফলে উৎস, প্রমাণ, confidence ও অনিশ্চয়তা দেখাবে। AI-এর নিজস্ব গবেষণা AI_RESEARCH হিসেবে আলাদা থাকবে; সেটিকে মানব-যাচাইকৃত VERIFIED বলা হবে না। মানব পর্যালোচনা ভবিষ্যতে আলাদা তুলনামূলক স্তর হতে পারে, কিন্তু AI গবেষণার পূর্বশর্ত নয়।';
}
