// Reads agencies_raw.csv (agency name, website — from the Google Maps scraper export),
// runs the Vogatech B2B enricher on each website, and writes data/agencies.csv
// with verified MX emails. Usage: APIFY_TOKEN=xxx node scripts/enrich-agencies.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const token = process.env.APIFY_TOKEN;
if (!token) {
  console.error('APIFY_TOKEN env var is required');
  process.exit(1);
}

const rawPath = resolve(process.cwd(), 'data', 'agencies_raw.csv');
if (!existsSync(rawPath)) {
  console.error('data/agencies_raw.csv not found. Export it from the Google Maps scraper run.');
  process.exit(1);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

const rows = parseCsv(readFileSync(rawPath, 'utf8'));
const headerCells = rows[0].map((h) => h.trim().toLowerCase());
const exact = (name) => headerCells.findIndex((h) => h === name);
const nameIdx = exact('title') !== -1 ? exact('title') : exact('name');
const siteIdx = exact('website') !== -1 ? exact('website') : headerCells.findIndex((h) => h === 'url');
const nicheIdx = exact('niche');
const searchIdx = exact('searchstring') !== -1 ? exact('searchstring') : exact('search');

function guessNiche(search = '') {
  const s = search.toLowerCase();
  if (s.includes('solar')) return 'solar';
  if (s.includes('shopify') || s.includes('ecommerce')) return 'shopify';
  if (s.includes('recruit') || s.includes('staffing') || s.includes('talent') || s.includes('startup')) return 'startups';
  return 'dental';
}

const SKIP_HOSTS = ['google.com', 'facebook.com', 'instagram.com', 'linkedin.com', 'yelp.com', 'tiktok.com', 'x.com', 'twitter.com'];

function usableWebsite(raw) {
  if (!raw || !raw.includes('.')) return '';
  let site = raw.trim();
  try {
    const host = new URL(site.includes('://') ? site : `https://${site}`).hostname.replace(/^www\./, '');
    if (SKIP_HOSTS.some((skip) => host === skip || host.endsWith(`.${skip}`))) return '';
    return host;
  } catch {
    return '';
  }
}

const seen = new Set();
const out = ['niche,agency,email,website'];
for (const cells of rows.slice(1)) {
  const name = nameIdx >= 0 ? cells[nameIdx] : '';
  const niche = nicheIdx >= 0 && cells[nicheIdx]
    ? cells[nicheIdx]
    : guessNiche(searchIdx >= 0 ? cells[searchIdx] : '');
  const website = usableWebsite(siteIdx >= 0 ? cells[siteIdx] : '');
  if (!website || seen.has(website)) continue;
  seen.add(website);

  const url = `https://api.apify.com/v2/acts/vogatech~b2b-domain-contact-enricher/run-sync-get-dataset-items?token=${token}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targets: [website], maxPagesPerDomain: 2, maxTotalResults: 1 }),
  });
  if (!response.ok) {
    console.error(`enrich failed for ${website}: HTTP ${response.status}`);
    continue;
  }
  const rows = await response.json();
  const row = rows?.[0];
  const email = row?.primaryEmail ?? (Array.isArray(row?.emails) ? row.emails[0] : undefined) ?? '';
  if (email && email.includes('@')) {
    out.push(`${niche},"${name}",${email},${website}`);
    console.log(`ok: ${website} -> ${email}`);
  } else {
    console.log(`skip (no email): ${website}`);
  }
}

writeFileSync(resolve(process.cwd(), 'data', 'agencies.csv'), out.join('\n') + '\n');
console.log(`\ndata/agencies.csv written with ${out.length - 1} agencies`);
