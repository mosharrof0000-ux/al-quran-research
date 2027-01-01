import test from 'node:test';
import assert from 'node:assert/strict';
import { planResearchTeam, validateAgentResult, summarizeTeamExecution, TEAM_ROLES } from '../backend/research-center-orchestrator.js';

test('registers all eight role contracts', () => {
  assert.equal(TEAM_ROLES.length, 8);
  assert.equal(new Set(TEAM_ROLES.map(role => role.id)).size, 8);
});

test('plans relevant specialists with coordinator, provenance, evaluator and curator stages', () => {
  const plan = planResearchTeam('রহমান শব্দের root ও morphology', {
    intent: 'root',
    intents: ['word', 'root', 'morphology']
  });
  assert.equal(plan.execution_status, 'PLAN_ONLY');
  assert.ok(plan.selected_agent_ids.includes('QRC-COORD-001'));
  assert.ok(plan.selected_agent_ids.includes('QRC-LING-002'));
  assert.ok(plan.selected_agent_ids.includes('QRC-SOURCE-006'));
  assert.ok(plan.selected_agent_ids.includes('QRC-KNOW-008'));
  assert.ok(plan.selected_agent_ids.includes('QRC-EVAL-007'));
  assert.equal(plan.tasks.find(task => task.role === 'independent_evaluator').stage, 'EVALUATE');
  assert.ok(plan.tasks.every(task => task.execution_status === 'PLANNED_NOT_EXECUTED'));
  assert.ok(plan.tasks.every(task => Array.isArray(task.depends_on)));
});

test('general queries still receive an independent evaluation stage without claiming execution', () => {
  const plan = planResearchTeam('সাধারণ প্রশ্ন', { intent: 'general' });
  assert.equal(plan.research_status, 'AI_GENERATED_PROVISIONAL');
  assert.equal(plan.guardrails.canonical_d1_write, false);
  assert.equal(plan.guardrails.automatic_schedule, false);
  assert.ok(plan.selected_agent_ids.includes('QRC-EVAL-007'));
  assert.deepEqual(plan.execution_report.executed_roles, []);
  assert.ok(plan.tasks.every(task => task.execution_status === 'PLANNED_NOT_EXECUTED'));
});

test('validates structured evidence provenance and forbids human-verification claims', () => {
  const good = {
    agent_id: 'QRC-LING-002',
    findings: 'প্রস্তাবিত ভাষাতাত্ত্বিক বিশ্লেষণ',
    evidence: [{ source_id: 'QAC-REF-001', provenance_status: 'UNVERIFIED_SOURCE' }],
    uncertainties: ['আরও corpus evidence প্রয়োজন'],
    status: 'AI_GENERATED_PROVISIONAL',
    human_verified: false,
    provenance: []
  };
  assert.deepEqual(validateAgentResult(good, 'QRC-LING-002'), { valid: true, errors: [] });
  assert.ok(validateAgentResult({ ...good, human_verified: true }, 'QRC-LING-002').errors.includes('HUMAN_VERIFICATION_CLAIM_FORBIDDEN'));
  assert.ok(validateAgentResult({ ...good, evidence: [{ source_id: '', provenance_status: 'TRUST_ME' }] }, 'QRC-LING-002').errors.includes('EVIDENCE_0_SOURCE_ID_REQUIRED'));
});

test('execution report counts only explicit completed or failed runtime records', () => {
  const plan = planResearchTeam('আয়াত বিশ্লেষণ', { intent: 'ayah' });
  const report = summarizeTeamExecution(plan, [
    { agent_id: 'QRC-COORD-001', status: 'COMPLETED' },
    { agent_id: 'QRC-LING-002', status: 'FAILED' }
  ]);
  assert.deepEqual(report.executed_roles, ['QRC-COORD-001']);
  assert.deepEqual(report.failed_roles, ['QRC-LING-002']);
  assert.ok(report.not_started_roles.includes('QRC-EVAL-007'));
});
