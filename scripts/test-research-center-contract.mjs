import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile('backend/project-agent/worker.js', 'utf8');
const wrangler = await readFile('backend/project-agent/wrangler.jsonc', 'utf8');
const architecture = await readFile('docs/research-center/ARCHITECTURE.md', 'utf8');
const commandContract = await readFile('docs/research-center/PERSISTENT_COMMAND_CONTRACT_V1.md', 'utf8');
const evidenceContract = await readFile('docs/research-center/RESEARCH_RUN_AND_EVIDENCE_CONTRACT_V1.md', 'utf8');
const teamContract = await readFile('docs/research-center/AGENT_TEAM_V1.md', 'utf8');

for (const route of ["'/commands-api'", "'/agents-api'"]) assert.ok(worker.includes(route), 'commands API route missing');
for (const action of ['create','pause','resume','cancel','update','run','discover_sources']) {
  assert.ok(worker.includes("action==='" + action + "'"), 'command action missing: ' + action);
}
assert.ok(worker.includes("automatic_execution_enabled:false"), 'new commands must not silently enable unattended runs');
assert.ok(worker.includes('PENDING_EXPLICIT_SCHEDULE_APPROVAL'), 'schedule approval gate missing');
assert.ok(worker.includes('acquireCommandLease') && worker.includes("method:'PUT'"), 'run lease and compare-and-swap registry writes missing');
assert.ok(worker.includes("status:'PLAN_ONLY'"), 'manual planner must remain clearly labelled PLAN_ONLY');
assert.ok(worker.includes("verification_status:'UNVERIFIED'"), 'discovered bibliography must remain unverified');
for (const provider of ['crossref','openalex','google_books']) assert.ok(worker.includes(provider), 'bibliographic provider missing: ' + provider);
assert.ok(worker.includes("const COMMAND_STORE_BRANCH='agent/research-center-foundation'"), 'registry must remain isolated');
assert.ok(wrangler.includes('"*/15 * * * *"'), 'existing cron schedule unexpectedly changed');
assert.ok(architecture.includes('Model-neutral interfaces'), 'model-neutral architecture contract missing');
assert.ok(teamContract.includes('Independent AI Evaluator') && teamContract.includes('Execution truthfulness'), 'specialist team contract missing');
assert.ok(worker.includes('async function loadAgentTeam(env)'), 'agent team registry loader missing');
assert.ok(worker.includes('async function agentTeamRequest(request,env,origin)'), 'agent team membership API missing');
assert.ok(worker.includes("if(action==='get')"), 'agent team member detail lookup missing');
assert.ok(worker.includes("path:AGENT_TEAM_PATH,branch:AGENT_TEAM_BRANCH"), 'agent team registry must load from isolated research branch');
assert.ok(commandContract.includes('PAUSED') && commandContract.includes('CANCELLED'), 'command lifecycle contract incomplete');
assert.ok(evidenceContract.includes('metadata discovery') && evidenceContract.includes('UNVERIFIED'), 'evidence provenance contract incomplete');
assert.ok(worker.includes("display_schema:'quran-research-v1'"), 'versioned chat display schema missing');
assert.ok(worker.includes('async function loadLexiconContext(env,message)'), 'project lexicon retrieval missing');
assert.ok(worker.includes("path:'data/research-lexicon/index.json'"), 'lexicon index read missing');
assert.ok(worker.includes('PROJECT LEXICON CONTEXT'), 'provisional lexicon context boundary missing');
assert.ok(worker.includes('normalizeKey=value=>'), 'multilingual lexicon search normalization missing');
assert.ok(worker.includes('no exact matching entry was found'), 'lexicon no-match honesty boundary missing');
assert.ok(worker.includes('PROPOSED gloss-কে চূড়ান্ত বা verified অর্থ বলবে না'), 'provisional lexicon status enforcement missing');
assert.ok(worker.includes("responseMimeType:'application/json'"), 'chat must request structured JSON output');
assert.ok(worker.includes('function renderAnswer(answer)'), 'structured answer renderer missing');
assert.ok(worker.includes('research-table') && worker.includes('table-wrap'), 'responsive research tables missing');
assert.ok(worker.includes('x.dataset.modelJson||x.textContent'), 'structured answer must be preserved in chat history');
assert.ok(!worker.includes('innerHTML='), 'model content must not be injected as HTML');
const presentation = await readFile('docs/research-center/ANSWER_PRESENTATION_SCHEMA_V1.md', 'utf8');
for (const type of ['Verse / ayah study','Word / lemma study','Root study','Morphology / grammar study','Synonym / Bengali equivalent study','Translation comparison','Theme / topic study','Source review']) {
  assert.ok(presentation.includes(type), 'research-specific display pattern missing: ' + type);
}
assert.ok(architecture.includes('Specialist chat presentation'), 'specialist chat presentation not in architecture');

console.log('PASS: Research Center static safety and contract checks.');
