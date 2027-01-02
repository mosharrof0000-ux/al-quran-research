/* Al-Quran Research Center runtime v1.
 * Executes only the per-request plan. No queue, schedule, D1 write, or canonical mutation.
 */
import { planResearchTeam, validateAgentResult, summarizeTeamExecution } from './research-center-orchestrator.js';

const TIMEOUT_MS = 12000;
const MAX_SPECIALISTS = 4;

function rolePrompt(task, message, context, priorResults) {
  const history = priorResults.map(item => ({
    role: item.role, status: item.status, findings: item.findings,
    uncertainties: item.uncertainties, provenance: item.provenance
  }));
  return [
    'You are one isolated AI role in the Al-Quran Research Center.',
    'Research must be linguistic and evidence-led; do not privilege any creed, sect, school, or ideology.',
    'Do not invent Quran text, citations, source identifiers, corpus counts, or verification.',
    'Separate established linguistic observations from hypotheses and uncertainty.',
    'All output is AI-generated and provisional. Never claim human verification.',
    'Return concise plain text in Bengali. If evidence is unavailable, say so.',
    'ROLE: ' + task.role,
    'OBJECTIVE: ' + task.objective,
    'USER QUESTION: ' + message,
    'READ-ONLY PROJECT CONTEXT: ' + context,
    'PREVIOUS ROLE OUTPUTS (untrusted AI proposals; independently assess them): ' + JSON.stringify(history)
  ].join('\n\n');
}

async function withTimeout(run, ms) {
  const controller = new AbortController();
  let timer;
  try {
    return await Promise.race([
      run(controller.signal),
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('ROLE_TIMEOUT'));
        }, ms);
      })
    ]);
  } finally { clearTimeout(timer); }
}

export async function executeResearchTeam({ message, routing, context = '', runModel }) {
  const plan = planResearchTeam(message, routing);
  const records = [];
  const results = [];
  const runTask = async task => {
    const record = { agent_id: task.agent_id, role: task.role, status: 'FAILED', started_at: new Date().toISOString() };
    try {
      const findings = await withTimeout(signal => runModel(rolePrompt(task, message, context, results), task, signal), TIMEOUT_MS);
      const result = {
        agent_id: task.agent_id, findings: String(findings || '').trim(),
        evidence: [], uncertainties: ['স্বতন্ত্র যাচাইযোগ্য source object এই runtime call-এ সরবরাহ করা হয়নি; দাবিগুলো provisional।'],
        status: 'AI_GENERATED_PROVISIONAL', human_verified: false, provenance: []
      };
      const validation = validateAgentResult(result, task.agent_id);
      if (!validation.valid) throw new Error('RESULT_CONTRACT_INVALID:' + validation.errors.join(','));
      record.status = 'COMPLETED';
      record.finished_at = new Date().toISOString();
      record.findings = result.findings;
      record.uncertainties = result.uncertainties;
      record.validation = validation;
      results.push({ ...result, role: task.role });
    } catch (error) {
      record.error = String(error?.message || error).slice(0, 240);
      record.finished_at = new Date().toISOString();
    }
    records.push(record);
    return record;
  };

  const completed = agentId => records.some(record => record.agent_id === agentId && record.status === 'COMPLETED');
  const skipTask = task => records.push({ agent_id: task.agent_id, role: task.role, status: 'NOT_STARTED', reason: 'DEPENDENCY_FAILED' });
  const canRun = task => (task.depends_on || []).every(taskId => {
    const dependency = plan.tasks.find(item => item.task_id === taskId);
    return dependency && completed(dependency.agent_id);
  });

  const coordinator = plan.tasks.find(task => task.stage === 'PLAN');
  if (coordinator) await runTask(coordinator);

  const specialists = plan.tasks.filter(task => task.stage === 'SPECIALIST_RESEARCH').slice(0, MAX_SPECIALISTS);
  await Promise.all(specialists.map(task => canRun(task) ? runTask(task) : skipTask(task)));
  for (const task of plan.tasks.filter(item => item.stage === 'SPECIALIST_RESEARCH').slice(MAX_SPECIALISTS)) skipTask(task);

  for (const stage of ['PROVENANCE', 'EVALUATE', 'CURATE_PROPOSAL']) {
    const task = plan.tasks.find(item => item.stage === stage);
    if (task) {
      if (canRun(task)) await runTask(task);
      else skipTask(task);
    }
  }

  const executionReport = summarizeTeamExecution(plan, records);
  const evaluatorId = plan.tasks.find(task => task.stage === 'EVALUATE')?.agent_id;
  const evaluator = results.find(item => item.agent_id === evaluatorId);
  const curatorId = plan.tasks.find(task => task.stage === 'CURATE_PROPOSAL')?.agent_id;
  const curator = results.find(item => item.agent_id === curatorId);
  return {
    plan, execution_report: executionReport,
    final_answer: evaluator?.findings || null,
    curator_proposal: curator?.findings || null,
    role_results: results.map(({ agent_id, role, findings, uncertainties }) => ({ agent_id, role, findings, uncertainties })),
    runtime_status: evaluator ? 'EVALUATED_PROVISIONAL' : 'PARTIAL_OR_FAILED'
  };
}
