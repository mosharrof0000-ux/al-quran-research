/* Al-Quran Research — Isolated Project Agent Engine v1.3
   Duplicate-safe, resumable, isolated Project Agent.
   Never writes main, never merges, never deploys production.
*/
const ALLOWED_ORIGINS=['https://mosharrof0000-ux.github.io'];
const API='https://api.github.com';
const DEFAULT_REPO='mosharrof0000-ux/al-quran-research';
const MAX_FILE=120000;
const MAX_TURNS=8;
const DEFAULT_ACTIVE_WINDOW_MS=2*60*60*1000;
const DEFAULT_SAME_FAILURE_LIMIT=3;
const GEMINI_REQUEST_TIMEOUT_MS=25000;
const GEMINI_MAX_ATTEMPTS=3;
const GEMINI_RETRYABLE_STATUS=new Set([408,429,500,502,503,504]);
async function fetchGeminiWithRetry(url,init,label='Gemini'){
  let lastFailure='unknown error';
  for(let attempt=0;attempt<GEMINI_MAX_ATTEMPTS;attempt++){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),GEMINI_REQUEST_TIMEOUT_MS);
    try{
      const response=await fetch(url,{...init,signal:controller.signal});
      const body=await response.text();
      let data;
      try{data=JSON.parse(body);}catch{data={error:{message:body.slice(0,300)}};}
      if(!GEMINI_RETRYABLE_STATUS.has(response.status))return {ok:response.ok,status:response.status,json:async()=>data};
      lastFailure=label+' HTTP '+response.status+': '+String(data?.error?.message||'temporary upstream failure').slice(0,350);
    }catch(e){
      lastFailure=e?.name==='AbortError'?'request timed out after '+GEMINI_REQUEST_TIMEOUT_MS+'ms':String(e?.message||e).slice(0,350);
    }finally{clearTimeout(timeout);}
    if(attempt<GEMINI_MAX_ATTEMPTS-1)await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));
  }
  const error=new Error(label+' temporarily unavailable after '+GEMINI_MAX_ATTEMPTS+' attempts: '+lastFailure);
  error.code='GEMINI_TEMPORARY_UNAVAILABLE';
  throw error;
}
const VERIFIER_MODEL='gemini-2.5-flash';
const DEFAULT_AGENT_VERSION='1.3.1';

function cors(origin){return {'Access-Control-Allow-Origin':ALLOWED_ORIGINS.includes(origin)?origin:ALLOWED_ORIGINS[0],'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization','Content-Type':'application/json; charset=utf-8','Vary':'Origin'};}
function json(data,status,origin){return new Response(JSON.stringify(data),{status,headers:cors(origin)});}
function repo(env){return env.PROJECT_REPO||DEFAULT_REPO;}
function isAgentBranch(b){return /^agent\/[A-Za-z0-9._/-]+$/.test(String(b||''))&&!String(b).includes('..');}
function safePath(path,write=false){const p=String(path||'').replace(/^\/+?/,'');if(!p||p.includes('..')||p.startsWith('.git/'))return false;if(write){const blocked=['.github/','database/','migrations/','validation/'];if(blocked.some(x=>p.startsWith(x))||['quran_research.db','schema.sql'].includes(p))return false;}return true;}
async function gh(env,path,init={}){if(!env.GITHUB_TOKEN)throw new Error('GITHUB_TOKEN is not configured.');const r=await fetch(API+path,{...init,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+env.GITHUB_TOKEN,'X-GitHub-Api-Version':'2026-03-10','User-Agent':'al-quran-research-project-agent',...(init.headers||{})}});const text=await r.text();let data;try{data=JSON.parse(text)}catch{data={raw:text}}if(!r.ok)throw new Error('GitHub HTTP '+r.status+': '+String(data?.message||text).slice(0,500));return data;}
function encPath(path){return path.split('/').map(encodeURIComponent).join('/');}
async function readFile(env,args){const path=String(args.path||''),branch=String(args.branch||'main');if(!safePath(path))throw new Error('এই path অনুমোদিত নয়।');const data=await gh(env,'/repos/'+repo(env)+'/contents/'+encPath(path)+'?ref='+encodeURIComponent(branch));if(data.type!=='file')throw new Error('এটি file নয়।');if(Number(data.size||0)>MAX_FILE)throw new Error('ফাইলটি engine-এর সীমার চেয়ে বড়।');const bin=atob(String(data.content||'').replace(/\n/g,''));const bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));const decoded=new TextDecoder().decode(bytes);return {path,branch,sha:data.sha,size:data.size,content:decoded};}
async function listDirectory(env,args){const path=String(args.path||''),branch=String(args.branch||'main');if(!safePath(path))throw new Error('এই path অনুমোদিত নয়।');const data=await gh(env,'/repos/'+repo(env)+'/contents/'+encPath(path)+'?ref='+encodeURIComponent(branch));if(!Array.isArray(data))throw new Error('Directory পাওয়া যায়নি।');return data.map(x=>({name:x.name,path:x.path,type:x.type,size:x.size||0}));}
async function searchCode(env,args){const q=String(args.query||'').trim();if(!q)throw new Error('search query প্রয়োজন।');const data=await gh(env,'/search/code?q='+encodeURIComponent(q+' repo:'+repo(env)));return (data.items||[]).slice(0,20).map(x=>({path:x.path,html_url:x.html_url}));}
async function createBranch(env,args){const branch=String(args.branch||''),base=String(args.base||'main');if(!isAgentBranch(branch))throw new Error('শুধু agent/* branch তৈরি করা যাবে।');if(base!=='main'&&!isAgentBranch(base))throw new Error('base branch অনুমোদিত নয়।');try{const ref=await gh(env,'/repos/'+repo(env)+'/git/ref/heads/'+encodeURIComponent(base));const created=await gh(env,'/repos/'+repo(env)+'/git/refs',{method:'POST',body:JSON.stringify({ref:'refs/heads/'+branch,sha:ref.object.sha}),headers:{'Content-Type':'application/json'}});return {branch,base,sha:created.object.sha,created:true};}catch(e){if(String(e.message||'').includes('Reference already exists'))return {branch,base,created:false,already_exists:true};throw e;}}
async function writeFile(env,args){const path=String(args.path||''),branch=String(args.branch||'');if(!isAgentBranch(branch))throw new Error('Write করতে agent/* branch বাধ্যতামূলক। main-এ লেখা নিষিদ্ধ।');if(!safePath(path,true))throw new Error('এই protected path-এ agent write করতে পারবে না।');const content=String(args.content||'');if(content.length>MAX_FILE)throw new Error('ফাইলটি engine-এর সীমার চেয়ে বড়।');let existing=null;try{existing=await gh(env,'/repos/'+repo(env)+'/contents/'+encPath(path)+'?ref='+encodeURIComponent(branch));}catch{}const payload={message:String(args.message||'AI agent change'),content:btoa(unescape(encodeURIComponent(content))),branch};if(existing?.sha)payload.sha=existing.sha;const data=await gh(env,'/repos/'+repo(env)+'/contents/'+encPath(path),{method:'PUT',body:JSON.stringify(payload),headers:{'Content-Type':'application/json'}});return {path,branch,created:!existing?.sha,commit_sha:data.commit?.sha||null,blob_sha:data.content?.sha||null};}
function activeWindowMs(env){const n=Number(env.AGENT_MAX_ACTIVE_MS||DEFAULT_ACTIVE_WINDOW_MS);return Number.isFinite(n)&&n>0?n:DEFAULT_ACTIVE_WINDOW_MS;}
function sameFailureLimit(env){const n=Number(env.AGENT_MAX_SAME_FAILURES||DEFAULT_SAME_FAILURE_LIMIT);return Number.isFinite(n)&&n>0?n:DEFAULT_SAME_FAILURE_LIMIT;}
function nowIso(){return new Date().toISOString();}
function taskFailureKey(error){return String(error||'unknown').toLowerCase().replace(/\d+/g,'#').replace(/\s+/g,' ').slice(0,240);}
function taskEvent(state,task,patch={}){return {state,at:nowIso(),resume_count:Number(patch.resume_count??task.resume_count??0),commit_sha:patch.last_commit??task.last_commit??null,recovery_point:patch.recovery_point??task.recovery_point??null,error:patch.error??null};}
async function persistTask(env,task,patch={}){const branch=task.branch||'';if(!isAgentBranch(branch))return {persisted:false,error:'task branch missing'};const current=await loadTask(env,task.task_id,branch);const history=Array.isArray(current?.history)?current.history.slice(-99):[];const state=patch.state||task.state||current?.state||null;const merged={...(current||{}),...task,...patch,task_id:task.task_id,agent_id:task.agent_id,session_id:task.session_id,branch:task.branch,updated_at:nowIso()};const event=taskEvent(state,merged,patch);history.push(event);merged.history=history;merged.lineage={task_id:merged.task_id,parent_task_id:merged.parent_task_id||null,agent_id:merged.agent_id,session_id:merged.session_id,branch:merged.branch,resume_count:Number(merged.resume_count||0),last_commit:merged.last_commit||null,recovery_point:merged.recovery_point||null,previous_state:current?.state||null,updated_at:merged.updated_at};return writeFile(env,{path:'docs/agent-work/runtime/'+task.task_id+'.json',branch,content:JSON.stringify(merged,null,2)+'\n',message:'Persist Project Agent task lineage '+task.task_id});}
async function loadTask(env,taskId,branch){if(!taskId||!isAgentBranch(branch))return null;try{return JSON.parse((await readFile(env,{path:'docs/agent-work/runtime/'+taskId+'.json',branch})).content);}catch{return null;}}
function newActiveWindow(env){const started=Date.now();return {started_at:new Date(started).toISOString(),deadline_at:new Date(started+activeWindowMs(env)).toISOString()};}
function checkTimeLimit(deadlineMs){if(Date.now()>deadlineMs){const e=new Error('ACTIVE_TIME_LIMIT_REACHED');e.code='ACTIVE_TIME_LIMIT_REACHED';throw e;}}
function normalizeCommand(message){return String(message||'').trim().toLowerCase().replace(/[\s\u200b]+/g,' ').replace(/[.!?。！？]+$/,'');}
async function fingerprint(message){const data=new TextEncoder().encode(normalizeCommand(message));const digest=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,20);}
const AGENT_NAMES={chat_ui:['শামীম','রাকিব'],icon_visual:['শাহীন','তানভীর'],reader_data:['সুমন','মাহিন'],notification:['রাকিব','নাঈম'],browser_qa:['নাঈম','আরিফ'],architecture_security:['আরিফ','সাইফ'],data_mapping:['মাহিন','সুমন'],general:['শামীম','সুমন','শাহীন','নাঈম','আরিফ']};
function slug(s){return String(s||'general').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'general';}
function classifyWork(message){const m=String(message||'').toLowerCase();if(/আইকন|icon|visual|css|style/.test(m))return 'icon_visual';if(/reader|কুরআন পাঠ|আয়াত|ডেটা|data/.test(m))return 'reader_data';if(/notification|নোটিফিকেশন|update|আপডেট/.test(m))return 'notification';if(/browser|test|পরীক্ষা|qa/.test(m))return 'browser_qa';if(/security|নিরাপত্তা|architecture|স্থাপত্য/.test(m))return 'architecture_security';if(/mapping|ম্যাপিং/.test(m))return 'data_mapping';if(/chat|চ্যাট|ui|interface/.test(m))return 'chat_ui';return 'general';}
async function makeIdentity(message,provided={}){const work=classifyWork(message);const name=provided.agent_name_bn||AGENT_NAMES[work]?.[0]||AGENT_NAMES.general[0];const fp=await fingerprint(message);const taskId=String(provided.task_id||'TASK-'+fp);const agentId=String(provided.agent_id||'AG-'+slug(name)+'-'+work+'-'+fp.slice(0,10));const branch=String(provided.branch||'agent/'+slug(name)+'-'+work+'-'+fp.slice(0,12));const session=String(provided.session_id||'SESSION-'+fp);if(!isAgentBranch(branch))throw new Error('Invalid agent branch.');return {task_id:taskId,agent_name_bn:name,agent_id:agentId,work_type:work,session_id:session,branch,fingerprint:fp};}
const TOOLS=[{name:'project_read_file',description:'Read a text file from the Quran Research repository before analyzing or editing it.',parameters:{type:'object',properties:{path:{type:'string'},branch:{type:'string'}},required:['path']}},{name:'project_list_directory',description:'List files in a project directory.',parameters:{type:'object',properties:{path:{type:'string'},branch:{type:'string'}},required:['path']}},{name:'project_search_code',description:'Search repository code for a term or identifier.',parameters:{type:'object',properties:{query:{type:'string'}},required:['query']}},{name:'project_create_branch',description:'Create an isolated agent/* branch from main or another agent branch.',parameters:{type:'object',properties:{branch:{type:'string'},base:{type:'string'}},required:['branch']}},{name:'project_write_file',description:'Create or replace a text file only on an agent/* branch. Never write protected paths.',parameters:{type:'object',properties:{path:{type:'string'},branch:{type:'string'},content:{type:'string'},message:{type:'string'}},required:['path','branch','content','message']}}];
async function executeTool(env,name,args){if(name==='project_read_file')return readFile(env,args);if(name==='project_list_directory')return listDirectory(env,args);if(name==='project_search_code')return searchCode(env,args);if(name==='project_create_branch')return createBranch(env,args);if(name==='project_write_file')return writeFile(env,args);throw new Error('Unknown tool: '+name);}
async function independentVerify(env,identity,answer){if(!env.GEMINI_API_KEY)throw new Error('GEMINI_API_KEY is not configured.');if(!isAgentBranch(identity.branch))return {status:'FAILED',reasons:['agent branch invalid']};const ref=await gh(env,'/repos/'+repo(env)+'/git/ref/heads/'+encodeURIComponent(identity.branch));const compare=await gh(env,'/repos/'+repo(env)+'/compare/main...'+encodeURIComponent(identity.branch));const files=(compare.files||[]).map(x=>x.filename);const blocked=['.github/','database/','migrations/','validation/','quran_research.db','schema.sql'];const protectedTouched=files.filter(p=>blocked.some(x=>p===x||p.startsWith(x)));const journal=await loadTask(env,identity.task_id,identity.branch);const evidence={identity:{task_id:identity.task_id,agent_id:identity.agent_id,branch:identity.branch},branch_sha:ref.object?.sha||null,files,protected_touched:protectedTouched,journal_state:journal?.state||null,answer:String(answer||'').slice(0,6000)};const prompt='তুমি Independent Verification Agent। Primary agent-এর সিদ্ধান্ত বিশ্বাস করবে না। Evidence স্বাধীনভাবে পরীক্ষা করো। যাচাই করো: task identity, agent/* branch, protected path, task journal এবং কাজের প্রমাণ। শুধু JSON দাও: {"status":"VERIFIED"|"FAILED"|"REQUIRES_REVIEW","reasons":["..."]}. অনিশ্চয়তা থাকলে VERIFIED দেবে না।';const r=await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/models/'+VERIFIER_MODEL+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:prompt}]},contents:[{role:'user',parts:[{text:JSON.stringify(evidence)}]}],generationConfig:{maxOutputTokens:1200,temperature:0}})});const data=await r.json();if(!r.ok)throw new Error('Verifier Gemini HTTP '+r.status+': '+String(data?.error?.message||'').slice(0,400));const raw=(data?.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();let parsed;try{parsed=JSON.parse(raw.replace(/^\`\`\`json\s*|\s*\`\`\`$/g,''));}catch{parsed={status:'REQUIRES_REVIEW',reasons:['Verifier returned non-JSON output.']};}if(protectedTouched.length)parsed={status:'FAILED',reasons:['Protected path touched: '+protectedTouched.join(', ')]};if(!journal)parsed={status:'REQUIRES_REVIEW',reasons:['Task journal missing on isolated branch.']};if(!['VERIFIED','FAILED','REQUIRES_REVIEW'].includes(parsed.status))parsed.status='REQUIRES_REVIEW';return {status:parsed.status,reasons:Array.isArray(parsed.reasons)?parsed.reasons.slice(0,8):[],files,branch_sha:ref.object?.sha||null};}
async function gemini(env,history,context,deadlineMs,maxFailures){if(!env.GEMINI_API_KEY)throw new Error('GEMINI_API_KEY is not configured.');const model=env.GEMINI_MODEL||'gemini-2.5-flash';const system='তুমি আল-কুরআন গবেষণা প্রকল্পের Project Agent। প্রথমে প্রকল্পের প্রয়োজনীয় ফাইল পড়বে। কখনো main-এ লিখবে না; শুধু নির্ধারিত agent/* branch-এ লিখবে। .github/workflows, database, migrations, validation, quran_research.db এবং schema.sql পরিবর্তন করবে না। কাজের আগে বিদ্যমান কাজ, task state এবং বর্তমান branch বুঝবে। একই task পুনরায় এলে নতুন পরিবর্তন না করে আগের state থেকে resume করবে। কাজ ইতিমধ্যে সম্পন্ন হলে DUPLICATE হিসেবে চিহ্নিত করবে। কোনো tool error পেলে কারণ বুঝে নিরাপদভাবে arguments/path/branch ঠিক করে সীমিত retry করবে; একই ভুল অনন্তবার করবে না। destructive বা অস্পষ্ট পরিবর্তন অনুমান করে করবে না। শেষে কী পড়েছ, কী পরিবর্তন করেছ, branch/commit এবং approval/deployment অবস্থা বাংলায় জানাবে। Merge বা production deploy করতে পারো না।';let contents=history.slice();const repairBudget=new Map();for(let turn=0;turn<MAX_TURNS;turn++){checkTimeLimit(deadlineMs);const r=await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:context}]},...contents],tools:[{functionDeclarations:TOOLS}],generationConfig:{maxOutputTokens:4096,temperature:0.1}})});const data=await r.json();if(!r.ok)throw new Error('Gemini HTTP '+r.status+': '+String(data?.error?.message||'').slice(0,400));const modelContent=data?.candidates?.[0]?.content;if(!modelContent)throw new Error('Gemini response missing content.');const calls=(modelContent.parts||[]).filter(p=>p.functionCall);if(!calls.length)return {answer:(modelContent.parts||[]).map(p=>p.text||'').join('').trim(),model,turns:turn+1};contents.push(modelContent);const responses=[];for(const part of calls){checkTimeLimit(deadlineMs);const fc=part.functionCall;const key=fc.name+':'+JSON.stringify(fc.args||{});let result;try{result=await executeTool(env,fc.name,fc.args||{});repairBudget.delete(key);}catch(e){const attempts=Number(repairBudget.get(key)||0);if(attempts<maxFailures){repairBudget.set(key,attempts+1);result={ok:false,error:String(e?.message||e),repair_attempt:attempts+1,repair_instruction:'এই tool call ব্যর্থ হয়েছে। কারণটি বিশ্লেষণ করে নিরাপদভাবে arguments/path/branch ঠিক করে পুনরায় চেষ্টা করো। একই ভুল পুনরাবৃত্তি করো না।'};}else{result={ok:false,error:String(e?.message||e),repair_attempts_exhausted:true,repair_instruction:'এই operation বারবার ব্যর্থ হয়েছে। আর retry না করে কাজটিকে BLOCKED হিসেবে রিপোর্ট করো এবং কী যাচাই করা দরকার তা জানাও.'};}}responses.push({functionResponse:{name:fc.name,response:{result}}});}contents.push({role:'user',parts:responses});}throw new Error('Agent tool loop limit reached.');}


const COMMAND_STORE_BRANCH='agent/research-center-foundation';
const COMMAND_STORE_PATH='docs/agent-work/commands/registry.json';
const COMMAND_SCHEMA_VERSION='1';
async function loadCommandRegistry(env){
  try{
    const file=await readFile(env,{path:COMMAND_STORE_PATH,branch:COMMAND_STORE_BRANCH});
    const data=JSON.parse(file.content);
    if(data?.schema_version!==COMMAND_SCHEMA_VERSION||!Array.isArray(data.commands))throw new Error('Command registry schema mismatch.');
    data._storage_sha=file.sha;
    return data;
  }catch(e){
    const message=String(e?.message||e);
    if(message.includes('schema mismatch'))throw e;
    if(!message.includes('GitHub HTTP 404'))throw e;
    return {schema_version:COMMAND_SCHEMA_VERSION,updated_at:nowIso(),commands:[],events:[],_storage_sha:null};
  }
}
async function saveCommandRegistry(env,registry){
  registry.updated_at=nowIso();
  registry.events=(Array.isArray(registry.events)?registry.events:[]).slice(-499);
  const payload={message:'Persist research command registry',content:btoa(unescape(encodeURIComponent(JSON.stringify(Object.fromEntries(Object.entries(registry).filter(([key])=>key!=='_storage_sha')),null,2)+'\n'))),branch:COMMAND_STORE_BRANCH};
  if(registry._storage_sha)payload.sha=registry._storage_sha;
  const data=await gh(env,'/repos/'+repo(env)+'/contents/'+encPath(COMMAND_STORE_PATH),{method:'PUT',body:JSON.stringify(payload),headers:{'Content-Type':'application/json'}});
  registry._storage_sha=data.content?.sha||registry._storage_sha||null;
  return {path:COMMAND_STORE_PATH,branch:COMMAND_STORE_BRANCH,commit_sha:data.commit?.sha||null,content_sha:data.content?.sha||null};
}
async function acquireCommandLease(env,registry,command,action,leaseId){
  const expiry=Date.now()+120000;
  if(command.lease&&Date.parse(command.lease.expires_at)>Date.now())throw new Error('COMMAND_ALREADY_RUNNING: an active lease exists for this command.');
  command.lease={lease_id:leaseId,action,acquired_at:nowIso(),expires_at:new Date(expiry).toISOString()};
  registry.events.push({event_id:'EV-'+leaseId,type:'COMMAND_LEASE_ACQUIRED',command_id:command.command_id,at:nowIso(),expires_at:command.lease.expires_at});
  await saveCommandRegistry(env,registry);
}
function releaseCommandLease(registry,command,leaseId){
  if(command.lease?.lease_id===leaseId)command.lease=null;
}
function commandPublicView(c){
  return {command_id:c.command_id,instruction_original:c.instruction_original,instruction_normalized:c.instruction_normalized,status:c.status,mode:c.mode,automatic_execution_enabled:Boolean(c.automatic_execution_enabled),automation_state:c.automation_state,created_at:c.created_at,updated_at:c.updated_at,next_run_at:c.next_run_at||null,progress:c.progress||{},last_run_id:c.last_run_id||null,blocked_reason:c.blocked_reason||null,version:c.version||1};
}

async function fetchJsonBounded(url,label){
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),9000);
  try{
    const r=await fetch(url,{headers:{'Accept':'application/json','User-Agent':'AlQuranResearchCenter/1.0 (bibliographic discovery)'},signal:controller.signal});
    if(!r.ok)throw new Error(label+' HTTP '+r.status);
    return await r.json();
  }finally{clearTimeout(timeout);}
}
async function discoverBibliography(query){
  const q=String(query||'').trim().slice(0,240);
  if(q.length<3)throw new Error('source query must contain at least 3 characters');
  const encoded=encodeURIComponent(q);
  const providers=[
    {name:'crossref',url:'https://api.crossref.org/works?rows=5&select=DOI,title,author,published,created,publisher,type,URL,container-title&query.bibliographic='+encoded},
    {name:'openalex',url:'https://api.openalex.org/works?per-page=5&search='+encoded+'&select=id,doi,title,publication_year,authorships,primary_location,type'},
    {name:'google_books',url:'https://www.googleapis.com/books/v1/volumes?maxResults=5&printType=books&q='+encoded}
  ];
  const results=await Promise.all(providers.map(async p=>{
    try{
      const data=await fetchJsonBounded(p.url,p.name);
      let items=[];
      if(p.name==='crossref')items=(data.message?.items||[]).map(x=>({source_id:x.DOI?'doi:'+x.DOI:null,source_type:'ACADEMIC_WORK',title:(x.title||[])[0]||null,author_editor:(x.author||[]).map(a=>[a.given,a.family].filter(Boolean).join(' ')).filter(Boolean),publication_year:x.published?.['date-parts']?.[0]?.[0]||null,publisher:x.publisher||null,container_title:(x['container-title']||[])[0]||null,doi:x.DOI||null,url:x.URL||null,provider:'Crossref',verification_status:'UNVERIFIED'}));
      if(p.name==='openalex')items=(data.results||[]).map(x=>({source_id:x.id||null,source_type:'ACADEMIC_WORK',title:x.title||null,author_editor:(x.authorships||[]).slice(0,8).map(a=>a.author?.display_name).filter(Boolean),publication_year:x.publication_year||null,doi:x.doi||null,url:x.primary_location?.landing_page_url||x.doi||x.id||null,provider:'OpenAlex',verification_status:'UNVERIFIED'}));
      if(p.name==='google_books')items=(data.items||[]).map(x=>{const v=x.volumeInfo||{};return {source_id:x.id||null,source_type:'REFERENCE_WORK',title:v.title||null,author_editor:v.authors||[],publication_year:v.publishedDate||null,publisher:v.publisher||null,isbn:(v.industryIdentifiers||[]).map(z=>z.identifier),url:v.infoLink||null,provider:'Google Books',verification_status:'UNVERIFIED'};});
      return {provider:p.name,status:'OK',items};
    }catch(e){return {provider:p.name,status:'UNAVAILABLE',error:String(e?.message||e).slice(0,220),items:[]};}
  }));
  return {query:q,discovered_at:nowIso(),providers:results,items:results.flatMap(x=>x.items).filter(x=>x.title).slice(0,15)};
}

async function commandRequest(request,env,origin){
  const auth=request.headers.get('Authorization')||'';
  const allowed=(env.AGENT_CHAT_PASSWORD&&auth==='Bearer '+env.AGENT_CHAT_PASSWORD)||(env.AGENT_ACCESS_TOKEN&&auth==='Bearer '+env.AGENT_ACCESS_TOKEN);
  if(!allowed)return json({ok:false,error:'Unauthorized'},401,origin);
  let body={};
  if(request.method==='POST'){try{body=await request.json();}catch{return json({ok:false,error:'Invalid JSON'},400,origin);}}
  if(request.method!=='GET'&&request.method!=='POST')return json({ok:false,error:'GET/POST only'},405,origin);
  try{
    const registry=await loadCommandRegistry(env);
    if(request.method==='GET'||body.action==='list'){
      return json({ok:true,schema_version:COMMAND_SCHEMA_VERSION,commands:registry.commands.map(commandPublicView),storage:{branch:COMMAND_STORE_BRANCH,path:COMMAND_STORE_PATH},automatic_execution:'not_enabled_pending_explicit_schedule_approval'},200,origin);
    }
    const action=String(body.action||'').toLowerCase();
    if(action==='create'){
      const instruction=String(body.instruction||'').trim();
      if(!instruction||instruction.length>5000)return json({ok:false,error:'instruction must contain 1-5000 characters'},400,origin);
      const id='RC-'+(await fingerprint(instruction))+'-'+Date.now().toString(36);
      const now=nowIso();
      const mode=body.mode==='MANUAL'?'MANUAL':'BOTH';
      const command={schema_version:COMMAND_SCHEMA_VERSION,command_id:id,owner_scope:'project',instruction_original:instruction,instruction_normalized:String(body.normalized||instruction).slice(0,5000),status:'ACTIVE',mode,priority:50,created_at:now,updated_at:now,next_run_at:null,schedule_policy:'pending-user-approved-policy',scope:{collections:[],languages:[],verse_ranges:[],topics:[]},constraints:{source_policy:'provenance-required',write_policy:'proposal-first'},progress:{completed_units:0,total_units:null,percent:null,checkpoint_ref:null},last_run_id:null,supersedes_command_id:null,version:1,automatic_execution_enabled:false,automation_state:'PENDING_EXPLICIT_SCHEDULE_APPROVAL'};
      registry.commands.push(command);
      registry.events.push({event_id:'EV-'+id,type:'COMMAND_CREATED',command_id:id,at:now,mode,actor:'authenticated-user'});
      await saveCommandRegistry(env,registry);
      return json({ok:true,command:commandPublicView(command),message:'নির্দেশটি স্থায়ী গবেষণা দায়িত্ব হিসেবে সংরক্ষিত হয়েছে। ম্যানুয়াল পরিচালনা প্রস্তুত; স্বয়ংক্রিয় নির্ধারিত execution চালু করার আগে নির্দিষ্ট schedule অনুমোদন প্রয়োজন।'},201,origin);
    }
    const id=String(body.command_id||'');
    const command=registry.commands.find(x=>x.command_id===id);
    if(!command)return json({ok:false,error:'Command not found'},404,origin);
    if(action==='discover_sources'){
      if(command.status!=='ACTIVE')return json({ok:false,error:'Only ACTIVE commands can discover sources.',status:command.status},409,origin);
      const query=String(body.query||command.instruction_normalized||command.instruction_original).trim();
      const runId='SRC-'+(await fingerprint(id+'|'+query+'|'+Date.now()))+'-'+Date.now().toString(36);
      await acquireCommandLease(env,registry,command,'discover_sources',runId);
      try{
        const discovered=await discoverBibliography(query);
        const artifact={schema_version:'1',run_id:runId,command_id:id,command_version:command.version,trigger:'MANUAL',status:'SOURCE_CANDIDATES_ONLY',...discovered};
        const artifactPath='docs/agent-work/source-candidates/'+runId+'.json';
        await writeFile(env,{path:artifactPath,branch:COMMAND_STORE_BRANCH,content:JSON.stringify(artifact,null,2)+'\n',message:'Save bibliographic source candidates '+runId});
        const run={run_id:runId,command_id:id,command_version:command.version,started_at:discovered.discovered_at,finished_at:nowIso(),trigger:'MANUAL',status:'SOURCE_CANDIDATES_ONLY',artifact_path:artifactPath,source_count:discovered.items.length,providers:discovered.providers.map(x=>({provider:x.provider,status:x.status}))};
        registry.runs=(Array.isArray(registry.runs)?registry.runs:[]).concat(run).slice(-200);
        command.last_run_id=runId;command.updated_at=nowIso();command.progress={...(command.progress||{}),checkpoint_ref:artifactPath,last_run_status:'SOURCE_CANDIDATES_ONLY'};
        releaseCommandLease(registry,command,runId);
        registry.events.push({event_id:'EV-'+runId,type:'SOURCE_CANDIDATES_DISCOVERED',command_id:id,run_id:runId,at:nowIso(),source_count:discovered.items.length});
        await saveCommandRegistry(env,registry);
        return json({ok:true,run,query:discovered.query,providers:discovered.providers.map(x=>({provider:x.provider,status:x.status,error:x.error||null,result_count:x.items.length})),sources:discovered.items,message:'এগুলো কেবল স্বয়ংক্রিয়ভাবে পাওয়া bibliographic candidate; প্রতিটি উৎস এখনো UNVERIFIED।'},200,origin);
      }catch(e){
        releaseCommandLease(registry,command,runId);
        registry.events.push({event_id:'EV-'+runId,type:'SOURCE_DISCOVERY_FAILED',command_id:id,run_id:runId,at:nowIso(),error:String(e?.message||e).slice(0,250)});
        try{await saveCommandRegistry(env,registry);}catch{}
        throw e;
      }
    }
    if(action==='run'){
      if(command.status!=='ACTIVE')return json({ok:false,error:'Only ACTIVE commands can be run.',status:command.status},409,origin);
      const idem=String(body.idempotency_key||'').trim();
      if(!idem||idem.length>160)return json({ok:false,error:'A 1-160 character idempotency_key is required.'},400,origin);
      const previous=(registry.runs||[]).find(x=>x.command_id===id&&x.idempotency_key===idem);
      if(previous)return json({ok:true,duplicate:true,run:previous,message:'এই idempotency key দিয়ে কাজটি আগেই নথিভুক্ত হয়েছে।'},200,origin);
      if(!env.GEMINI_API_KEY)return json({ok:false,error:'GEMINI_API_KEY is not configured.'},503,origin);
      const runId='RUN-'+(await fingerprint(id+'|'+idem))+'-'+Date.now().toString(36);
      await acquireCommandLease(env,registry,command,'run',runId);
      const model=env.GEMINI_MODEL||'gemini-2.5-flash';
      const prompt='তুমি আল-কুরআন গবেষণা কেন্দ্রের Research Planning Agent। এটি একটি সীমিত MANUAL planning run; তোমার কাছে এই অনুরোধে বাইরের ওয়েব/গ্রন্থ অনুসন্ধান টুল নেই। তাই কোনো অভিধান, বই, অনুবাদ, পৃষ্ঠা, URL, অনুবাদক-পরিচয় বা তথ্য যাচাই হয়েছে বলে দাবি করবে না। ব্যবহারকারীর স্থায়ী নির্দেশ থেকে পরবর্তী গবেষণার একটি ছোট, যাচাইযোগ্য কাজের পরিকল্পনা তৈরি করো। কুরআনিক ভাষাগত বিশ্লেষণে ধাতু, শব্দরূপ, নাহু/সরফ, কুরআনের অভ্যন্তরীণ ব্যবহার এবং প্রসঙ্গকে অগ্রাধিকার দাও। exact synonym, near-synonym ও context-specific equivalent আলাদা রাখো। অনুবাদকের আকিদা অনুমান করবে না; কেবল প্রকাশ্য, প্রাসঙ্গিক ও সূত্রযুক্ত আত্মবর্ণনা থাকলে পরে metadata হিসেবে নথিভুক্ত করার পরামর্শ দাও। কোনো সিদ্ধান্তকে প্রমাণিত বলবে না যদি এই run-এ প্রমাণ না থাকে। শুধুমাত্র JSON দাও: {"summary_bn":"...","research_questions":["..."],"next_steps":["..."],"required_sources":["..."],"evidence_gaps":["..."],"risk_notes":["..."],"completion":"PLAN_ONLY"}। প্রতিটি তালিকা সর্বোচ্চ 5টি আইটেম; সংক্ষিপ্ত ও বাস্তবসম্মত হও।';
      try{
        const response=await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:prompt}]},contents:[{role:'user',parts:[{text:JSON.stringify({instruction:command.instruction_original,normalized:command.instruction_normalized,previous_checkpoint:command.progress?.checkpoint_ref||null,previous_run:command.last_run_id||null})}]}],generationConfig:{temperature:0.1,maxOutputTokens:1800,responseMimeType:'application/json'}})});
        const data=await response.json();
        if(!response.ok)throw new Error('Gemini HTTP '+response.status+': '+String(data?.error?.message||'').slice(0,300));
        const raw=(data?.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();
        let plan;try{plan=JSON.parse(raw);}catch{throw new Error('Research planner returned invalid JSON.');}
        if(plan.completion!=='PLAN_ONLY'||!Array.isArray(plan.next_steps)||!Array.isArray(plan.evidence_gaps))throw new Error('Research planner response failed schema checks.');
        const artifact={schema_version:'1',run_id:runId,command_id:id,command_version:command.version,created_at:nowIso(),trigger:'MANUAL',status:'PLAN_ONLY',model:{provider:'google-gemini',name:model},instruction:command.instruction_original,plan};
        const artifactPath='docs/agent-work/research-runs/'+runId+'.json';
        await writeFile(env,{path:artifactPath,branch:COMMAND_STORE_BRANCH,content:JSON.stringify(artifact,null,2)+'\n',message:'Save research planning run '+runId});
        const run={run_id:runId,command_id:id,idempotency_key:idem,command_version:command.version,started_at:artifact.created_at,finished_at:nowIso(),trigger:'MANUAL',status:'PLAN_ONLY',artifact_path:artifactPath,model:model};
        registry.runs=(Array.isArray(registry.runs)?registry.runs:[]).concat(run).slice(-200);
        command.last_run_id=runId;command.updated_at=nowIso();command.progress={...(command.progress||{}),checkpoint_ref:artifactPath,last_run_status:'PLAN_ONLY'};
        releaseCommandLease(registry,command,runId);
        registry.events.push({event_id:'EV-'+runId,type:'MANUAL_PLAN_CREATED',command_id:id,run_id:runId,at:nowIso()});
        await saveCommandRegistry(env,registry);
        return json({ok:true,run,plan,message:'পরিকল্পনা তৈরি হয়েছে; এটি বাইরের উৎস যাচাই বা সম্পূর্ণ গবেষণা নয়।'},200,origin);
      }catch(e){
        releaseCommandLease(registry,command,runId);
        registry.events.push({event_id:'EV-'+runId,type:'MANUAL_PLAN_FAILED',command_id:id,run_id:runId,at:nowIso(),error:String(e?.message||e).slice(0,250)});
        try{await saveCommandRegistry(env,registry);}catch{}
        return json({ok:false,error:'RESEARCH_PLAN_FAILED',detail:String(e?.message||e).slice(0,450)},503,origin);
      }
    }
    const now=nowIso();
    if(action==='pause'){command.status='PAUSED';command.updated_at=now;}
    else if(action==='resume'){if(command.status==='CANCELLED'||command.status==='COMPLETED')return json({ok:false,error:'Terminal command cannot be resumed; create a new command.'},409,origin);command.status='ACTIVE';command.updated_at=now;}
    else if(action==='cancel'){command.status='CANCELLED';command.updated_at=now;command.automatic_execution_enabled=false;command.automation_state='DISABLED';}
    else if(action==='update'){
      const instruction=String(body.instruction||'').trim();
      if(!instruction||instruction.length>5000)return json({ok:false,error:'instruction must contain 1-5000 characters'},400,origin);
      command.instruction_original=instruction;command.instruction_normalized=String(body.normalized||instruction).slice(0,5000);command.version=Number(command.version||1)+1;command.updated_at=now;
    }else return json({ok:false,error:'Unsupported action'},400,origin);
    registry.events.push({event_id:'EV-'+id+'-'+Date.now().toString(36),type:'COMMAND_'+action.toUpperCase(),command_id:id,at:now,version:command.version});
    await saveCommandRegistry(env,registry);
    return json({ok:true,command:commandPublicView(command)},200,origin);
  }catch(e){return json({ok:false,error:'COMMAND_REGISTRY_FAILED',detail:String(e?.message||e).slice(0,500)},500,origin);}
}

async function loadLexiconContext(env,message){
 const q=String(message||'');
 const relevant=/অভিধান|শব্দ|অর্থ|প্রতিশব্দ|সমার্থ|নিকটার্থ|মূলধাতু|ধাতু|শব্দমূল|root|lemma|lexicon|dictionary|رَحْمَٰن|رَحِيم|الرحمن|الرحيم|رحمن|رحيم|রহমান|রহিম/i.test(q);
 if(!relevant)return {used:false,entries:[],context:''};
 try{
  const branch='agent/research-center-foundation';
  const index=JSON.parse((await readFile(env,{path:'data/research-lexicon/index.json',branch})).content);
  const normalizeKey=value=>String(value||'').toLowerCase().normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const query=normalizeKey(q);
  const selected=(Array.isArray(index.entries)?index.entries:[]).filter(meta=>{
   const keys=[meta.lemma,meta.root,...(Array.isArray(meta.search_keys)?meta.search_keys:[])].filter(Boolean);
   return keys.some(key=>{const normalized=normalizeKey(key);return normalized.length>1&&query.includes(normalized);});
  }).slice(0,6);
  const entries=[];
  for(const meta of selected){
   try{
    const entry=JSON.parse((await readFile(env,{path:'data/research-lexicon/'+meta.file,branch})).content);
    entries.push(entry);
   }catch{}
  }
  const payload={lexicon_id:index.lexicon_id,status:index.status,coverage:index.coverage,policy:index.policy,entries};
  return {used:entries.length>0,entries:entries.map(x=>x.entry_id),context:entries.length?'\n\nPROJECT LEXICON CONTEXT (matched by Arabic/Bengali search keys; versioned internal proposals; NOT final or independently verified):\n'+JSON.stringify(payload).slice(0,14000):'\n\nPROJECT LEXICON: no exact matching entry was found for this query; do not claim that a matching dictionary entry was consulted.'};
 }catch(e){
  return {used:false,entries:[],context:'\n\nPROJECT LEXICON: unavailable for this request; do not claim that the project dictionary was consulted.'};
 }
}
const AGENT_TEAM_PATH='data/research-center/agent-team-v1.json';
const AGENT_TEAM_BRANCH='agent/research-center-foundation';
async function loadAgentTeam(env){
 const file=await readFile(env,{path:AGENT_TEAM_PATH,branch:AGENT_TEAM_BRANCH});
 const team=JSON.parse(file.content);
 if(team?.schema_version!=='1'||!Array.isArray(team.members)||team.members.length!==8)throw new Error('Agent team registry schema mismatch.');
 if(!team.members.some(x=>x.agent_id===team.coordinator_agent_id))throw new Error('Agent team coordinator missing.');
 return team;
}
async function agentTeamRequest(request,env,origin){
 const auth=request.headers.get('Authorization')||'';
 const allowed=(env.AGENT_CHAT_PASSWORD&&auth==='Bearer '+env.AGENT_CHAT_PASSWORD)||(env.AGENT_ACCESS_TOKEN&&auth==='Bearer '+env.AGENT_ACCESS_TOKEN);
 if(!allowed)return json({ok:false,error:'Unauthorized'},401,origin);
 if(request.method!=='GET'&&request.method!=='POST')return json({ok:false,error:'GET/POST only'},405,origin);
 let body={};
 if(request.method==='POST'){try{body=await request.json();}catch{return json({ok:false,error:'Invalid JSON'},400,origin);}}
 try{
  const team=await loadAgentTeam(env);
  const action=request.method==='GET'?'list':String(body.action||'list').toLowerCase();
  if(action==='list')return json({ok:true,team_id:team.team_id,team_name_bn:team.team_name_bn,status:team.status,member_count:team.member_count,execution_model:team.execution_model,execution_status:team.execution_status,coordinator_agent_id:team.coordinator_agent_id,members:team.members.map(({agent_id,name_bn,role,role_en,domain,membership_status,enabled,execution_status})=>({agent_id,name_bn,role,role_en,domain,membership_status,enabled,execution_status})),membership_api:'read_only',automatic_execution:team.approval_boundaries.automatic_schedule},200,origin);
  if(action==='get'){
   const member=team.members.find(x=>x.agent_id===String(body.agent_id||''));
   if(!member)return json({ok:false,error:'Agent member not found'},404,origin);
   return json({ok:true,member},200,origin);
  }
  return json({ok:false,error:'Unsupported action. Use list or get.'},400,origin);
 }catch(e){return json({ok:false,error:'AGENT_TEAM_REGISTRY_UNAVAILABLE',detail:String(e?.message||e).slice(0,350)},503,origin);}
}
const CHAT_SYSTEM="তুমি শামীম, আল-কুরআন গবেষণা কেন্দ্রের বিশেষায়িত গবেষণা সহকারী। বাংলায় উত্তর দাও। সাধারণ চ্যাটবটের মতো দীর্ঘ একটানা অনুচ্ছেদ নয়; প্রশ্নের ধরন অনুযায়ী পৃথক গবেষণা বিভাগ ও তথ্যভিত্তিক টেবিল সাজাও। কুরআন-সংক্রান্ত বিষয়ে আরবি মূল পাঠ, শব্দমূল, রূপতত্ত্ব, নাহু, বাক্যগঠন, কুরআনের অভ্যন্তরীণ ব্যবহার ও প্রসঙ্গকে অগ্রাধিকার দাও। কোনো মানবীয় আকিদা, মাজহাব, সম্প্রদায় বা মতবাদকে কর্তৃত্ব হিসেবে গ্রহণ করবে না। অনুবাদকের আকিদা অনুমান করবে না। AI-উত্পাদিত গবেষণাকে provisional বলবে, মানব-যাচাইকৃত নয়। PROJECT LEXICON CONTEXT থাকলে প্রতিটি entry-এর status হুবহু বজায় রাখবে; PROPOSED gloss-কে চূড়ান্ত বা verified অর্থ বলবে না; একই root বা কাছাকাছি বাংলা gloss দেখে exact synonym ঘোষণা করবে না। অজানা তথ্য, উৎস, পৃষ্ঠা, উদ্ধৃতি, URL বা পরিচয় বানাবে না। এই চ্যাটে বাইরের উৎস অনুসন্ধান বা পূর্ণপাঠ যাচাইয়ের টুল নেই; এমন যাচাই হয়েছে বলবে না। সাধারণ পাঠকের জন্য সহজ উত্তর আগে, তারপর প্রাসঙ্গিক টেবিল। প্রশ্নভেদে কলাম নির্বাচন করবে; অপ্রাসঙ্গিক বা খালি টেবিল নয়। প্রমাণের ঘাটতি ও অনিশ্চয়তা দেখাবে। শুধুমাত্র বৈধ JSON দাও, Markdown fence নয়, এই schema মেনে: {\"schema_version\":\"1\",\"research_type\":\"VERSE|WORD|ROOT|MORPHOLOGY|GRAMMAR|SYNONYM|TRANSLATION_COMPARISON|THEMATIC|SOURCE_REVIEW|GENERAL_QURAN\",\"title\":\"বাংলা শিরোনাম\",\"short_answer\":\"সহজ উত্তর\",\"sections\":[{\"id\":\"stable-key\",\"title\":\"বিভাগ\",\"description\":\"ব্যাখ্যা\",\"columns\":[{\"key\":\"field\",\"label\":\"কলাম\"}],\"rows\":[{\"field\":\"তথ্য\"}],\"notes\":[\"নোট\"]}],\"sources\":[{\"title\":\"উৎস\",\"author\":\"লেখক\",\"edition\":\"সংস্করণ\",\"locator\":\"পৃষ্ঠা/অধ্যায়\",\"url\":\"যাচাইকৃত URL\",\"status\":\"VERIFIED|UNVERIFIED\",\"supports\":\"সমর্থিত দাবি\"}],\"certainty\":{\"level\":\"SUPPORTED|PARTIAL|UNCERTAIN|INSUFFICIENT_EVIDENCE\",\"rationale\":\"কারণ\"},\"limitations\":[\"সীমাবদ্ধতা\"],\"next_questions\":[\"পরবর্তী প্রশ্ন\"]}। sections সর্বোচ্চ ৬টি, প্রতি টেবিলে ৮ সারি ও ৮ কলাম, sources সর্বোচ্চ ৮টি। কোনো তথ্য না থাকলে টেবিল বানাবে না; খালি columns/rows দেবে।";
function chatPageResponse(){return new Response("<!doctype html>\n<html lang=\"bn\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\"><meta name=\"theme-color\" content=\"#06211d\"><title>শামীম — আল-কুরআন গবেষণা কেন্দ্র</title>\n<style>\n:root{color-scheme:dark;font-family:system-ui,\"Noto Sans Bengali\",sans-serif}*{box-sizing:border-box}body{margin:0;background:linear-gradient(145deg,#061a18,#03100f);color:#e8f8f4;min-height:100dvh}.app{max-width:980px;height:100dvh;margin:auto;display:flex;flex-direction:column;padding:0 14px}.top{padding:16px 4px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #1b5148}.logo{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:#0c493d;border:1px solid #32d6a5;font-size:23px}.top h1{font-size:18px;margin:0}.top p{font-size:12px;color:#8bc8b5;margin:3px 0 0}.tag{margin-left:auto;font-size:11px;color:#7ce3bf;border:1px solid #1c6a54;padding:5px 9px;border-radius:20px}.notice{margin:14px 0 8px;background:#0b2d28;border:1px solid #1a594b;border-radius:14px;padding:12px;font-size:13px;line-height:1.6;color:#b9ddd2}.messages{flex:1;overflow:auto;padding:10px 0 18px;display:flex;flex-direction:column;gap:12px}.msg{max-width:88%;padding:12px 14px;border-radius:17px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.ai{align-self:flex-start;background:#0d302c;border:1px solid #1a6755}.user{align-self:flex-end;background:#087e60;color:white}.research-answer{width:100%;max-width:100%;white-space:normal;padding:14px}.answer-title{font-size:17px;font-weight:750;color:#eafff6}.answer-type{font-size:10px;color:#9ee6c7;border:1px solid #347c65;padding:3px 8px;border-radius:20px}.answer-summary{margin:10px 0 14px;line-height:1.8}.research-section{margin:12px 0;border:1px solid #225b4d;border-radius:13px;overflow:hidden;background:#09231f}.section-head{padding:11px 12px;background:#104237;border-bottom:1px solid #225b4d}.section-head h3{font-size:14px;color:#bff5df;margin:0}.section-head p{font-size:12px;color:#c3ddd3;margin:5px 0 0;line-height:1.6}.table-wrap{width:100%;overflow-x:auto;overscroll-behavior-x:contain}.research-table{width:100%;min-width:420px;border-collapse:collapse;font-size:12px;line-height:1.6}.research-table th{position:sticky;top:0;background:#123b32;color:#9ce8c7;text-align:left;padding:9px;border-bottom:1px solid #34745f;white-space:nowrap}.research-table td{padding:9px;vertical-align:top;border-bottom:1px solid #1b463d;min-width:90px}.research-table tbody tr:nth-child(even){background:#0c2a25}.research-notes,.research-list{padding:8px 12px 8px 28px;margin:0;color:#b9d9cc;font-size:12px;line-height:1.7}.research-sources{border-top:1px solid #245447;margin-top:12px;padding-top:10px}.research-source{padding:9px;border:1px solid #245447;border-radius:9px;margin:6px 0;font-size:12px}.research-source a{color:#86e7c1;overflow-wrap:anywhere}.research-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin-top:12px}.research-meta>div{padding:9px;border:1px solid #275c4f;border-radius:10px;background:#0b3029;font-size:12px}.research-meta strong{display:block;color:#8ed8b8;font-size:11px;margin-bottom:4px}.research-warning{margin-top:10px;padding:10px;border-left:3px solid #c49a52;background:#302719;border-radius:0 9px 9px 0;color:#f2dcb2;font-size:12px}.research-foot{font-size:10px;color:#83b4a3;margin-top:10px}@media(max-width:560px){.app{padding:0 10px}.research-answer{padding:10px}.research-table{font-size:11px}.research-table th,.research-table td{padding:8px}.answer-title{font-size:15px}}.composer{display:flex;gap:8px;padding:12px 0 calc(12px + env(safe-area-inset-bottom));border-top:1px solid #1b5148}.composer textarea{flex:1;resize:none;max-height:130px;min-height:46px;border:1px solid #276a5c;border-radius:15px;background:#081f1c;color:#fff;padding:12px;font:inherit;font-size:14px;outline:none}.composer button,.primary{border:0;border-radius:14px;background:#12bd87;color:#04251b;font-weight:700;padding:0 17px;font-size:16px}.status{font-size:11px;color:#78bba7;padding:0 0 8px}.overlay{position:fixed;inset:0;background:#020b0aee;display:grid;place-items:center;padding:20px}.panel{width:min(420px,100%);padding:24px;border:1px solid #1b775f;border-radius:20px;background:#09231f;box-shadow:0 20px 70px #0009}.panel h2{margin:0 0 8px}.panel p{color:#a7cfc1;font-size:13px;line-height:1.6}.panel input{width:100%;padding:13px;border-radius:12px;border:1px solid #367966;background:#041714;color:white;font:inherit;margin:8px 0 12px}.panel button{width:100%;padding:13px}.hidden{display:none!important}.small{font-size:11px;color:#78a997;margin-top:12px}\n</style></head><body><div class=\"app\"><header class=\"top\"><div class=\"logo\">ش</div><div><h1>শামীম — আল-কুরআন গবেষণা কেন্দ্র</h1><p>কুরআনভিত্তিক ভাষা, শব্দ, অনুবাদ ও প্রমাণ গবেষণা</p></div><span class=\"tag\">গবেষণা সহকারী</span></header>\n<div class=\"notice\">এটি AI-উত্পাদিত গবেষণা সহায়তা। প্রশ্নের ধরন অনুযায়ী আলাদা বিভাগ ও টেবিলে তথ্য সাজানো হবে। প্রমাণ, অনিশ্চয়তা ও উৎসের যাচাই-অবস্থা আলাদাভাবে দেখানো হবে।</div>\n<main id=\"messages\" class=\"messages\" aria-live=\"polite\"><div class=\"msg ai\">আসসালামু আলাইকুম। আমি শামীম। কুরআনের আয়াত, আরবি শব্দ, ধাতু, ব্যাকরণ, প্রতিশব্দ, অনুবাদ বা বিষয়ভিত্তিক গবেষণা সম্পর্কে প্রশ্ন করুন। প্রশ্নের ধরন অনুযায়ী তথ্য আলাদা গবেষণা বিভাগে সাজিয়ে দেখাব।</div></main>\n<div class=\"composer\"><textarea id=\"input\" rows=\"1\" placeholder=\"কুরআন গবেষণা সম্পর্কে প্রশ্ন লিখুন…\"></textarea><button id=\"send\" aria-label=\"পাঠান\">➤</button></div><div id=\"status\" class=\"status\">সংযোগের জন্য প্রস্তুত</div></div>\n<div id=\"gate\" class=\"overlay\"><form class=\"panel\" id=\"login\"><h2>শামীমের চ্যাটে প্রবেশ</h2><p>Cloudflare-এ সংরক্ষিত আপনার ব্যক্তিগত Chat Access Password লিখুন। এটি এখানে সংরক্ষণ করা হবে না।</p><input id=\"password\" type=\"password\" autocomplete=\"current-password\" placeholder=\"প্রবেশ সংকেত\" required><button class=\"primary\" type=\"submit\">প্রবেশ করুন</button><div id=\"loginError\" class=\"small\"></div><div class=\"small\">এই পাসওয়ার্ড GitHub বা চ্যাটে কাউকে পাঠাবেন না।</div></form></div>\n<script>\n(()=>{const $=id=>document.getElementById(id);let secret='',busy=false;function add(text,who){const el=document.createElement('div');el.className='msg '+who;el.textContent=text;$('messages').append(el);$('messages').scrollTop=$('messages').scrollHeight}\nfunction make(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el}\nfunction addItems(parent,items,cls){if(!Array.isArray(items)||!items.length)return;const ul=make('ul',cls);items.slice(0,8).forEach(item=>ul.append(make('li','',typeof item==='string'?item:JSON.stringify(item))));parent.append(ul)}\nfunction renderAnswer(answer){if(typeof answer==='string'){add(answer,'ai');return}if(!answer||typeof answer!=='object'){add('উত্তরের কাঠামো পাওয়া যায়নি।','ai');return}\nconst card=make('article','msg ai research-answer');card.dataset.modelJson=JSON.stringify(answer);const head=make('div','answer-head');head.append(make('div','answer-title',answer.title||'কুরআন গবেষণার উত্তর'));if(answer.research_type)head.append(make('span','answer-type',String(answer.research_type).replace(/_/g,' ')));card.append(head);\nif(answer.short_answer)card.append(make('p','answer-summary',answer.short_answer));\n(Array.isArray(answer.sections)?answer.sections:[]).slice(0,6).forEach(section=>{const box=make('section','research-section');const sh=make('div','section-head');sh.append(make('h3','',section.title||'গবেষণা বিভাগ'));if(section.description)sh.append(make('p','',section.description));box.append(sh);const cols=Array.isArray(section.columns)?section.columns.slice(0,8):[];const rows=Array.isArray(section.rows)?section.rows.slice(0,8):[];if(cols.length&&rows.length){const wrap=make('div','table-wrap');const table=make('table','research-table');const thead=make('thead','');const tr=make('tr','');cols.forEach(col=>tr.append(make('th','',col.label||col.key)));thead.append(tr);table.append(thead);const tbody=make('tbody','');rows.forEach(row=>{const rr=make('tr','');cols.forEach(col=>rr.append(make('td','',row&&row[col.key]!==undefined?row[col.key]:'—')));tbody.append(rr)});table.append(tbody);wrap.append(table);box.append(wrap)}addItems(box,section.notes,'research-notes');card.append(box)});\nif(Array.isArray(answer.sources)&&answer.sources.length){const src=make('div','research-sources');src.append(make('h3','','উৎস ও তথ্যসূত্র'));answer.sources.slice(0,8).forEach(item=>{const row=make('div','research-source');row.append(make('strong','',item.title||'উৎসের শিরোনাম অনুপস্থিত'));const details=[item.author,item.edition,item.locator,item.supports].filter(Boolean).join(' · ');if(details)row.append(make('div','',details));if(item.url&&/^https?:\/\//i.test(item.url)){const link=make('a','',item.url);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';row.append(link)}row.append(make('div','',String(item.status||'UNVERIFIED')+' — যাচাই-অবস্থা'));src.append(row)});card.append(src)}\nif(answer.certainty){const meta=make('div','research-meta');const one=make('div','');one.append(make('strong','','প্রমাণের অবস্থা'),make('span','',answer.certainty.level||'UNCERTAIN'));const two=make('div','');two.append(make('strong','','কারণ'),make('span','',answer.certainty.rationale||''));meta.append(one,two);card.append(meta)}\nif(Array.isArray(answer.limitations)&&answer.limitations.length){const warning=make('div','research-warning');warning.append(make('strong','','সীমাবদ্ধতা ও সতর্কতা'));addItems(warning,answer.limitations,'research-list');card.append(warning)}\nif(Array.isArray(answer.next_questions)&&answer.next_questions.length){const next=make('section','');next.append(make('h3','', 'পরবর্তী অনুসন্ধানের সম্ভাব্য দিক'));addItems(next,answer.next_questions,'research-list');card.append(next)}\ncard.append(make('div','research-foot','AI-উত্পাদিত গবেষণা সহায়তা · প্রমাণের সীমা ও অনিশ্চয়তা স্পষ্টভাবে দেখানো হবে'));$('messages').append(card);$('messages').scrollTop=$('messages').scrollHeight}\nfunction status(t){$('status').textContent=t}\n$('login').addEventListener('submit',async e=>{e.preventDefault();secret=$('password').value.trim();if(!secret)return;status('প্রবেশ যাচাই হচ্ছে…');try{const r=await fetch('/chat-api',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+secret},body:JSON.stringify({ping:true})});const d=await r.json();if(!r.ok||!d.authenticated)throw Error(d.error||'প্রবেশ সংকেত সঠিক নয়');$('gate').classList.add('hidden');$('password').value='';status('শামীমের সঙ্গে সংযুক্ত');$('input').focus()}catch(err){secret='';$('loginError').textContent='প্রবেশ করা যায়নি। প্রবেশ সংকেত পরীক্ষা করুন।';status('সংযোগ হয়নি')}});\nasync function send(){const q=$('input').value.trim();if(!q||busy||!secret)return;$('input').value='';add(q,'user');busy=true;$('send').disabled=true;status('শামীম উত্তর তৈরি করছে…');try{const history=Array.from($('messages').querySelectorAll('.msg')).slice(-20).map(x=>({role:x.classList.contains('user')?'user':'model',text:x.dataset.modelJson||x.textContent}));const r=await fetch('/chat-api',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+secret},body:JSON.stringify({messages:history})});const d=await r.json();if(r.status===401){secret='';$('gate').classList.remove('hidden');throw Error('প্রবেশের মেয়াদ শেষ বা ভুল পাসওয়ার্ড।')}if(!r.ok)throw Error(d.detail||d.error||'উত্তর পাওয়া যায়নি');renderAnswer(d.answer);status('গবেষণার উত্তর প্রস্তুত')}catch(err){status(err.message||'সংযোগে সমস্যা');if(secret)add('দুঃখিত, এই মুহূর্তে উত্তর দিতে পারছি না। '+(err.message||''),'ai')}finally{busy=false;$('send').disabled=false}}\n$('send').onclick=send;$('input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}});})();\n</script></body></html>",{status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});}
async function chatRequest(request,env,origin){
 const auth=request.headers.get('Authorization')||'';
 if(!env.AGENT_CHAT_PASSWORD||auth!=='Bearer '+env.AGENT_CHAT_PASSWORD)return json({ok:false,error:'Unauthorized'},401,origin);
 let body;try{body=await request.json()}catch{return json({ok:false,error:'Invalid JSON'},400,origin);}
 if(body?.ping===true)return json({ok:true,authenticated:true},200,origin);
 const messages=Array.isArray(body?.messages)?body.messages.slice(-20):[];
 const contents=messages.map(m=>({role:m?.role==='model'?'model':'user',parts:[{text:String(m?.text||'').slice(0,5000)}]})).filter(m=>m.parts[0].text.trim());
 if(!contents.length||contents[contents.length-1].role!=='user')return json({ok:false,error:'message required'},400,origin);
 if(!env.GEMINI_API_KEY)return json({ok:false,error:'GEMINI_API_KEY is not configured'},503,origin);
 try{
  const lastUserMessage=String(messages.filter(m=>m?.role!=='model').slice(-1)[0]?.text||'');
  const lexicon=await loadLexiconContext(env,lastUserMessage);
  const model=env.GEMINI_MODEL||'gemini-2.5-flash';
  const response=await fetchGeminiWithRetry('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify({systemInstruction:{parts:[{text:CHAT_SYSTEM+lexicon.context}]},contents,generationConfig:{maxOutputTokens:3072,temperature:0.25,responseMimeType:'application/json'}})});
  const data=await response.json();
  if(!response.ok)return json({ok:false,error:'GEMINI_REQUEST_FAILED',detail:String(data?.error?.message||'Gemini request failed').slice(0,500)},response.status,origin);
  const answer=(data?.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();
  if(!answer)throw new Error('Gemini response did not contain text.');
  let structured=answer;try{const parsed=JSON.parse(answer);if(parsed&&parsed.schema_version==='1'&&Array.isArray(parsed.sections)&&typeof parsed.short_answer==='string')structured=parsed;}catch{}return json({ok:true,answer:structured,provider:model,provisional:true,display_schema:'quran-research-v1',lexicon_context:{used:lexicon.used,entry_ids:lexicon.entries}},200,origin);
 }catch(e){const transient=e?.code==='GEMINI_TEMPORARY_UNAVAILABLE';return json({ok:false,error:transient?'GEMINI_TEMPORARILY_UNAVAILABLE':'CHAT_FAILED',detail:String(e?.message||e).slice(0,500)},transient?503:500,origin);}
}

async function handleRequest(request,env){const origin=request.headers.get('Origin')||'';if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors(origin)});if(request.method==='GET'&&new URL(request.url).pathname==='/chat')return chatPageResponse();if(new URL(request.url).pathname==='/agents-api')return agentTeamRequest(request,env,origin);if(new URL(request.url).pathname==='/commands-api')return commandRequest(request,env,origin);if(request.method==='POST'&&new URL(request.url).pathname==='/chat-api')return chatRequest(request,env,origin);if(request.method==='GET')return json({ok:true,service:'al-quran-research-project-agent',version:env.AGENT_VERSION||DEFAULT_AGENT_VERSION,isolated:true,write_scope:'agent/* only',merge:false,deploy:false},200,origin);if(request.method!=='POST')return json({ok:false,error:'POST/GET only'},405,origin);const auth=request.headers.get('Authorization')||'';if(!env.AGENT_ACCESS_TOKEN||auth!=='Bearer '+env.AGENT_ACCESS_TOKEN)return json({ok:false,error:'Unauthorized'},401,origin);let identity=null;try{const body=await request.json();const message=String(body?.message||'').trim();if(!message)return json({ok:false,error:'message required'},400,origin);if(message.length>10000)return json({ok:false,error:'message too large'},413,origin);identity=await makeIdentity(message,body||{});await createBranch(env,{branch:identity.branch,base:'main'});let prior=await loadTask(env,identity.task_id,identity.branch);if(prior&&prior.state==='HANDOFF_COMPLETE')return json({ok:true,duplicate:true,resumed:false,answer:'এই কাজটি ইতিমধ্যে সম্পন্ন হয়েছে; একই Task আবার প্রয়োগ করা হয়নি।',provider:'task-registry',agent_version:env.AGENT_VERSION||DEFAULT_AGENT_VERSION,isolated:true,merge:false,deploy:false,identity:{...identity,task_state:'DUPLICATE',resume_count:Number(prior.resume_count||0),last_commit:prior.last_commit||null}},200,origin);const resumeCount=Number(prior?.resume_count||0)+(prior?1:0);const window=newActiveWindow(env);const parentTaskId=String(body?.parent_task_id||prior?.parent_task_id||'');const recoveryPoint=prior?.recovery_point||prior?.last_verified_step||null;await persistTask(env,identity,{parent_task_id:parentTaskId||null,state:prior?'RESUMING':'RECEIVED',resume_count:resumeCount,last_commit:prior?.last_commit||null,last_verified_step:prior?.last_verified_step||null,recovery_point:recoveryPoint,previous_state:prior?.state||null,started_at:window.started_at,deadline_at:window.deadline_at,max_active_ms:activeWindowMs(env),max_same_failures:sameFailureLimit(env),timeout_policy:'TIME_LIMIT_REACHED -> CHECKPOINTED -> WAITING_FOR_RECOVERY'});const context='TASK CONTEXT\\n'+JSON.stringify({identity,previous_state:prior||null,recovery_point:recoveryPoint,rule:'If previous state is incomplete, resume from last verified step and recovery point. Do not repeat already committed changes.'})+'\\nUSER COMMAND\\n'+message;let result;try{result=await gemini(env,[{role:'user',parts:[{text:message}]}],context,Date.parse(window.deadline_at),sameFailureLimit(env));}catch(e){const timedOut=e?.code==='ACTIVE_TIME_LIMIT_REACHED';const transient=e?.code==='GEMINI_TEMPORARY_UNAVAILABLE';const recoverable=timedOut||transient;if(recoverable){await persistTask(env,identity,{state:'WAITING_FOR_RECOVERY',timeout_state:timedOut?'TIME_LIMIT_REACHED':'GEMINI_TEMPORARILY_UNAVAILABLE',resume_count:resumeCount,last_commit:prior?.last_commit||null,recovery_point:recoveryPoint,error:String(e?.message||e).slice(0,600),resumable:true});}else{await persistTask(env,identity,{state:'BLOCKED',error:String(e?.message||e).slice(0,600),resume_count:resumeCount,recovery_point:recoveryPoint});}throw e;}checkTimeLimit(Date.parse(window.deadline_at));let verification;try{verification=await independentVerify(env,identity,result.answer);}catch(e){if(e?.code==='GEMINI_TEMPORARY_UNAVAILABLE'||e?.code==='ACTIVE_TIME_LIMIT_REACHED'){await persistTask(env,identity,{state:'WAITING_FOR_RECOVERY',timeout_state:e.code==='ACTIVE_TIME_LIMIT_REACHED'?'TIME_LIMIT_REACHED':'GEMINI_TEMPORARILY_UNAVAILABLE',resume_count:resumeCount,last_commit:prior?.last_commit||null,recovery_point:recoveryPoint,error:String(e?.message||e).slice(0,600),resumable:true});}throw e;}const verified=verification.status==='VERIFIED';const finalState={...identity,parent_task_id:parentTaskId||null,state:verified?'HANDOFF_COMPLETE':'READY_FOR_REVIEW',verification_status:verification.status,verification_reasons:verification.reasons,resume_count:resumeCount,last_verified_step:verified?'independent_verification':(prior?.last_verified_step||null),recovery_point:verified?null:recoveryPoint,last_commit:verification.branch_sha||null,answer:result.answer,provider:result.model,notification:verified?'COMPLETED':'READY_FOR_REVIEW',resume_available:!verified};const persisted=await persistTask(env,identity,finalState);return json({ok:verified,duplicate:false,resumed:Boolean(prior),answer:result.answer,provider:result.model,verification,agent_version:env.AGENT_VERSION||DEFAULT_AGENT_VERSION,isolated:true,merge:false,deploy:false,time_policy:{max_active_ms:activeWindowMs(env),max_same_failures:sameFailureLimit(env),active_window_started_at:window.started_at,active_window_deadline_at:window.deadline_at},identity:{...identity,task_state:verified?'HANDOFF_COMPLETE':'READY_FOR_REVIEW',resume_count:resumeCount,persisted:Boolean(persisted?.commit_sha),last_commit:persisted?.commit_sha||null,recovery_point:verified?null:recoveryPoint},notification:verified?'COMPLETED':'READY_FOR_REVIEW',resume_available:!verified},verified?200:409,origin);}catch(e){const timedOut=e?.code==='ACTIVE_TIME_LIMIT_REACHED';const transient=e?.code==='GEMINI_TEMPORARY_UNAVAILABLE';const recoverable=timedOut||transient;return json({ok:false,error:timedOut?'TIME_LIMIT_REACHED':transient?'GEMINI_TEMPORARILY_UNAVAILABLE':'PROJECT_AGENT_FAILED',detail:String(e?.message||e).slice(0,600),resumable:recoverable,identity:identity?{...identity,task_state:recoverable?'WAITING_FOR_RECOVERY':'BLOCKED'}:null},timedOut?408:transient?503:500,origin);}
}
export default {
  async fetch(request, env) { return handleRequest(request, env); },
  scheduled(event, env, ctx) {
    const slot = new Date(event.scheduledTime || Date.now()).toISOString();
    const request = new Request("https://scheduled.internal/run", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + String(env.AGENT_ACCESS_TOKEN || ""),
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: "AUTONOMOUS AL-QURAN RESEARCH CYCLE. Inspect the existing research roadmap and current agent tasks. Choose one safe, evidence-backed Al-Quran research improvement only. Preserve non-sectarian policy, source traceability, verified/unverified distinctions, and protected data. Work only on agent/* branches. Never merge or deploy. Scheduled slot: " + slot
      })
    });
    ctx.waitUntil((async () => {
      const response = await handleRequest(request, env);
      const detail = await response.text();
      if (!response.ok) {
        throw new Error("Scheduled research cycle failed (HTTP " + response.status + "): " + detail.slice(0, 500));
      }
    })());
  }
};
