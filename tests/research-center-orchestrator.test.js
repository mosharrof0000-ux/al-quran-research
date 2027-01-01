import test from 'node:test';
import assert from 'node:assert/strict';
import { planResearchTeam, validateAgentResult, TEAM_ROLES } from '../backend/research-center-orchestrator.js';

test('registers all eight role contracts', () => {
  assert.equal(TEAM_ROLES.length, 8);
  assert.equal(new Set(TEAM_ROLES.map(role => role.id)).size, 8);
});

test('plans relevant specialists and always includes coordinator and governance roles', () => {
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
  assert.ok(plan.tasks.every(task => task.execution_status === 'PLANNED_NOT_EXECUTED'));
});

test('keeps a general query provisional and does not invent specialist execution', () => {
  const plan = planResearchTeam('সাধারণ প্রশ্ন', { intent: 'general' });
  assert.equal(plan.research_status, 'AI_GENERATED_PROVISIONAL');
  assert.equal(plan.guardrails.canonical_d1_write, false);
  assert.equal(plan.guardrails.automatic_schedule, false);
  assert.ok(plan.tasks.every(task => task.execution_status === 'PLANNED_NOT_EXECUTED'));
});

test('validates the structured result contract', () => {
  const good = {
    agent_id: 'QRC-LING-002',
    findings: 'প্রস্তাবিত ভাষাতাত্ত্বিক বিশ্লেষণ',
    evidence: [],
    uncertainties: ['আরও corpus evidence প্রয়োজন'],
    status: 'AI_GENERATED_PROVISIONAL',
    human_verified: false
  };
  assert.deepEqual(validateAgentResult(good, 'QRC-LING-002'), { valid: true, errors: [] });
  assert.ok(validateAgentResult({ ...good, human_verified: true }, 'QRC-LING-002').errors.includes('HUMAN_VERIFICATION_CLAIM_FORBIDDEN'));
});
