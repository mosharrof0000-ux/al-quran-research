/* Al-Quran Research Center — Eight-role orchestration contracts v1.
 * Pure planning/validation helpers. This module does not call models, enqueue work,
 * persist research, or claim that a registered role has executed.
 */
export const TEAM_ORCHESTRATOR_VERSION = '1.0.0';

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

const HIGH_IMPACT = new Set(['root', 'grammar', 'morphology', 'translation_comparison', 'research']);
const unique = values => [...new Set(values)];

export function planResearchTeam(message, routing = {}) {
  const intents = unique((Array.isArray(routing.intents) ? routing.intents : [routing.intent || 'general'])
    .map(value => String(value || '').trim()).filter(Boolean));
  const normalized = intents.length ? intents : ['general'];
  const selected = TEAM_ROLES.filter(role =>
    role.key === 'coordinator' ||
    role.key === 'source_provenance' ||
    role.key === 'knowledge_curator' ||
    (role.key === 'independent_evaluator' && normalized.some(intent => HIGH_IMPACT.has(intent))) ||
    role.intents.includes('*') === false && role.intents.some(intent => normalized.includes(intent))
  );
  const selectedIds = unique(selected.map(role => role.id));
  const tasks = selected.map((role, index) => ({
    task_id: `QRC-TASK-${String(index + 1).padStart(3, '0')}`,
    agent_id: role.id,
    role: role.key,
    objective: role.key === 'coordinator'
      ? 'Classify the request, define scope, and coordinate specialist outputs.'
      : role.key === 'source_provenance'
        ? 'Track source identity, availability, provenance, and verification status.'
        : role.key === 'knowledge_curator'
          ? 'Prepare a versioned artifact proposal; do not write canonical or production data.'
          : role.key === 'independent_evaluator'
            ? 'Independently evaluate evidence, counter-evidence, uncertainty, and unsupported claims.'
            : `Research the request within the specialist domain: ${role.label}.`,
    input: { message: String(message || ''), intents: normalized },
    required_output: ['findings', 'evidence', 'uncertainties', 'status'],
    execution_status: 'PLANNED_NOT_EXECUTED'
  }));
  return {
    schema_version: '1',
    orchestrator_version: TEAM_ORCHESTRATOR_VERSION,
    team_id: 'ALQURAN-RESEARCH-TEAM-V1',
    execution_model: 'ORCHESTRATED_ROLE_CONTRACTS',
    execution_status: 'PLAN_ONLY',
    research_status: 'AI_GENERATED_PROVISIONAL',
    message: String(message || ''),
    intents: normalized,
    selected_agent_ids: selectedIds,
    task_count: tasks.length,
    tasks,
    guardrails: {
      ai_only_linguistic_research: true,
      doctrinal_authority: false,
      human_verified: false,
      provisional_by_default: true,
      canonical_d1_write: false,
      production_deploy: false,
      automatic_schedule: false,
      paid_model_calls: false
    }
  };
}

export function validateAgentResult(result, expectedAgentId) {
  const errors = [];
  if (!result || typeof result !== 'object' || Array.isArray(result)) return { valid: false, errors: ['RESULT_MUST_BE_OBJECT'] };
  if (result.agent_id !== expectedAgentId) errors.push('AGENT_ID_MISMATCH');
  if (typeof result.findings !== 'string' || !result.findings.trim()) errors.push('FINDINGS_REQUIRED');
  if (!Array.isArray(result.evidence)) errors.push('EVIDENCE_ARRAY_REQUIRED');
  if (!Array.isArray(result.uncertainties)) errors.push('UNCERTAINTIES_ARRAY_REQUIRED');
  if (!['AI_GENERATED_PROVISIONAL', 'REQUIRES_REVIEW', 'ABSTAIN'].includes(result.status)) errors.push('INVALID_RESEARCH_STATUS');
  if (result.human_verified === true) errors.push('HUMAN_VERIFICATION_CLAIM_FORBIDDEN');
  return { valid: errors.length === 0, errors };
}
