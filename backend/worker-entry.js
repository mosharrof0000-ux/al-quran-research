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
import { executeResearchTeam } from './research-center-runtime.js';

const ALLOWED_ORIGINS=['https://mosharrof0000-ux.github.io'];
function corsHeaders(origin){return {'Access-Control-Allow-Origin':ALLOWED_ORIGINS.includes(origin)?origin:ALLOWED_ORIGINS[0],'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Content-Type':'application/json; charset=utf-8','Vary':'Origin'};}
function json(data,status,origin){return new Response(JSON.stringify(data),{status,headers:corsHeaders(origin)});}

async function readerProxy(request,env){
 const url=new URL(request.url);const origin=request.headers.get('Origin')||'';
 const m=url.pathname.match(/^\/reader\/(translation|pronunciation)\/(\d+)$/);
 const p=url.pathname==='/reader/pronunciation'?['pronunciation',null]:m?m.slice(1):null;
 if(!p)return null;
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:corsHeaders(origin)});
 if(request.method!=='GET')return json({ok:false,error:'শুধু GET অনুরোধ গ্রহণ করা হয়।'},405,origin);
 const n=p[1] ? Number(p[1]) : 0;if(p[0]==='translation'&&(n<1||n>114))return json({ok:false,error:'Invalid surah'},400,origin);
 try{
  const target=p[0]==='translation'
   ? 'https://quranenc.com/api/v1/translation/sura/bengali_zakaria/'+n
   : 'https://datasets-server.huggingface.co/rows?dataset=anisafifi%2Fmultilingual-quran&config=default&split=all&offset='+encodeURIComponent(url.searchParams.get('offset')||'0')+'&length='+encodeURIComponent(url.searchParams.get('length')||'100');
  const r=await fetch(target,{headers:{'Accept':'application/json'}});const body=await r.text();
  return new Response(body,{status:r.status,headers:{...corsHeaders(origin),'Cache-Control':'public, max-age=300'}});
 }catch(e){return json({ok:false,error:'READER_SOURCE_FETCH_FAILED',detail:String(e?.message||e).slice(0,300)},502,origin)}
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
     const research=await getResearchContext(message);
     return json({ok:true,service:'ai-research-route-diagnostic',message,research_context_ref:research.ref?research.ref[0]+':'+research.ref[1]:null,research_context_used:research.used,research_provenance:research.provenance||null,fail_closed:Boolean(research.ref&&!research.used)},200,origin);
   }catch(e){return json({ok:false,error:'AI_RESEARCH_ROUTE_DIAGNOSTIC_FAILED',detail:String(e?.message||e).slice(0,300)},200,origin);}
 }
 if(url.pathname==='/diagnostic/research'){
   const surah=Number(url.searchParams.get('surah')||1);
   const ayah=Number(url.searchParams.get('ayah')||1);
   try{
     const response=await handleResearchApi(new Request(`https://research.local/api/v1/ayah/${surah}/${ayah}`,{method:'GET'}));
     const data=response?await response.json():null;
     return json({ok:Boolean(response?.ok),research_api_status:response?.status||null,requested:{surah,ayah},record_found:Boolean(response?.ok&&data&&!data.error),dataset_version:data?.dataset_version||'embedded-in-record',surah_number:data?.surah_number||null,ayah_number:data?.ayah_number||null,arabic_text:data?.arabic_text||null,analysis_status:data?.analysis_status||null,token_count:Array.isArray(data?.tokens)?data.tokens.length:null},200,origin);
   }catch(e){return json({ok:false,error:'RESEARCH_DIAGNOSTIC_FAILED',detail:String(e?.message||e).slice(0,300)},200,origin);}
 }
 const out={ok:true,service:'al-quran-research-diagnostic',worker_runtime:'reachable',brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,research_api:'available',gemini_key_present:Boolean(env.GEMINI_API_KEY),workers_ai_binding_present:Boolean(env.AI),gemini_test:'not-run'};
 if(!env.GEMINI_API_KEY){out.ok=false;out.gemini_test='skipped-key-missing';return json(out,200,origin);}
 try{const model=env.GEMINI_MODEL||'gemini-2.5-flash';const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({contents:[{role:'user',parts:[{text:'Reply with exactly: OK'}]}],generationConfig:{maxOutputTokens:8,temperature:0}})});out.gemini_model=model;out.gemini_http_status=r.status;out.gemini_test=r.ok?'success':'failed';if(!r.ok){out.ok=false;out.gemini_error=(await r.text().catch(()=>'' )).slice(0,300);}}catch(e){out.ok=false;out.gemini_test='network-error';out.gemini_error=String(e?.message||e).slice(0,300);}return json(out,200,origin);
}

function extractAyahReference(message){
 const raw=String(message||'').trim();
 const digits=raw.replace(/[০-৯]/g,ch=>String('০১২৩৪৫৬৭৮৯'.indexOf(ch)));
 const text=digits.replace(/[–—]/g,'-').replace(/\s+/g,' ');
 const nameMap=[
   [/\b(?:আল-)?বাকারা(?:র|কে|তে)?\b/i,2],
   [/\b(?:আল-)?ফাতিহা(?:র|কে|তে)?\b/i,1]
 ];
 for(const [name,replacement] of nameMap){
   if(name.test(text)){
     const m=text.match(/(?:আয়াত|আয়াত|নম্বর|নং|নাম্বার|verse|ayat)?\s*(?:নম্বর|নং|নাম্বার)?\s*(\\d{1,3})\\s*(?:নম্বর|নং|নাম্বার|আয়াত|আয়াত|verse|ayat)?/i);
     if(m)return [replacement,Number(m[1])];
   }
 }
 const m=text.match(/(?:সূরা|সুরা)\s*(\\d+)\s*[:/.-]\s*(\\d+)/i);
 if(m)return [Number(m[1]),Number(m[2])];
 return null;
}

function buildResearchProvenance(data,surah,ayah){
 const datasetVersion=data?.dataset_version||'unknown';
 const ayahId=data?.ayah_id||`S${String(surah).padStart(3,'0')}-A${String(ayah).padStart(3,'0')}`;
 const tokenIds=Array.isArray(data?.tokens)?data.tokens.map(t=>t?.token_id).filter(Boolean):[];
 return {
   source_type:'PROJECT_MASTER_DATASET',
   source_file:data?.source_file||data?.source?.file||data?.record_source_file||'UNKNOWN_PROJECT_SOURCE',
   dataset_version:datasetVersion,
   dataset_status:data?.dataset_status||'PILOT',
   ayah_id:ayahId,
   record_scope:`surah=${surah}, ayah=${ayah}`,
   token_ids:tokenIds,
   text_status:data?.text_status||null,
   analysis_status:data?.analysis_status||null,
   evidence_records:Array.isArray(data?.evidence)?data.evidence.map(e=>({evidence_id:e.evidence_id,source_type:e.source_type,name:e.name,scope:e.scope,note_bn:e.note_bn})):[],
   rule:'এই গবেষণা-রেকর্ডের বাইরে থাকা তথ্যকে প্রকল্পের verified data হিসেবে দাবি করা যাবে না।'
 };
}

async function getResearchContext(message){
 const ref=extractAyahReference(message);if(!ref)return {context:'',ref:null,used:false,provenance:null};
 const [surah,ayah]=ref;
 try{
   const req=new Request(`https://research.local/api/v1/ayah/${surah}/${ayah}`,{method:'GET'});
   const response=await handleResearchApi(req);
   if(!response||!response.ok)return {context:'',ref,used:false,provenance:null};
   const data=await response.json();
   if(!data||data.error)return {context:'',ref,used:false,provenance:null};
   const provenance=buildResearchProvenance(data,surah,ayah);
   const context=JSON.stringify({provenance,record:data},null,2).slice(0,14000);
   return {context,ref,used:true,provenance};
 }catch{return {context:'',ref,used:false,provenance:null};}
}

async function directGemini(request,env,origin){
 if(request.method!=='POST'||!env.GEMINI_API_KEY)return null;let body;try{body=await request.clone().json();}catch{return null;}
 const message=String(body?.message||'').trim();if(!message)return null;
 const mode=String(body?.mode||'general');
 const routing=classifyResearchQuery(message);
 const research=await getResearchContext(message);
 let projectContext='';
 try{projectContext=await loadProjectContext();}catch{projectContext='';}
 const memory=await loadResearchMemory(message);
 const brain=buildBrainPrompt(message,research.context);
 if(research.ref&&!research.used){
   return json({answer:'এই আয়াতের জন্য প্রকল্পের Research API থেকে যাচাইযোগ্য গবেষণা-রেকর্ড পাওয়া যায়নি। তাই আমি সাধারণ তাফসির বা অনুমান দিয়ে প্রকল্পের তথ্যের বিকল্প উত্তর দিচ্ছি না। আগে Research API সংযোগ/ডেটা যাচাই করতে হবে।',mode,language:'bn',provider:'research-api',brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,intent:brain.type,research_routing:routing,research_context_used:false,research_context_ref:`${research.ref[0]}:${research.ref[1]}`,research_memory_used:memory.used},200,origin);
 }
 const provenanceInstruction=`\n\nগবেষণা-উৎস ও গবেষণা-মেমরি ব্যবহারের বাধ্যতামূলক নিয়ম:\n- যদি PROJECT_MASTER_DATASET context দেওয়া থাকে, প্রতিটি গবেষণা-দাবির পাশে প্রকল্পের সুনির্দিষ্ট উৎস দাও।\n- উৎসের ন্যূনতম পরিচয়: source_file, dataset_version, ayah_id; শব্দ-স্তরে token_id থাকলে সেটিও দাও।\n- কোন তথ্য VERIFIED/ESTABLISHED/DISPUTED/PENDING তা রেকর্ডের status অনুযায়ী বলো।\n- প্রকল্পের রেকর্ডে কোনো তথ্য না থাকলে ঠিক এই অর্থে বলো: “প্রকল্পের ডেটায় নেই”। নিজের সাধারণ জ্ঞান দিয়ে অনুপস্থিত তথ্য পূরণ করবে না।\n- evidence_records থাকলে সেগুলোকে বাহ্যিক reference হিসেবে আলাদা দেখাও; বাহ্যিক উৎসকে নিজস্ব verified data বানিও না।\n- source_file বা record না থাকলে কোনো কাল্পনিক ফাইল/রেকর্ড/লাইন নম্বর তৈরি করবে না।\n- READ_ONLY_VERSIONED_RESEARCH_MEMORY context থাকলে সেটিকে পূর্ববর্তী গবেষণার context হিসেবে ব্যবহার করো; record_id, version, status, scope ও source_refs স্পষ্ট রাখো।\n- পুরোনো record-কে নতুন ফল বলে উপস্থাপন করবে না। SUPERSEDED/PENDING_REVIEW/DISPUTED record-এর status গোপন করবে না।\n- AI নিজে থেকে GitHub research record লিখেছে বা VERIFIED করেছে—এমন দাবি করবে না। নতুন গবেষণা-ফল সংরক্ষণের প্রয়োজন হলে সংরক্ষণযোগ্য record প্রস্তাব করবে।`;
 const prompt=`${brain.prompt}\n\nফ্রন্টএন্ডের মোড: ${mode}\n\nপ্রকল্পের file-based read-only context:\n${projectContext}\n\nপ্রকল্পের read-only research record ও provenance:\n${research.context}\n\nপূর্ববর্তী versioned research memory (read-only):\n${memory.context}${provenanceInstruction}`;
 const systemInstruction=`${BRAIN_SYSTEM}\n\n${RESEARCH_OUTPUT_STYLE}`;
 // Per-request Research Center execution. No scheduler, queue, canonical write, or background task.
 // Enabled by default on this isolated preview branch; an explicit false flag disables it.
 if(env.QRC_TEAM_RUNTIME_ENABLED!=='false'){
   try{
     const team=await executeResearchTeam({
       message,
       routing,
       context:[projectContext,research.context,memory.context].filter(Boolean).join('\n\n').slice(0,18000),
       runModel:async(rolePrompt,_task,signal)=>{
         const model=env.GEMINI_MODEL||'gemini-2.5-flash';
         const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
           method:'POST',
           headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
           body:JSON.stringify({systemInstruction:{parts:[{text:systemInstruction}]},contents:[{role:'user',parts:[{text:rolePrompt}]}],generationConfig:{maxOutputTokens:2048,temperature:0.1}}),
           signal
         });
         if(!response.ok)throw new Error(`GEMINI_HTTP_${response.status}`);
         const data=await response.json();
         const answer=data?.candidates?.[0]?.content?.parts?.map(part=>part?.text||'').join('').trim();
         if(!answer)throw new Error('EMPTY_MODEL_RESPONSE');
         return answer;
       }
     });
     if(team.final_answer){
       const recordProposal=buildResearchRecordProposal({message,answer:team.final_answer,researchProvenance:research.provenance,memoryRecords:memory.records});
       return json({
         answer:team.final_answer,mode,language:'bn',provider:'gemini-research-center',
         brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,
         intent:brain.type,research_routing:routing,research_context_used:research.used,
         research_context_ref:research.ref?`${research.ref[0]}:${research.ref[1]}`:null,
         research_memory_used:memory.used,project_context_loaded:Boolean(projectContext),
         research_provenance:research.provenance,research_record_proposal:recordProposal,
         research_center:{version:team.plan.orchestrator_version,status:team.runtime_status,execution_report:team.execution_report,role_results:team.role_results,curator_proposal:team.curator_proposal}
       },200,origin);
     }
   }catch(error){
     // A failed team run is not represented as successful; preserve the existing single-model fallback.
   }
 }
 const models=[env.GEMINI_MODEL||'gemini-2.5-flash','gemini-2.5-flash-lite'].filter((v,i,a)=>a.indexOf(v)===i);
 for(const model of models){try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:systemInstruction}]},contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:4096,temperature:0.1}})});if(!r.ok)continue;const data=await r.json();const answer=data?.candidates?.[0]?.content?.parts?.map(p=>p?.text||'').join('').trim();if(answer){const recordProposal=buildResearchRecordProposal({message,answer,researchProvenance:research.provenance,memoryRecords:memory.records});return json({answer,mode,language:'bn',provider:model,brain_version:BRAIN_VERSION,research_output_style_version:RESEARCH_OUTPUT_STYLE_VERSION,intent:brain.type,research_routing:routing,research_context_used:research.used,research_context_ref:research.ref?`${research.ref[0]}:${research.ref[1]}`:null,research_memory_used:memory.used,research_memory_records:memory.records.map(r=>({record_id:r.record_id,version:r.version,status:r.status,ayah_id:r.scope?.ayah_id||null})),project_context_loaded:Boolean(projectContext),research_provenance:research.provenance,research_record_proposal:recordProposal},200,origin);}}catch{}}
 return null;
}

export default {async fetch(request,env,ctx){const origin=request.headers.get('Origin')||'';const privateResearch=await handlePrivateResearch(request,env);if(privateResearch)return privateResearch;const rp=await readerProxy(request,env);if(rp)return rp;const d=await diagnostic(request,env);if(d)return d;if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':ALLOWED_ORIGINS.includes(origin)?origin:ALLOWED_ORIGINS[0],'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Content-Type':'application/json; charset=utf-8','Vary':'Origin'}});const research=await handleResearchApi(request);if(research)return research;const gemini=await directGemini(request,env,origin);if(gemini)return gemini;const response=await worker.fetch(request.clone(),env,ctx);if(response.status<500)return response;const recovery=await recoverChat(request.clone(),env);if(recovery)return recovery;return response;}};
