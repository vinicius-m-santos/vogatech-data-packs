import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import { get, put } from '@vercel/blob';

const BATCH_SIZE = 40;
const SMTP_CONCURRENCY = 8;
const STATE_KEY = 'amostra-viva/state.json';

interface AgencyRow {
  niche: string;
  agency: string;
  email: string;
  website: string;
}

interface NicheConfig {
  id: string;
  actor: string;
  input: Record<string, unknown>;
  previewUrl: string;
  checkoutUrl: string;
  subject: string;
  leadNoun: string;
  countVerb: string;
}

const NICHES: Record<string, NicheConfig> = {
  dental: {
    id: 'dental',
    actor: 'vogatech~us-medical-dental-npi-leads',
    input: {
      entityType: 'clinics_npi2',
      specialtyPreset: 'dentistry',
      states: ['FL', 'TX', 'CA'],
      cities: ['Miami', 'Orlando', 'Tampa', 'Houston', 'Dallas', 'Austin', 'Los Angeles', 'San Diego', 'San Francisco', 'Phoenix'],
      requireAuthorizedOfficial: true,
      newlyRegisteredWithinDays: 90,
      maxTotalResults: 200,
    },
    previewUrl: 'https://vogatech-data-packs.vercel.app?pack=clinic-owners',
    checkoutUrl: 'https://vogatech.gumroad.com/l/clinic-owners',
    subject: 'Fresh FL/TX/CA dental clinics from the federal NPI registry (with the owner\u2019s direct phone)',
    leadNoun: 'newly registered FL/TX/CA dental clinics',
    countVerb: 'pulled',
  },
  solar: {
    id: 'solar',
    actor: 'vogatech~us-building-solar-roofing-permits',
    input: {
      metros: ['austin_tx', 'chicago_il', 'san_francisco_ca', 'new_york_ny', 'seattle_wa', 'los_angeles_ca'],
      tradeFilter: 'all',
      minValuationUsd: 0,
      maxPerMetro: 25,
      maxTotalResults: 150,
    },
    previewUrl: 'https://vogatech-data-packs.vercel.app?pack=solar-roofing',
    checkoutUrl: 'https://vogatech.gumroad.com/l/solar-roofing',
    subject: 'Fresh US building/solar/roofing permits with contractor names & phones (6 metros)',
    leadNoun: 'recent building, solar and roofing permits across 6 major metros',
    countVerb: 'pulled',
  },
  shopify: {
    id: 'shopify',
    actor: 'vogatech~shopify-store-tech-enricher',
    input: {
      mode: 'store_intelligence',
      targets: ['allbirds.com', 'beardbrand.com', 'gymshark.com', 'bombas.com', 'mejuri.com', 'mvmt.com', 'brooklinen.com', 'casper.com', 'ollie.com', 'rhone.com'],
      maxTotalResults: 10,
    },
    previewUrl: 'https://vogatech-data-packs.vercel.app?pack=shopify-ads',
    checkoutUrl: 'https://vogatech.gumroad.com/l/shopify-ads',
    subject: 'Verified Shopify DTC brands: tech stack + Google Ads activity',
    leadNoun: 'verified Shopify DTC brands with active ad and SKU operations',
    countVerb: 'profiled',
  },
  startups: {
    id: 'startups',
    actor: 'vogatech~sec-form-d-funded-startups',
    input: {
      filedWithinDays: 30,
      minAmountSoldUsd: 100000,
      industryFilter: 'tech_and_software',
      excludeInvestmentFunds: true,
      maxTotalResults: 25,
    },
    previewUrl: 'https://vogatech-data-packs.vercel.app?pack=funded-startups',
    checkoutUrl: 'https://vogatech.gumroad.com/l/funded-startups',
    subject: 'Newly funded US tech startups: founders, deal terms & contacts (SEC Form D)',
    leadNoun: 'US tech startups that just closed funding rounds',
    countVerb: 'found',
  },
};

const NICHE_ORDER = ['dental', 'solar', 'shopify', 'startups'];

interface RotationState {
  nextIndex: Record<string, number>;
  lastRunAt: string;
  lastFreshRows: number;
}

function parseAgencies(): AgencyRow[] {
  const path = join(process.cwd(), 'data', 'agencies.csv');
  if (!existsSync(path)) return [];
  const text = readFileSync(path, 'utf8');
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? '';
    });
    return row as unknown as AgencyRow;
  });
}

async function loadState(): Promise<RotationState> {
  try {
    const blob = await get(STATE_KEY);
    if (blob) {
      const parsed = JSON.parse(await blob.text()) as Partial<RotationState>;
      return {
        nextIndex: parsed.nextIndex ?? {},
        lastRunAt: parsed.lastRunAt ?? '',
        lastFreshRows: parsed.lastFreshRows ?? 0,
      };
    }
  } catch {
    // first run
  }
  return { nextIndex: {}, lastRunAt: '', lastFreshRows: 0 };
}

async function saveState(state: RotationState): Promise<void> {
  await put(STATE_KEY, JSON.stringify(state), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

async function fetchFreshRows(actor: string, input: Record<string, unknown>): Promise<{ count: number; sample: string[] }> {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('APIFY_TOKEN env var missing');

  const response = await fetch(
    `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${token}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    throw new Error(`${actor} failed with HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }

  const rows = (await response.json()) as Array<Record<string, unknown>>;
  const sample = rows.slice(0, 3).map((r) => JSON.stringify(Object.values(r).slice(0, 4)));
  return { count: rows.length, sample };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const expected = process.env.CRON_SECRET;
  const provided = req.headers.authorization?.replace('Bearer ', '') ?? req.query.secret ?? '';
  if (expected && provided !== expected) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const allAgencies = parseAgencies();
    const state = await loadState();

    if (req.query.reset === '1') {
      await saveState({ nextIndex: {}, lastRunAt: new Date().toISOString(), lastFreshRows: 0 });
      return res.json({ status: 'state-reset' });
    }

    const dayIndex = Math.floor(Date.now() / 86_400_000);
    const nicheId = NICHE_ORDER[dayIndex % NICHE_ORDER.length];
    const niche = NICHES[nicheId];
    const agencies = allAgencies.filter((a) => a.niche === nicheId && a.email.includes('@'));
    const nextIndex = state.nextIndex[nicheId] ?? 0;

    if (agencies.length === 0) {
      return res.json({ status: 'no-agencies', niche: nicheId });
    }

    if (nextIndex >= agencies.length) {
      return res.json({
        status: 'niche-exhausted',
        niche: nicheId,
        message: `Every ${nicheId} agency received the first touch. Scrape more and rebuild agencies.csv.`,
      });
    }

    const { count, sample } = await fetchFreshRows(niche.actor, niche.input);
    const batch = agencies.slice(nextIndex, nextIndex + BATCH_SIZE);

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const results: Array<{ email: string; ok: boolean; error?: string }> = [];

    async function worker(agency: AgencyRow) {
      const first = (agency.agency ?? agency.website ?? 'there').split(/[\s,]+/)[0];
      const body = `Hi ${first},

I ${niche.countVerb} ${count} ${niche.leadNoun} this morning from official public registries.

The first rows are unlocked here so you can verify the data before deciding: ${niche.previewUrl}

If it fits your outreach, the full CSV unlocks right on the page for $79.

Best,
Vini — Vogatech Data`;

      try {
        await transporter.sendMail({
          from: `Vogatech Data <${process.env.SMTP_USER}>`,
          to: agency.email,
          subject: niche.subject,
          text: body,
        });
        results.push({ email: agency.email, ok: true });
      } catch (error) {
        results.push({ email: agency.email, ok: false, error: String(error) });
      }
    }

    const queue = [...batch];
    const workers = Array.from({ length: SMTP_CONCURRENCY }, async () => {
      while (queue.length > 0) {
        const agency = queue.shift();
        if (!agency) break;
        await worker(agency);
      }
    });
    await Promise.all(workers);

    const sent = results.filter((r) => r.ok).length;
    const newState: RotationState = {
      nextIndex: { ...state.nextIndex, [nicheId]: nextIndex + batch.length },
      lastRunAt: new Date().toISOString(),
      lastFreshRows: count,
    };
    await saveState(newState);

    res.json({
      status: 'ok',
      niche: nicheId,
      freshRows: count,
      sample,
      batch: `${nextIndex}-${nextIndex + batch.length - 1}`,
      remaining: agencies.length - (nextIndex + batch.length),
      sent,
      failed: results.length - sent,
      failures: results.filter((r) => !r.ok).slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
}
