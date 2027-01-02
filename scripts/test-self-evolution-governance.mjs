import assert from 'node:assert/strict';
import {
  normalizeEvolutionMode,
  describeEvolutionMode,
  inspectEvolutionFileScope,
  createBenchmarkRevision,
  compareBenchmarkRuns,
  evaluateEvolutionCandidate
} from '../backend/self-evolution-governance.js';

assert.equal(normalizeEvolutionMode('manual'), 'manual');
assert.equal(normalizeEvolutionMode('automatic'), 'automatic');
assert.throws(() => normalizeEvolutionMode('unattended'));
assert.equal(describeEvolutionMode('manual').production_release, 'explicit_human_approval_required');
assert.equal(describeEvolutionMode('automatic').validation, 'automatic_in_isolated_sandbox');
assert.equal(describeEvolutionMode('automatic').production_release, 'explicit_human_approval_required');

assert.equal(inspectEvolutionFileScope(['backend/new-engine.js']).allowed, true);
for (const path of [
  'data/fatiha-master-v1.json',
  'database/migrations/0001.sql',
  'backend/migrations/0002.sql',
  '.github/workflows/d1-provision-deploy.yml',
  '.github/workflows/self-evolution-sandbox.yml',
  'backend/wrangler.jsonc',
  'backend/wrangler.toml',
  'backend/self-evolution-governance.js',
  'scripts/test-self-evolution-governance.mjs',
  '../outside.js'
]) {
  assert.equal(inspectEvolutionFileScope([path]).allowed, false, path);
}

const revision = createBenchmarkRevision({
  benchmarkId: 'linguistic-quality',
  version: '1.1.0',
  parentVersion: '1.0.0',
  criteria: [
    { id: 'evidence_traceability', description: 'Every claim has project-record provenance.', weight: 2 },
    { id: 'linguistic_reasoning', description: 'Reasoning is explicit and internally consistent.', weight: 3 }
  ],
  rationale: 'The earlier benchmark underweighted transparent linguistic reasoning.'
});
assert.equal(revision.prior_results_retained, true);
assert.equal(revision.change_kind, 'ADDITIVE_VERSIONED_REVISION');
assert.throws(() => createBenchmarkRevision({
  benchmarkId: 'x', version: '1.0.0', criteria: [], rationale: 'No criteria'
}));

const sameVersion = compareBenchmarkRuns({
  baselineRun: { benchmark_version: '1.0.0', score: 70, result_id: 'old-1' },
  candidateRun: { benchmark_version: '1.0.0', score: 82, result_id: 'new-1' }
});
assert.equal(sameVersion.comparable, true);
assert.equal(sameVersion.score_delta, 12);
assert.equal(sameVersion.prior_result_preserved, true);

const changedVersion = compareBenchmarkRuns({
  baselineRun: { benchmark_version: '1.0.0', score: 70 },
  candidateRun: { benchmark_version: '1.1.0', score: 91 }
});
assert.equal(changedVersion.comparable, false);
assert.equal(changedVersion.comparison_type, 'CROSS_VERSION_WITH_DISCLOSED_CRITERIA_CHANGE');

const safeCandidate = {
  mode: 'automatic',
  branch: 'experiment/controlled-self-evolution-v1',
  changedPaths: ['backend/self-learning-engine.js', 'docs/CONTROLLED_SELF_EVOLUTION_V1.md'],
  testsPassed: true,
  securityChecksPassed: true,
  invariantChecks: {
    canonical_quran_data_unchanged: true,
    stored_translation_records_unchanged: true,
    external_quran_sources_disabled: true,
    provisional_labeling_preserved: true,
    independent_holdout_unchanged: true
  },
  benchmarkRevision: revision,
  baselineRun: { benchmark_version: '1.0.0', score: 70, result_id: 'baseline-1' },
  candidateRun: { benchmark_version: '1.1.0', score: 91, result_id: 'candidate-1' }
};
const pending = evaluateEvolutionCandidate(safeCandidate);
assert.equal(pending.status, 'AWAITING_HUMAN_APPROVAL');
assert.equal(pending.ai_may_argue_for_criteria_change, true);
assert.equal(pending.old_benchmark_results_retained, true);
assert.equal(pending.automatic_merge, false);
assert.equal(pending.automatic_production_deploy, false);
assert.equal(pending.d1_mutation, false);
const fakeApproval = evaluateEvolutionCandidate({
  ...safeCandidate,
  productionApproval: true
});
assert.equal(fakeApproval.status, 'AWAITING_HUMAN_APPROVAL');
assert.equal(fakeApproval.production_release, 'EXPLICIT_APPROVAL_REQUIRED');

assert.equal(evaluateEvolutionCandidate({
  ...safeCandidate,
  changedPaths: ['data/fatiha-master-v1.json']
}).status, 'REJECTED');
assert.equal(evaluateEvolutionCandidate({
  ...safeCandidate,
  invariantChecks: { canonical_quran_data_unchanged: false }
}).failures.includes('PROJECT_INVARIANTS_NOT_PASSED'), true);
assert.equal(evaluateEvolutionCandidate({
  ...safeCandidate,
  testsPassed: false
}).failures.includes('TESTS_NOT_PASSED'), true);
assert.equal(evaluateEvolutionCandidate({
  ...safeCandidate,
  branch: 'main'
}).failures.includes('SANDBOX_BRANCH_REQUIRED'), true);

console.log('PASS: controlled self-evolution modes, protected scope, versioned benchmark challenges, historical comparison, invariant gates, and approval-only release.');
