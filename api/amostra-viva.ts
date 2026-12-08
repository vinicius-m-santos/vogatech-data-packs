import type { VercelRequest, VercelResponse } from '@vercel/node';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import nodemailer from 'nodemailer';
import { get, put } from '@vercel/blob';

const PACKS = {
  dental: {
    packId: 'clinic-owners',
    checkoutUrl: 'https://vogatech.gumroad.com/l/clinic-owners',
    previewUrl: 'https://vogatech-data-packs.vercel.app?pack=clinic-owners',
    subject: 'Fresh FL/TX/CA dental clinics from the federal NPI registry (with the owner\u2019s direct phone)',
  },
};

const BATCH_SIZE = 40;
const SMTP_CONCURRENCY = 8;
const STATE_KEY = 'amostra-viva/state.json';

interface AgencyRow {
  niche: string;
  agency: string;
  email: string;
  website: string;
}

interface RotationState {
  nextIndex: number;
  lastRunAt: string;
  lastFreshRows: number;
}

function parseAgencies(): AgencyRow[] {
  const text = readFileSync(join(process.cwd(), 'data', 'agencies.csv'), 'utf8');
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
      return { nextIndex: parsed.nextIndex ?? 0, lastRunAt: parsed.lastRunAt ?? '', lastFreshRows: parsed.lastFreshRows ?? 0 };
    }
  } catch {
    // first run
  }
  return { nextIndex: 0, lastRunAt: '', lastFreshRows: 0 };
}

async function saveState(state: RotationState): Promise<void> {
  await put(STATE_KEY, JSON.stringify(state), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

const CITIES = [
  'Miami', 'Orlando', 'Tampa', 'Houston', 'Dallas', 'Austin',
  'Los Angeles', 'San Diego', 'San Francisco', 'Phoenix',
];

async function fetchFreshNpiRows(): Promise<{ count: number; sample: string[] }> {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('APIFY_TOKEN env var missing');

  const input = {
    entityType: 'clinics_npi2',
    specialtyPreset: 'dentistry',
    states: ['FL', 'TX', 'CA'],
    cities: CITIES,
    requireAuthorizedOfficial: true,
    newlyRegisteredWithinDays: 90,
    maxTotalResults: 200,
  };

  const response = await fetch(
    `https://api.apify.com/v2/acts/vogatech~us-medical-dental-npi-leads/run-sync-get-dataset-items?token=${token}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );

  if (!response.ok) {
    throw new Error(`NPI actor failed with HTTP ${response.status}: ${(await response.text()).slice(0, 200)}`);
  }

  const rows = (await response.json()) as Array<Record<string, unknown>>;
  const sample = rows.slice(0, 5).map((r) => {
    const address = typeof r.practiceAddress === 'object'
      ? JSON.stringify(r.practiceAddress)
      : String(r.practiceAddress ?? '');
    return `${String(r.organizationName ?? '')} — ${String(r.authorizedOfficialName ?? '')}, ${String(r.authorizedOfficialPhone ?? '')} (${address})`;
  });
  return { count: rows.length, sample };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const expected = process.env.CRON_SECRET;
  const provided = req.headers.authorization?.replace('Bearer ', '') ?? req.query.secret ?? '';
  if (expected && provided !== expected) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  try {
    const agencies = parseAgencies().filter((a) => a.niche === 'dental' && a.email.includes('@'));
    const state = await loadState();

    if (state.nextIndex >= agencies.length) {
      return res.json({
        status: 'list-exhausted',
        message: 'Every agency has received the first touch. Scrape more agencies and rebuild agencies.csv to resume.',
        nextIndex: state.nextIndex,
        totalAgencies: agencies.length,
        lastFreshRows: state.lastFreshRows,
      });
    }

    const { count, sample } = await fetchFreshNpiRows();
    const batch = agencies.slice(state.nextIndex, state.nextIndex + BATCH_SIZE);
    if (batch.length === 0) {
      return res.json({ status: 'no-agencies', freshRows: count });
    }

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT ?? 465),
      secure: true,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    const pack = PACKS.dental;
    const results: Array<{ email: string; ok: boolean; error?: string }> = [];

    async function worker(agency: AgencyRow) {
      const first = (agency.agency ?? agency.website ?? 'there').split(/[\s,]+/)[0];
      const body = `Hi ${first},

I pulled ${count} newly registered FL/TX/CA dental clinics from the federal NPI registry this morning, each with the clinic owner's direct name and phone (not the front desk).

The first rows are unlocked here so you can verify the data before deciding: ${pack.previewUrl}

If it fits your outreach, the full ${count}-row CSV unlocks right on the page for $79.

Best,
Vini — Vogatech Data`;

      try {
        await transporter.sendMail({
          from: `Vogatech Data <${process.env.SMTP_USER}>`,
          to: agency.email,
          subject: pack.subject,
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
      nextIndex: state.nextIndex + batch.length,
      lastRunAt: new Date().toISOString(),
      lastFreshRows: count,
    };
    await saveState(newState);

    res.json({
      status: 'ok',
      freshRows: count,
      sample,
      batch: `${state.nextIndex}-${state.nextIndex + batch.length - 1}`,
      remaining: agencies.length - newState.nextIndex,
      sent,
      failed: results.length - sent,
      failures: results.filter((r) => !r.ok).slice(0, 5),
    });
  } catch (error) {
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
}
