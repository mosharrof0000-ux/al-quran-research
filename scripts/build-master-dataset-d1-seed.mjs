#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';

const inputPath = process.argv[2] || 'data/fatiha-master-v1.json';
const outputPath = process.argv[3] || '/tmp/master-dataset-d1-seed.sql';
const raw = JSON.parse(readFileSync(inputPath, 'utf8'));
const data = raw && typeof raw.content === 'string' ? JSON.parse(raw.content) : raw;

if (!data.dataset_version || data.status !== 'PILOT') throw new Error('Master dataset version/status is invalid.');
if (!Number.isInteger(data.surah?.surah_number) || !Number.isInteger(data.surah?.ayah_count)) throw new Error('Master dataset scope is missing.');
if (!Array.isArray(data.ayahs) || data.ayahs.length !== data.surah.ayah_count) throw new Error('Master dataset ayah count does not match declared scope.');
const seen = new Set();
for (const ayah of data.ayahs) {
  if (!ayah.ayah_id || !Number.isInteger(ayah.ayah_number) || !ayah.arabic_text || ayah.text_status !== 'VERIFIED') {
    throw new Error('Master dataset contains an incomplete or unverified source-text record.');
  }
  if (seen.has(ayah.ayah_number)) throw new Error('Duplicate ayah number in master dataset.');
  seen.add(ayah.ayah_number);
}
for (let n = 1; n <= data.surah.ayah_count; n += 1) if (!seen.has(n)) throw new Error('Missing master ayah ' + n);

const sqlQuote = (value) => "'" + String(value).replace(/'/g, "''") + "'";
const sql = [
  '-- Generated from the first-party project master dataset. Do not edit by hand.',
  'INSERT OR IGNORE INTO master_dataset',
  '(dataset_version, status, source_file, dataset_json, created_at)',
  'VALUES (' + [
    sqlQuote(data.dataset_version),
    sqlQuote(data.status),
    sqlQuote(inputPath.replace(/^\.\.\//, '')),
    sqlQuote(JSON.stringify(data)),
    sqlQuote(data.created_at || '2026-12-31')
  ].join(', ') + ');',
  ''
].join('\n');
writeFileSync(outputPath, sql, 'utf8');
console.log('Prepared first-party master D1 seed:', data.dataset_version, data.ayahs.length + ' ayahs.');
