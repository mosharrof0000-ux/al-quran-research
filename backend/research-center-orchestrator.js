/* Al-Quran Research Center — Eight-role orchestration contracts v1.
 * Pure planning/validation helpers. This module does not call models, enqueue work,
 * persist research, or claim that a registered role has executed.
 */
export const TEAM_ORCHESTRATOR_VERSION = '1.1.0';

export const TEAM_ROLES = Object.freeze([
  { id: 'QRC-COORD-001', key: 'coordinator', label: 'Research Director & Orchestrator', intents: ['*'] },
  { id: 'QRC-LING-002', key: 'arabic_linguistics', label: 'Arabic Linguistics Specialist', intents: ['word', 'root', 'grammar', 'morphology', 'ayah'] },
  { id: 'QRC-BNLEX-003', key: 'bengali_lexicon', label: 'Bengali Lexicon Specialist', intents: ['word', 'translation_comparison', 'root'] },
  { id: 'QRC-CORP-004', key: 'quran_corpus', label: 'Quran Corpus & Occurrence Specialist', intents: ['ayah', 'word', 'root', 'concordance'] },
  { id: 'QRC-TRANS-005', key: 'translation_comparison', label: 'Translation Comparison Specialist', intents: ['translation_comparison', 'ayah', 'word'] },
  { id: 'QRC-SOURCE-006', key: 'source_provenance', label: 'Source Discovery & Provenance Specialist', intents: ['*'] },
  { id: 'QRC-EVAL-007', key: 'independent_evaluator', label: 'Independent AI Evaluator', intents: ['*'] },
  { id: 'QRC-KNOW-008', key: 'knowledge_curator', label: 'Knowledge Curator & Version Manager', intents: ['*'] }
]);

const unique = values => [...new Set(values)];
const TASK_OUTPUT = Object.freeze(['findings', 'evidence', 'uncertainties', 'status', 'provenance']);
const EVIDENCE_STATES = new Set(['VERIFIED_SOURCE', 'UNVERIFIED_SOURCE', 'SOURCE_UNAVAILABLE', 'SECONDARY_REFERENCE']);

export function planResearchTeam(message, routing = {}) {
  const intents = unique((Array.isArray(routing.intents) ? routing.intents : [routing.intent || 'general'])
    .map(value => String(value || '').trim()).filter(Boolean));
  const normalized = intents.length ? intents : ['general'];
  const selected = TEAM_ROLES.filter(role =>
    role.key === 'coordinator' ||
    role.key === 'source_provenance' ||
    role.key === 'knowledge_curator' ||
    role.key === 'independent_evaluator' ||
    (role.intents.includes('*') === false && role.intents.some(intent => normalized.includes(intent)))
  );
  const ordered = [
    ...selected.filter(role => role.key === 'coordinator'),
    ...selected.filter(role => !['coordinator', 'source_provenance', 'independent_evaluator', 'knowledge_curator'].includes(role.key)),
    ...selected.filter(role => role.key === 'source_provenance'),
    ...selected.filter(role => role.key === 'independent_evaluator'),
    ...selected.filter(role => role.key === 'knowledge_curator')
  ];
  const tasks = ordered.map((role, index) => {
    const stage = role.key === 'coordinator' ? 'PLAN'
      : role.key === 'source_provenance' ? 'PROVENANCE'
        : role.key === 'independent_evaluator' ? 'EVALUATE'
          : role.key === 'knowledge_curator' ? 'CURATE_PROPOSAL' : 'SPECIALIST_RESEARCH';
    return {
      task_id: `QRC-TASK-${String(index + 1).padStart(3, '0')}`,
      agent_id: role.id,
      role: role.key,
      stage,
      depends_on: role.key === 'coordinator' ? []
        : role.key === 'source_provenance'
          ? ordered.filter(previous => previous.key === 'coordinator' || !['source_provenance', 'independent_evaluator', 'knowledge_curator'].includes(previous.key)).map(previous => `QRC-TASK-${String(ordered.indexOf(previous) + 1).padStart(3, '0')}`)
          : role.key === 'independent_evaluator'
            ? ordered.filter(previous => previous.key !== 'independent_evaluator' && previous.key !== 'knowledge_curator').map(previous => `QRC-TASK-${String(ordered.indexOf(previous) + 1).padStart(3, '0')}`)
            : role.key === 'knowledge_curator'
              ? [`QRC-TASK-${String(ordered.findIndex(previous => previous.key === 'independent_evaluator') + 1).padStart(3, '0')}`]
              : [`QRC-TASK-${String(ordered.findIndex(previous => previous.key === 'coordinator') + 1).padStart(3, '0')}`],
      objective: role.key === 'coordinator'
        ? 'Classify the request, define scope, and coordinate specialist outputs.'
        : role.key === 'source_provenance'
          ? 'Track source identity, availability, provenance, and verification status.'
          : role.key === 'knowledge_curator'
            ? 'Prepare a versioned artifact proposal; do not write canonical or production data.'
            : role.key === 'independent_evaluator'
              ? 'Independently evaluate specialist claims, evidence, counter-evidence, uncertainty, and unsupported claims.'
              : `Research the request within the specialist domain: ${role.label}.`,
      input: { message: String(message || ''), intents: normalized },
      required_output: [...TASK_OUTPUT],
      execution_status: 'PLANNED_NOT_EXECUTED'
    };
  });
  return {
    schema_version: '1',
    orchestrator_version: TEAM_ORCHESTRATOR_VERSION,
    team_id: 'ALQURAN-RESEARCH-TEAM-V1',
    execution_model: 'ORCHESTRATED_ROLE_CONTRACTS',
    execution_status: 'PLAN_ONLY',
    research_status: 'AI_GENERATED_PROVISIONAL',
    message: String(message || ''),
    intents: normalized,
    selected_agent_ids: ordered.map(role => role.id),
    task_count: tasks.length,
    tasks,
    execution_report: { planned_roles: ordered.map(role => role.id), executed_roles: [], failed_roles: [], not_started_roles: ordered.map(role => role.id) },
    guardrails: {
      ai_only_linguistic_research: true,
      doctrinal_authority: false,
      human_verified: false,
      provisional_by_default: true,
      canonical_d1_write: false,
      production_deploy: false,
      automatic_schedule: false,
      paid_model_calls: 'existing_GEMINI_API_KEY_quota_and_billing_depend_on_provider_plan'
    }
  };
}

export function validateAgentResult(result, expectedAgentId) {
  const errors = [];
  if (!result || typeof result !== 'object' || Array.isArray(result)) return { valid: false, errors: ['RESULT_MUST_BE_OBJECT'] };
  if (result.agent_id !== expectedAgentId) errors.push('AGENT_ID_MISMATCH');
  if (typeof result.findings !== 'string' || !result.findings.trim()) errors.push('FINDINGS_REQUIRED');
  if (!Array.isArray(result.evidence)) errors.push('EVIDENCE_ARRAY_REQUIRED');
  else result.evidence.forEach((item, index) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) errors.push(`EVIDENCE_${index}_MUST_BE_OBJECT`);
    else {
      if (typeof item.source_id !== 'string' || !item.source_id.trim()) errors.push(`EVIDENCE_${index}_SOURCE_ID_REQUIRED`);
      if (!EVIDENCE_STATES.has(item.provenance_status)) errors.push(`EVIDENCE_${index}_PROVENANCE_STATUS_INVALID`);
    }
  });
  if (!Array.isArray(result.uncertainties)) errors.push('UNCERTAINTIES_ARRAY_REQUIRED');
  if (!['AI_GENERATED_PROVISIONAL', 'REQUIRES_REVIEW', 'ABSTAIN'].includes(result.status)) errors.push('INVALID_RESEARCH_STATUS');
  if (result.human_verified === true) errors.push('HUMAN_VERIFICATION_CLAIM_FORBIDDEN');
  if (result.provenance && !Array.isArray(result.provenance)) errors.push('PROVENANCE_MUST_BE_ARRAY');
  return { valid: errors.length === 0, errors };
}

/* Build a truthful execution summary from runtime records; missing records remain unexecuted. */
export function summarizeTeamExecution(plan, records = []) {
  const byId = new Map(records.filter(item => item && typeof item === 'object').map(item => [item.agent_id, item]));
  const report = { planned_roles: [], executed_roles: [], failed_roles: [], not_started_roles: [] };
  for (const task of (plan?.tasks || [])) {
    report.planned_roles.push(task.agent_id);
    const record = byId.get(task.agent_id);
    if (record?.status === 'COMPLETED') report.executed_roles.push(task.agent_id);
    else if (record?.status === 'FAILED') report.failed_roles.push(task.agent_id);
    else report.not_started_roles.push(task.agent_id);
  }
  return report;
}
