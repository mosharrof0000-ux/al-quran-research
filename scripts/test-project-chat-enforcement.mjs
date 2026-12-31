import assert from 'node:assert/strict';
import entry from '../backend/worker-entry.js';

const originalFetch=globalThis.fetch;
let providerCalls=0;
let memoryStatus='PENDING_REVIEW';
let modelReply='VOICE_CORRECTED';
const finding='Verified project finding: Fatiha is covered by this approved record.';
globalThis.fetch=async url=>{
  const target=String(url);
  if(target.endsWith('/data/research-records/index.json')){
    return new Response(JSON.stringify({schema_version:1,records:[
      {file:'RR-Q001001-V1.json',record_id:'RR-Q001001',version:1,status:memoryStatus}
    ]}),{status:200});
  }
  if(target.endsWith('/data/research-records/RR-Q001001-V1.json')){
    return new Response(JSON.stringify({
      record_id:'RR-Q001001',version:1,status:memoryStatus,
      scope:{surah_number:1,surah_name_bn:'ফাতিহা'},
      findings:memoryStatus==='VERIFIED'?[{text:finding,status:'VERIFIED'}]:[],
      source_refs:[{source_file:'data/surah-fatiha-research.json'}]
    }),{status:200});
  }
  if(target.includes('generativelanguage.googleapis.com')){
    providerCalls++;
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:modelReply}]}}]}),{status:200,headers:{'Content-Type':'application/json'}});
  }
  throw new Error('Unexpected external fetch: '+target);
};

const post=async body=>{
  const response=await entry.fetch(new Request('https://worker.test/',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }),{GEMINI_API_KEY:'test-only-key',GEMINI_MODEL:'test-model',AI:{run:async()=>{providerCalls++;throw new Error('Unexpected Workers AI fallback');}}});
  return {response,body:await response.json()};
};

try{
  const governance=await post({message:'এই প্রকল্পের মূল ধারা কি',mode:'general'});
  assert.equal(governance.response.status,200);
  assert.equal(governance.body.provider,'project-governance-policy');
  assert.equal(governance.body.governance_policy,'AI_INSTRUCTIONS.md');
  assert.match(governance.body.answer,/AI নিজেই কুরআনের আরবি ভাষাভিত্তিক গবেষণা/);
  assert.equal(providerCalls,0,'governance questions must be answered from policy without calling a model');
  const broad=await post({message:'সূরা আল-ফাতিহা সম্পর্কে তথ্য দিন',mode:'general'});
  assert.equal(broad.response.status,200);
  assert.equal(broad.body.provider,'project-knowledge-gate');
  assert.equal(broad.body.knowledge_gate.reason,'REQUESTED_AYAH_RECORD_MISSING','a detected but unavailable Quran reference must fail closed');
  assert.equal(broad.body.model_answer_blocked,true);
  assert.equal(providerCalls,0,'pending project record must not reach any AI provider');

  modelReply='VOICE_CORRECTED';
  const voice=await post({message:'আমার ভয়েস',voice_text:'আমার ভয়েস',mode:'voice'});
  assert.equal(voice.response.status,200);
  assert.equal(voice.body.mode,'voice');
  assert.equal(voice.body.provider,'test-model','voice correction remains available through the transcription-only path');
  assert.equal(voice.body.corrected_text,'VOICE_CORRECTED');
  assert.equal(providerCalls,1,'only the voice correction request may reach Gemini in this test');

  memoryStatus='VERIFIED';
  modelReply=JSON.stringify({quotes:[finding]});
  const approved=await post({message:'সূরা আল-ফাতিহা সম্পর্কে তথ্য দিন',mode:'general'});
  assert.equal(approved.response.status,200);
  assert.equal(approved.body.provider,'test-model');
  assert.equal(approved.body.answer,finding,'only the exact approved project finding may be returned');
  assert.equal(approved.body.answer_format,'VERIFIED_PROJECT_QUOTES');
  assert.equal(approved.body.knowledge_gate.reason,'EXACT_PROJECT_QUOTES');

  modelReply=JSON.stringify({quotes:['Invented information not present in the project record']});
  const invented=await post({message:'সূরা আল-ফাতিহা সম্পর্কে তথ্য দিন',mode:'general'});
  assert.equal(invented.response.status,200);
  assert.equal(invented.body.provider,'project-knowledge-gate');
  assert.equal(invented.body.knowledge_gate.reason,'OUTPUT_NOT_VERIFIABLE');
  assert.equal(invented.body.model_answer_blocked,true);

  console.log('PASS: pending evidence is blocked; approved whole-surah evidence permits only exact source quotes; invented model output is rejected; voice correction remains operational.');
} finally {
  globalThis.fetch=originalFetch;
}
