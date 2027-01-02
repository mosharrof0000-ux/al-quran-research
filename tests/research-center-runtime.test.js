import test from 'node:test';
import assert from 'node:assert/strict';
import { executeResearchTeam } from '../backend/research-center-runtime.js';

test('runs coordinator, relevant specialist, provenance, evaluator and curator per request', async () => {
  const calls = [];
  const result = await executeResearchTeam({
    message: 'আরবি শব্দের root ও morphology বিশ্লেষণ',
    routing: { intent: 'root', intents: ['root', 'morphology', 'word'] },
    runModel: async (_prompt, task) => { calls.push(task.role); return 'AI-generated provisional linguistic finding'; }
  });
  assert.equal(result.runtime_status, 'EVALUATED_PROVISIONAL', JSON.stringify({ report: result.execution_report, roles: result.role_results.map(role => ({ role: role.role, findings: role.findings })) }));
  assert.ok(calls.includes('coordinator'));
  assert.ok(calls.includes('arabic_linguistics'));
  assert.ok(calls.includes('independent_evaluator'));
  assert.ok(calls.includes('knowledge_curator'));
  assert.equal(result.execution_report.failed_roles.length, 0);
  assert.ok(result.execution_report.executed_roles.length >= 5);
});

test('does not start evaluator when a specialist fails and reports truthful execution', async () => {
  const result = await executeResearchTeam({
    message: 'root',
    routing: { intent: 'root' },
    runModel: async (_prompt, task) => {
      if (task.role === 'arabic_linguistics') throw new Error('fixture failure');
      return 'provisional';
    }
  });
  assert.equal(result.final_answer, null);
  assert.ok(result.execution_report.failed_roles.includes('QRC-LING-002'));
  assert.ok(result.execution_report.not_started_roles.includes('QRC-EVAL-007'));
});

test('isolates role prompts and never claims source evidence by default', async () => {
  const prompts = [];
  const result = await executeResearchTeam({
    message: 'সাধারণ প্রশ্ন',
    routing: { intent: 'general' },
    runModel: async prompt => { prompts.push(prompt); return 'provisional'; }
  });
  assert.ok(prompts.every(prompt => prompt.includes('AI-generated and provisional')));
  assert.ok(result.role_results.every(role => role.uncertainties.length > 0));
});
