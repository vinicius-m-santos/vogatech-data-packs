// Generates the 4 Gumroad product covers (1280x720 PNG) from SVG templates.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const PACKS = [
  {
    file: 'funded-startups',
    accent: '#4f8cff',
    title: 'Newly Funded',
    title2: 'US Tech Startups',
    tagline: 'SEC Form D filings · founders & executives · deal terms · enriched contacts',
    price: '99',
    source: 'US SEC EDGAR · FORM D',
  },
  {
    file: 'clinic-owners',
    accent: '#39c2a5',
    title: 'US Dental & Aesthetic',
    title2: 'Clinic Owners',
    tagline: 'Authorized official direct name & phone · FL/TX/CA · federal NPI registry',
    price: '79',
    source: 'CMS NPPES · OFFICIAL REGISTRY',
  },
  {
    file: 'shopify-ads',
    accent: '#c28ae6',
    title: 'Verified Shopify DTC Brands',
    title2: 'Running Google Ads',
    tagline: 'Physical-product stores · app stack · SKU coverage · ad activity',
    price: '89',
    source: 'SHOPIFY STOREFRONT + GOOGLE ADS TRANSPARENCY',
  },
  {
    file: 'solar-roofing',
    accent: '#f0a84e',
    title: 'US Solar & Roofing',
    title2: 'Permits + Contractors',
    tagline: '6 major metros · trade-classified permits · contractor names & phones',
    price: '79',
    source: 'MUNICIPAL OPEN-DATA PORTALS · SOCRATA',
  },
];

function esc(value) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cover(pack) {
  const tagline = esc(pack.tagline);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0d1217"/>
      <stop offset="1" stop-color="#0b0f14"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${pack.accent}" stop-opacity="0.22"/>
      <stop offset="1" stop-color="${pack.accent}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <circle cx="1080" cy="110" r="260" fill="url(#glow)"/>
  <rect x="0" y="0" width="1280" height="6" fill="${pack.accent}"/>

  <g font-family="DejaVu Sans, Arial, sans-serif">
    <rect x="64" y="52" width="14" height="14" rx="2" fill="${pack.accent}"/>
    <text x="92" y="65" font-size="24" font-weight="bold" fill="#e6edf3" letter-spacing="4">VOGATECH DATA</text>

    <text x="64" y="210" font-size="58" font-weight="bold" fill="#f0f6fc">${esc(pack.title)}</text>
    <text x="64" y="276" font-size="58" font-weight="bold" fill="${pack.accent}">${esc(pack.title2)}</text>
    <text x="64" y="330" font-size="22" fill="#8b98a5">${tagline}</text>

    <g transform="translate(64, 400)">
      <rect x="0" y="0" width="250" height="44" rx="8" fill="#131920" stroke="#1f2a36"/>
      <text x="125" y="28" text-anchor="middle" font-size="17" fill="#8b98a5">12 rows unlocked free</text>
      <rect x="266" y="0" width="190" height="44" rx="8" fill="#131920" stroke="#1f2a36"/>
      <text x="361" y="28" text-anchor="middle" font-size="17" fill="#8b98a5">Instant CSV + JSON</text>
      <rect x="472" y="0" width="290" height="44" rx="8" fill="#131920" stroke="#1f2a36"/>
      <text x="617" y="28" text-anchor="middle" font-size="17" fill="#8b98a5">Official registry data</text>
    </g>

    <g transform="translate(976, 560)">
      <rect x="0" y="0" width="240" height="96" rx="14" fill="${pack.accent}"/>
      <text x="120" y="38" text-anchor="middle" font-size="17" font-weight="bold" fill="#0b0f14">ONE-TIME PAYMENT</text>
      <text x="120" y="76" text-anchor="middle" font-size="40" font-weight="bold" fill="#0b0f14">$ ${pack.price}</text>
    </g>

    <text x="64" y="676" font-size="17" fill="#56616d" letter-spacing="3">${pack.source}</text>
    <text x="640" y="676" text-anchor="middle" font-size="15" fill="#56616d">vogatech-data-packs.vercel.app</text>
  </g>
</svg>`;
}

const outDir = resolve(root, 'assets', 'covers');
const { mkdirSync } = await import('node:fs');
mkdirSync(outDir, { recursive: true });

for (const pack of PACKS) {
  const svg = cover(pack);
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const out = resolve(outDir, `${pack.file}.png`);
  writeFileSync(out, png);
  console.log(`wrote ${pack.file}.png (${(png.length / 1024).toFixed(0)} KB)`);
}
console.log('done ->', outDir);
