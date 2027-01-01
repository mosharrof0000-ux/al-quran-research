/**
 * Controlled self-evolution governance primitives.
 *
 * This module does not generate code, execute patches, deploy, or write to D1.
 * It governs proposals and benchmark revisions in an isolated experiment.
 */
export const SELF_EVOLUTION_GOVERNANCE_VERSION = '1.0.0';
export const EVOLUTION_MODES = Object.freeze(['manual', 'automatic']);

const PROTECTED_PATHS = [
  /^data\//,
  /^database\//,
  /^migrations\//,
  /^backend\/migrations\//,
  /^\.github\/workflows\//,
  /(?:^|\/)wrangler\.(?:jsonc|toml)$/,
  /^AI_INSTRUCTIONS\.md$/,
  /^AI_ENTRY_PROTOCOL\.md$/,
  /^backend\/self-evolution-governance\.js$/,
  /^scripts\/test-self-evolution-governance\.mjs$/
];

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function finiteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

export function normalizeEvolutionMode(mode = 'manual') {
  if (!EVOLUTION_MODES.includes(mode)) {
    throw new TypeError('Evolution mode must be manual or automatic.');
  }
  return mode;
}

/**
 * Automatic means automatic proposal validation and benchmark execution only.
 * It never means automatic merge, production deployment, or D1 mutation.
 */
export function describeEvolutionMode(mode = 'manual') {
  const normalized = normalizeEvolutionMode(mode);
  return normalized === 'manual'
    ? {
        mode: normalized,
        proposal_creation: 'user_or_operator_initiated',
        validation: 'on_request',
        production_release: 'explicit_human_approval_required'
      }
    : {
        mode: normalized,
        proposal_creation: 'eligible_experimental_agent_or_operator',
        validation: 'automatic_in_isolated_sandbox',
        production_release: 'explicit_human_approval_required'
      };
}

/** Deny changes to canonical research data, migrations and production deploy controls. */
export function inspectEvolutionFileScope(paths = []) {
  if (!Array.isArray(paths) || paths.length === 0) {
    return { allowed: false, blocked_paths: [], reason: 'NO_CHANGED_PATHS' };
  }
  const blocked = paths.filter(path =>
    !nonEmpty(path) || path.startsWith('/') || path.split('/').includes('..') ||
    PROTECTED_PATHS.some(pattern => pattern.test(path))
  );
  return {
    allowed: blocked.length === 0,
    blocked_paths: blocked,
    reason: blocked.length ? 'PROTECTED_PROJECT_ASSET_OR_DEPLOYMENT_CONTROL' : 'EXPERIMENTAL_CODE_SCOPE'
  };
}

/**
 * Benchmark revisions are additive and versioned. Callers must append a new
 * revision; this function deliberately has no update/delete operation.
 */
export function createBenchmarkRevision({
  benchmarkId,
  version,
  parentVersion = null,
  criteria,
  rationale,
  author = 'AI_PROPOSAL',
  createdAt = new Date().toISOString()
} = {}) {
  if (!nonEmpty(benchmarkId) || !/^\d+\.\d+\.\d+$/.test(String(version || ''))) {
    throw new TypeError('A benchmark id and semantic version are required.');
  }
  if (!Array.isArray(criteria) || criteria.length === 0 ||
      criteria.some(item => !nonEmpty(item?.id) || !nonEmpty(item?.description))) {
    throw new TypeError('At least one named benchmark criterion is required.');
  }
  if (!nonEmpty(rationale)) {
    throw new TypeError('A reasoned explanation is required for every benchmark revision.');
  }
  return Object.freeze({
    benchmark_id: benchmarkId,
    version,
    parent_version: parentVersion,
    criteria: criteria.map(item => Object.freeze({
      id: item.id,
      description: item.description,
      weight: finiteNumber(item.weight) && item.weight > 0 ? item.weight : 1
    })),
    rationale,
    author,
    created_at: createdAt,
    change_kind: 'ADDITIVE_VERSIONED_REVISION',
    prior_results_retained: true
  });
}

/** Compare runs under their own versioned criteria; never silently mix scores. */
export function compareBenchmarkRuns({ baselineRun, candidateRun } = {}) {
  if (!baselineRun || !candidateRun ||
      !nonEmpty(baselineRun.benchmark_version) ||
      !nonEmpty(candidateRun.benchmark_version) ||
      !finiteNumber(baselineRun.score) || !finiteNumber(candidateRun.score)) {
    throw new TypeError('Both benchmark runs need a version and numeric score.');
  }
  const sameCriteria = baselineRun.benchmark_version === candidateRun.benchmark_version;
  return {
    comparable: sameCriteria,
    comparison_type: sameCriteria ? 'SAME_CRITERIA' : 'CROSS_VERSION_WITH_DISCLOSED_CRITERIA_CHANGE',
    baseline: {
      benchmark_version: baselineRun.benchmark_version,
      score: baselineRun.score,
      result_id: baselineRun.result_id || null
    },
    candidate: {
      benchmark_version: candidateRun.benchmark_version,
      score: candidateRun.score,
      result_id: candidateRun.result_id || null
    },
    score_delta: candidateRun.score - baselineRun.score,
    prior_result_preserved: true,
    interpretation: sameCriteria
      ? 'Scores use the same benchmark version.'
      : 'Scores use different criteria and must not be presented as a like-for-like improvement.'
  };
}

/**
 * Evaluates a proposed self-change. AI may challenge criteria and submit
 * alternative versions, but a changed benchmark cannot erase the old result.
 */
export function evaluateEvolutionCandidate({
  mode = 'manual',
  branch,
  changedPaths = [],
  testsPassed,
  securityChecksPassed,
  invariantChecks = {},
  benchmarkRevision = null,
  baselineRun = null,
  candidateRun = null,
  productionApproval = false
} = {}) {
  const normalizedMode = normalizeEvolutionMode(mode);
  const scope = inspectEvolutionFileScope(changedPaths);
  const invariantFailures = Object.entries(invariantChecks)
    .filter(([, passed]) => passed !== true)
    .map(([name]) => name);
  const isSandboxBranch = nonEmpty(branch) &&
    /^(?:experiment|sandbox|self-evolution)\//.test(branch) &&
    branch !== 'main';
  const benchmarkComparison = baselineRun && candidateRun
    ? compareBenchmarkRuns({ baselineRun, candidateRun })
    : null;
  const failures = [];
  if (!isSandboxBranch) failures.push('SANDBOX_BRANCH_REQUIRED');
  if (!scope.allowed) failures.push('PROTECTED_FILE_SCOPE');
  if (testsPassed !== true) failures.push('TESTS_NOT_PASSED');
  if (securityChecksPassed !== true) failures.push('SECURITY_CHECKS_NOT_PASSED');
  if (invariantFailures.length) failures.push('PROJECT_INVARIANTS_NOT_PASSED');
  if ((baselineRun && candidateRun) && !benchmarkComparison) failures.push('BENCHMARK_COMPARISON_INVALID');
  if (benchmarkRevision && benchmarkRevision.prior_results_retained !== true) {
    failures.push('BENCHMARK_HISTORY_MUST_BE_PRESERVED');
  }
  if (benchmarkRevision && !nonEmpty(benchmarkRevision.rationale)) {
    failures.push('BENCHMARK_CHANGE_RATIONALE_REQUIRED');
  }
  if (failures.length) {
    return {
      governance_version: SELF_EVOLUTION_GOVERNANCE_VERSION,
      mode: normalizedMode,
      status: 'REJECTED',
      failures,
      invariant_failures: invariantFailures,
      scope,
      benchmark_comparison: benchmarkComparison,
      production_release: 'BLOCKED'
    };
  }
  return {
    governance_version: SELF_EVOLUTION_GOVERNANCE_VERSION,
    mode: normalizedMode,
    status: productionApproval ? 'ELIGIBLE_FOR_APPROVED_RELEASE' : 'AWAITING_HUMAN_APPROVAL',
    failures: [],
    invariant_failures: [],
    scope,
    benchmark_revision: benchmarkRevision || null,
    benchmark_comparison: benchmarkComparison,
    ai_may_argue_for_criteria_change: true,
    old_benchmark_results_retained: true,
    production_release: productionApproval ? 'APPROVAL_RECORDED' : 'EXPLICIT_APPROVAL_REQUIRED',
    automatic_merge: false,
    automatic_production_deploy: false,
    d1_mutation: false
  };
}
