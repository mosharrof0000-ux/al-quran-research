import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const contract = await readFile('docs/research-center/LEXICON_DATA_CONTRACT_V1.md','utf8');
const schema = JSON.parse(await readFile('schemas/research-lexicon-entry-v1.schema.json','utf8'));
const index = JSON.parse(await readFile('data/research-lexicon/index.json','utf8'));
assert.equal(schema.$schema,'https://json-schema.org/draft/2020-12/schema');
assert.equal(index.schema_version,'1');
assert.equal(index.status,'FOUNDATION_EMPTY');
assert.equal(index.entries.length,2);
assert.equal(index.status,'PILOT_PROPOSALS');
assert.equal(index.policy.auto_accept,false);
assert.equal(index.policy.unverified_sources_are_evidence,false);
assert.equal(index.policy.production_sync,false);
assert.ok(schema.required.includes('arabic') && schema.required.includes('senses'));
assert.ok(schema.required.includes('bengali_equivalents') && schema.required.includes('evidence'));
assert.ok(schema.properties.bengali_equivalents.items.properties.relation_class.enum.includes('NEAR_SYNONYM'));
assert.ok(schema.properties.bengali_equivalents.items.properties.relation_class.enum.includes('CONTEXTUAL_EQUIVALENT'));
assert.ok(schema.properties.evidence.items.properties.verification_status.enum.includes('UNVERIFIED'));
assert.ok(schema.properties.provenance.properties.contract_version.const==='LEXICON_DATA_CONTRACT_V1');
for (const meta of index.entries) {
  const entry = JSON.parse(await readFile('data/research-lexicon/'+meta.file,'utf8'));
  assert.equal(entry.entry_id,meta.entry_id);
  assert.equal(entry.review.status,'PROPOSED');
  assert.equal(entry.senses[0].status,'PROPOSED');
  assert.ok(entry.evidence.some(item=>item.verification_status==='UNVERIFIED'));
  assert.ok(entry.provenance.contract_version==='LEXICON_DATA_CONTRACT_V1');
}
assert.equal(index.coverage.senses_evidence_supported,0);
assert.equal(index.policy.auto_accept,false);
for (const phrase of ['root is a morphological relation','counterexamples','Arabic text normalization','append-only/versioned','EXACT_SYNONYM']) assert.ok(contract.includes(phrase), 'lexicon contract missing: '+phrase);
console.log('PASS: lexicon schema, empty-index safety, evidence states, and synonym distinctions.');
