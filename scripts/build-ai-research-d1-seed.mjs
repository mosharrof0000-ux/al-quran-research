#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

const inputPath = process.argv[2] || 'data/ai-research/fatiha-ai-research-v2.json';
const outputPath = process.argv[3] || '/tmp/ai-research-d1-seed.sql';
const data = JSON.parse(readFileSync(inputPath, 'utf8'));

if (data.status !== 'AI_RESEARCH_PROVISIONAL') throw new Error('AI research dataset must remain provisional.');
if (!data.record_id || !Number.isInteger(data.version) || data.version < 1) throw new Error('Missing stable record ID/version.');
if (!Number.isInteger(data.scope?.surah_number) || !data.scope?.dataset_version) throw new Error('Missing dataset scope/version.');
if (!Array.isArray(data.ayahs) || data.ayahs.length !== Number(data.scope.ayah_count)) throw new Error('AI research ayah count does not match declared scope.');
if (data.glossary_version !== 'arabic-grammar-bn-v1' || !Array.isArray(data.arabic_grammar_glossary_bn) || data.arabic_grammar_glossary_bn.length < 40) throw new Error('Bengali Arabic grammar glossary is missing or incomplete.');
for (const term of data.arabic_grammar_glossary_bn) if (!term.term_ar || !term.pronunciation_bn || !term.meaning_bn || term.status !== 'AI_RESEARCH_PROVISIONAL') throw new Error('Every Arabic grammar term must have Arabic text, Bengali pronunciation, Bengali meaning and provisional status.');
for (const ayah of data.ayahs) for (const token of ayah.tokens || []) if (!token.arabic || !token.pronunciation_bn || !token.lemma || !token.lemma_pronunciation_bn) throw new Error('Every stored Arabic token and lemma must include Bengali pronunciation.');
const seen = new Set();
for (const ayah of data.ayahs) {
  if (!ayah.ayah_id || !Number.isInteger(ayah.ayah_number) || !ayah.arabic_text || ayah.status === 'VERIFIED') {
    throw new Error('Invalid or incorrectly promoted AI research ayah record.');
  }
  if (seen.has(ayah.ayah_number)) throw new Error('Duplicate ayah number in AI research dataset.');
  seen.add(ayah.ayah_number);
  if (ayah.translation_status !== 'AI_RESEARCH_PROVISIONAL' || ayah.pronunciation_status !== 'AI_RESEARCH_PROVISIONAL') {
    throw new Error('AI-generated translation/pronunciation must remain provisional.');
  }
}
for (let n = 1; n <= data.scope.ayah_count; n += 1) if (!seen.has(n)) throw new Error('Missing AI research ayah ' + n);

const sqlQuote = (value) => "'" + String(value).replace(/'/g, "''") + "'";
const sql = [
  '-- Generated from the first-party project dataset. Do not edit by hand.',
  'INSERT OR IGNORE INTO ai_research_dataset',
  '(record_id, version, status, dataset_version, scope_surah_number, source_file, dataset_json, created_at)',
  'VALUES (' + [
    sqlQuote(data.record_id),
    String(data.version),
    sqlQuote(data.status),
    sqlQuote(data.scope.dataset_version),
    String(data.scope.surah_number),
    sqlQuote(inputPath.replace(/^\.\.\//, '')),
    sqlQuote(JSON.stringify(data)),
    sqlQuote(data.created_at || new Date().toISOString())
  ].join(', ') + ');',
  ''
].join('\n');
writeFileSync(outputPath, sql, 'utf8');
console.log('Prepared D1 AI research seed:', data.record_id, 'v' + data.version, data.ayahs.length + ' ayahs; status=' + data.status);
