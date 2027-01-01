/* Al-Quran Research Center -> existing chatbot bridge.
 * Read-only access to the versioned Quranic Arabic–Bengali research lexicon.
 * Proposals remain proposals; this module never writes or promotes records.
 */
const RAW_BASE='https://raw.githubusercontent.com/mosharrof0000-ux/al-quran-research/agent/research-center-foundation/';
const INDEX_PATH='data/research-lexicon/index.json';
const CACHE_KEY='al-quran-research:research-center-lexicon:v1';
const MAX_ENTRIES=6;
const MAX_CONTEXT_CHARS=12000;

function normalizeKey(value){
  return String(value||'').toLowerCase().normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
function isLexiconQuestion(message){
  return /অভিধান|শব্দ|অর্থ|প্রতিশব্দ|সমার্থ|নিকটার্থ|মূলধাতু|ধাতু|শব্দমূল|root|lemma|lexicon|dictionary|رَحْمَٰن|رَحِيم|الرحمن|الرحيم|رحمن|رحيم|রহমান|রহিম/i.test(String(message||''));
}
async function loadIndex(){
  const key=new Request('https://cache.local/'+CACHE_KEY);
  try{
    const cached=await caches.default.match(key);
    if(cached){const data=await cached.json();if(data&&Array.isArray(data.entries))return data;}
  }catch{}
  const response=await fetch(RAW_BASE+INDEX_PATH,{headers:{Accept:'application/json'},cf:{cacheTtl:300}});
  if(!response.ok)throw new Error('Research lexicon index unavailable: HTTP '+response.status);
  const data=await response.json();
  if(data?.schema_version!=='1'||!Array.isArray(data.entries))throw new Error('Research lexicon index schema mismatch.');
  try{await caches.default.put(key,new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json','Cache-Control':'public, max-age=300'}}));}catch{}
  return data;
}
export async function loadResearchCenterLexicon(message){
  if(!isLexiconQuestion(message))return {used:false,entry_ids:[],context:'',status:'not_applicable'};
  try{
    const index=await loadIndex();
    const query=normalizeKey(message);
    const selected=index.entries.filter(meta=>{
      const keys=[meta.lemma,meta.root,...(Array.isArray(meta.search_keys)?meta.search_keys:[])].filter(Boolean);
      return keys.some(key=>{const normalized=normalizeKey(key);return normalized.length>1&&query.includes(normalized);});
    }).slice(0,MAX_ENTRIES);
    const entries=[];
    for(const meta of selected){
      try{
        const response=await fetch(RAW_BASE+'data/research-lexicon/'+String(meta.file||'').replace(/^\/+/,''),{headers:{Accept:'application/json'},cf:{cacheTtl:300}});
        if(!response.ok)continue;
        const entry=await response.json();
        if(entry?.entry_id===meta.entry_id)entries.push(entry);
      }catch{}
    }
    const summary={lexicon_id:index.lexicon_id,status:index.status,coverage:index.coverage,policy:index.policy,entries};
    if(!entries.length)return {used:false,entry_ids:[],context:'\n\nPROJECT RESEARCH LEXICON: no matching entry was found. Do not claim that a matching dictionary record was consulted.',status:'no_match'};
    return {
      used:true,entry_ids:entries.map(entry=>entry.entry_id),status:index.status,
      context:'\n\nPROJECT RESEARCH CENTER LEXICON CONTEXT (read-only, versioned internal proposals; NOT final or independently verified):\n'+JSON.stringify(summary).slice(0,MAX_CONTEXT_CHARS)
    };
  }catch(error){
    return {used:false,entry_ids:[],context:'\n\nPROJECT RESEARCH CENTER LEXICON: unavailable for this request; do not claim that the project dictionary was consulted.',status:'unavailable',error:String(error?.message||error).slice(0,240)};
  }
}
