import assert from 'node:assert/strict';
import entry from '../backend/worker-entry.js';

const originalFetch=globalThis.fetch;
let providerCalls=0;
globalThis.fetch=async url=>{
  const target=String(url);
  if(target.endsWith('/data/research-records/index.json')){
    return new Response(JSON.stringify({schema_version:1,records:[
      {file:'RR-Q001001-V1.json',record_id:'RR-Q001001',version:1,status:'PENDING_REVIEW',ayah_id:'S001-A001'}
    ]}),{status:200});
  }
  if(target.endsWith('/data/research-records/RR-Q001001-V1.json')){
    return new Response(JSON.stringify({
      record_id:'RR-Q001001',version:1,status:'PENDING_REVIEW',
      scope:{ayah_id:'S001-A001'},findings:[],
      source_refs:[{source_file:'data/fatiha-master-v1.json'}]
    }),{status:200});
  }
  if(target.includes('generativelanguage.googleapis.com')){
    providerCalls++;
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'VOICE_CORRECTED'}]}}]}),{status:200,headers:{'Content-Type':'application/json'}});
  }
  throw new Error('Unexpected external fetch: '+target);
};

const post=async body=>{
  const response=await entry.fetch(new Request('https://worker.test/',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  }),{GEMINI_API_KEY:'test-only-key',GEMINI_MODEL:'test-model',AI:{run:async()=>{providerCalls++;throw new Error('Blocked chat must not call Workers AI');}}});
  return {response,body:await response.json()};
};

try{
  const broad=await post({message:'সূরা আল-ফাতিহা সম্পর্কে তথ্য দিন',mode:'general'});
  assert.equal(broad.response.status,200);
  assert.equal(broad.body.provider,'project-knowledge-gate');
  assert.equal(broad.body.knowledge_gate.reason,'NO_APPROVED_PROJECT_EVIDENCE');
  assert.equal(broad.body.model_answer_blocked,true);
  assert.equal(providerCalls,0,'pending project record must not reach any AI provider');

  const voice=await post({message:'আমার ভয়েস',voice_text:'আমার ভয়েস',mode:'voice'});
  assert.equal(voice.response.status,200);
  assert.equal(voice.body.mode,'voice');
  assert.equal(voice.body.provider,'test-model','voice correction remains available through the transcription-only path');
  assert.equal(voice.body.corrected_text,'VOICE_CORRECTED');
  assert.equal(providerCalls,1,'only the voice correction request may reach Gemini in this test');

  console.log('PASS: chat requests are blocked before Gemini/Workers AI when project evidence is pending; voice transcription remains operational.');
} finally {
  globalThis.fetch=originalFetch;
}
