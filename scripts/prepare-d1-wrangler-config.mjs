#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const backend = resolve(root, 'backend');
const dbName = process.env.DB_NAME || 'al-quran-research-db';
let dbId = process.env.DB_ID || '';

if (!dbId) {
  const output = execFileSync('npx', ['--yes', 'wrangler@latest', 'd1', 'list', '--json'], {
    cwd: backend,
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'inherit']
  });
  const parsed = JSON.parse(output);
  const rows = Array.isArray(parsed) ? parsed : (parsed.result || parsed.databases || []);
  const match = rows.find((item) => item.name === dbName);
  dbId = match?.uuid || match?.database_id || '';
}
if (!/^[0-9a-f-]{36}$/i.test(dbId)) throw new Error('Production D1 database not found or has an invalid ID; refusing to deploy without DB binding.');

if (process.env.D1_ALLOW_UNMIGRATED !== 'true') {
  const output = execFileSync('npx', [
    '--yes', 'wrangler@latest', 'd1', 'execute', dbName, '--remote', '--json',
    '--command',
    "SELECT (SELECT value FROM project_meta WHERE key='schema_version') AS schema_version, (SELECT COUNT(*) FROM ai_research_dataset WHERE status='AI_RESEARCH_PROVISIONAL') AS ai_research_records, (SELECT COUNT(*) FROM master_dataset) AS master_dataset_records, (SELECT COUNT(*) FROM pragma_foreign_key_check) AS fk_violations;"
  ], {
    cwd: backend,
    encoding: 'utf8',
    env: process.env,
    stdio: ['ignore', 'pipe', 'inherit']
  });
  const parsed = JSON.parse(output);
  const rows = parsed[0]?.results || parsed.result?.[0]?.results || [];
  const state = rows[0] || {};
  if (state.schema_version !== '1.5' || Number(state.ai_research_records) < 1 || Number(state.master_dataset_records) < 1 || Number(state.fk_violations) !== 0) {
    throw new Error('D1 is not fully migrated/seeded (requires schema 1.5, master and AI research records, and zero FK errors); refusing to deploy.');
  }
}

const basePath = resolve(backend, 'wrangler.jsonc');
const base = readFileSync(basePath, 'utf8');
if (/^\s*"d1_databases"\s*:/m.test(base)) {
  throw new Error('Base wrangler.jsonc already contains a D1 binding. Reconcile it instead of creating a duplicate.');
}
const close = base.lastIndexOf('}');
if (close < 0) throw new Error('Invalid backend/wrangler.jsonc.');
const binding = ',\n  "d1_databases": [{\n    "binding": "DB",\n    "database_name": ' + JSON.stringify(dbName) + ',\n    "database_id": ' + JSON.stringify(dbId) + ',\n    "migrations_dir": "../migrations"\n  }]\n';
const outputPath = resolve(backend, '.wrangler-d1.jsonc');
writeFileSync(outputPath, base.slice(0, close) + binding + base.slice(close), 'utf8');
console.log('Generated D1-bound Wrangler config for', dbName, '(DB binding: DB).');
