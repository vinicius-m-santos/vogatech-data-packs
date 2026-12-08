// Generates the real full CSVs for the 4 packs from the live Vogatech actors
// and writes them to data/raw/<packId>.csv (used by build-packs on next build).
// Upload those same files to the Gumroad product content after each refresh.
// Usage: APIFY_TOKEN=xxx node scripts/refresh-packs.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('APIFY_TOKEN env var is required');
  process.exit(1);
}

async function runActor(actor, input) {
  const url = `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${token}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error(`${actor} failed: HTTP ${response.status} ${(await response.text()).slice(0, 200)}`);
  }
  return response.json();
}

function toCsv(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (value) => {
    const text =
      value === null || value === undefined
        ? ''
        : typeof value === 'object'
          ? JSON.stringify(value)
          : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(','));
  }
  return lines.join('\n') + '\n';
}

async function refresh(packId, actor, input) {
  console.log(`[${packId}] running ${actor}...`);
  const rows = await runActor(actor, input);
  console.log(`[${packId}] got ${rows.length} rows`);
  if (rows.length === 0) {
    console.warn(`[${packId}] WARNING: 0 rows — file not written`);
    return;
  }
  writeFileSync(resolve(root, 'data', 'raw', `${packId}.csv`), toCsv(rows));
}

mkdirSync(resolve(root, 'data', 'raw'), { recursive: true });

await refresh('funded-startups', 'vogatech~sec-form-d-funded-startups', {
  filedWithinDays: 30,
  minAmountSoldUsd: 100000,
  industryFilter: 'tech_and_software',
  excludeInvestmentFunds: true,
  maxTotalResults: 100,
});

await refresh('clinic-owners', 'vogatech~us-medical-dental-npi-leads', {
  entityType: 'clinics_npi2',
  specialtyPreset: 'dentistry',
  states: ['FL', 'TX', 'CA'],
  cities: [],
  requireAuthorizedOfficial: true,
  newlyRegisteredWithinDays: 90,
  maxTotalResults: 500,
});

const targetsPath = resolve(root, 'data', 'raw', 'shopify-targets.txt');
if (existsSync(targetsPath)) {
  const targets = readFileSync(targetsPath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  await refresh('shopify-ads', 'vogatech~shopify-store-tech-enricher', {
    mode: 'store_intelligence',
    targets,
    maxTotalResults: targets.length,
  });
} else {
  console.warn('[shopify-ads] skipped: data/raw/shopify-targets.txt missing (add one DTC domain per line)');
}

await refresh('solar-roofing', 'vogatech~us-building-solar-roofing-permits', {
  metros: ['austin_tx', 'chicago_il', 'san_francisco_ca', 'new_york_ny', 'seattle_wa', 'los_angeles_ca'],
  tradeFilter: 'all',
  minValuationUsd: 0,
  maxPerMetro: 40,
  maxTotalResults: 240,
});

console.log('\nDone. Upload data/raw/*.csv to the matching Gumroad products.');
console.log('Then run: npm run prebuild && npm run build (regenerates the site previews)');
