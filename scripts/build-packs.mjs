// Reads data/raw/<packId>.csv (falling back to seed/<packId>.sample.csv)
// and generates src/generated/packs.json consumed by the storefront.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PACK_IDS = ['funded-startups', 'clinic-owners', 'shopify-ads', 'solar-roofing'];

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? '';
    });
    return row;
  });
  return { headers, rows };
}

const packs = {};
for (const id of PACK_IDS) {
  const rawPath = resolve(root, 'data/raw', `${id}.csv`);
  const seedPath = resolve(root, 'seed', `${id}.sample.csv`);
  const path = existsSync(rawPath) ? rawPath : seedPath;
  const { headers, rows } = parseCsv(readFileSync(path, 'utf8'));
  packs[id] = {
    headers,
    rows,
    totalRows: rows.length,
    fileName: `${id}.csv`,
    generatedAt: new Date().toISOString(),
  };
}

const outDir = resolve(root, 'src/generated');
mkdirSync(outDir, { recursive: true });
writeFileSync(
  resolve(outDir, 'packs.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), packs }, null, 2),
);
console.log(`packs.json written: ${Object.keys(packs).map((id) => `${id}=${packs[id].totalRows} rows`).join(', ')}`);
