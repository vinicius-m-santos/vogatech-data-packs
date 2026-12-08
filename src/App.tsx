import { useMemo, useState } from 'react';
import { PACKS } from './config';
import packsData from './generated/packs.json';

const UNLOCKED_ROWS = 12;

interface PackRow {
  [key: string]: string;
}

interface PackData {
  headers: string[];
  rows: PackRow[];
  totalRows: number;
  fileName: string;
  generatedAt: string;
}

const data = packsData as { packs: Record<string, PackData>; generatedAt: string };

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toUTCString().replace('GMT', 'UTC');
}

function PackInspector({ packId }: { packId: string }) {
  const packConfig = PACKS.find((p) => p.id === packId)!;
  const pack = data.packs[packId];
  const unlocked = Math.min(UNLOCKED_ROWS, pack.rows.length);
  const hasLocked = pack.rows.length > UNLOCKED_ROWS;

  return (
    <div className="rounded-xl border border-[#1f2a36] bg-[#131920] overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-[#1f2a36] text-xs text-slate-400">
        <span className="text-slate-200 font-medium">{pack.fileName}</span>
        <span>Sample rows from the latest build</span>
        <span>Source: {packConfig.source}</span>
      </div>

      <div className="relative">
        <div className="overflow-x-auto">
          <table className="w-full font-mono-table text-left">
            <thead>
              <tr className="bg-[#0d1217] text-slate-400">
                {pack.headers.map((header) => (
                  <th key={header} className="px-3 py-2 font-medium whitespace-nowrap border-b border-[#1f2a36]">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pack.rows.map((row, index) => (
                <tr key={index} className={index >= unlocked ? 'locked-row' : 'border-b border-[#1a222c]'}>
                  {pack.headers.map((header) => (
                    <td key={header} className="px-3 py-1.5 whitespace-nowrap max-w-[260px] truncate text-slate-300">
                      {row[header] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="blur-fade absolute inset-x-0 bottom-0 flex justify-center pb-6 pt-24">
          <div className="rounded-xl border border-[#2a3746] bg-[#0d1217]/95 p-5 text-center shadow-2xl max-w-md">
            <p className="text-sm text-slate-300 mb-1">
              The full <span className="text-slate-100 font-semibold">{pack.fileName}</span> unlocks instantly after
              checkout
            </p>
            <p className="text-xs text-slate-500 mb-3">One-time payment · No subscription · Instant download</p>
            <a
              href={packConfig.checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-block rounded-lg px-5 py-2.5 text-sm font-semibold text-[#0b0f14] transition hover:opacity-90"
              style={{ background: packConfig.accent }}
            >
              Unlock Full Verified Dataset (.CSV) — ${packConfig.priceUsd}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function PackCard({ packId }: { packId: string }) {
  const packConfig = PACKS.find((p) => p.id === packId)!;
  const pack = data.packs[packId];
  const [open, setOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('pack') === packId;
  });

  return (
    <div className="rounded-xl border border-[#1f2a36] bg-[#131920] p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">{packConfig.title}</h2>
          <p className="text-sm text-slate-400 mt-1">{packConfig.tagline}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-xl font-bold" style={{ color: packConfig.accent }}>
            ${packConfig.priceUsd}
          </div>
          <div className="text-[11px] text-slate-500">one-time</div>
        </div>
      </div>

      <p className="text-xs text-slate-500 leading-relaxed">{packConfig.audience}</p>

      <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">
          {UNLOCKED_ROWS} rows unlocked free
        </span>
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">{pack.headers.length} columns</span>
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">{packConfig.source}</span>
      </div>

      <div className="flex gap-2 mt-1">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 rounded-lg border border-[#2a3746] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#1a222c] transition"
        >
          {open ? 'Hide live sample' : 'Inspect the live sample'}
        </button>
        <a
          href={packConfig.checkoutUrl}
          target="_blank"
          rel="noreferrer"
          className="flex-1 rounded-lg px-4 py-2 text-sm font-semibold text-center text-[#0b0f14] transition hover:opacity-90"
          style={{ background: packConfig.accent }}
        >
          Unlock — ${packConfig.priceUsd}
        </a>
      </div>

      {open && <PackInspector packId={packId} />}
    </div>
  );
}

const FAQ = [
  {
    q: 'Where does the data come from?',
    a: 'Exclusively official public sources: US SEC EDGAR, CMS NPPES, municipal Socrata open-data portals, Shopify Storefront, and Google Ads Transparency. No scraped private pages, no invented contacts.',
  },
  {
    q: 'How do I know the data is real?',
    a: 'Every row links back to its source record (SEC filing URL, NPI number, permit number). The first 12 rows of every pack are always unlocked for free so you can verify quality before paying.',
  },
  {
    q: 'How fresh is the data?',
    a: 'Packs are rebuilt on a rolling basis from the live registries. The file you receive is the latest build at the time of purchase, stamped with generation date and row count.',
  },
  {
    q: 'What exactly do I get?',
    a: 'One CSV file delivered instantly after checkout, plus the same data as JSON. No subscriptions, no API setup, no login. Works in Excel, Google Sheets, Clay, HubSpot, or any outbound tool.',
  },
  {
    q: 'Is this legal to use for outreach?',
    a: 'The data is public record. You are responsible for complying with applicable outreach laws (TCPA, CAN-SPAM, GDPR/CCPA) for the contacts you choose to email or call.',
  },
  {
    q: 'Need the full API instead?',
    a: 'All packs are also available as live pay-per-event APIs on the Apify Store: apify.com/vogatech',
  },
];

export default function App() {
  const generatedAt = useMemo(() => formatDate(data.generatedAt), []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-[#1f2a36] bg-[#0d1217]/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: '#4f8cff' }} />
              <span className="font-bold tracking-wide text-slate-100">VOGATECH DATA</span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Verified B2B Lead Packs · Instant CSV Download · Zero Subscriptions</p>
          </div>
          <a
            href="https://apify.com/vogatech"
            target="_blank"
            rel="noreferrer"
            className="text-[11px] text-slate-400 hover:text-slate-200 transition"
          >
            Full API on Apify →
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-10">
        <section className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-100 leading-tight">
            Fresh, verified B2B leads.
            <br />
            <span className="text-slate-400">Inspect the real rows. Buy in one click.</span>
          </h1>
          <p className="text-sm text-slate-400 mt-4 max-w-2xl mx-auto leading-relaxed">
            Compiled from official US public registries — SEC, NPPES, municipal open data, Shopify, Google Ads
            Transparency. No calls, no contracts, no subscription. Unlock a full CSV in seconds and get the latest
            build instantly.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mt-5 text-[11px] text-slate-400">
            <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-3 py-1.5">✅ Official registry sources</span>
            <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-3 py-1.5">✅ 12 rows unlocked free</span>
            <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-3 py-1.5">✅ Instant CSV + JSON delivery</span>
            <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-3 py-1.5">✅ Gumroad secure checkout</span>
          </div>
        </section>

        <section className="grid md:grid-cols-3 gap-4 mb-12">
          {[
            ['1', 'Inspect', 'Open any pack and read the first 12 real rows, free.'],
            ['2', 'Unlock', 'One-click secure checkout via Gumroad.'],
            ['3', 'Download', 'The full CSV + JSON lands in your inbox instantly.'],
          ].map(([n, title, body]) => (
            <div key={n} className="rounded-xl border border-[#1f2a36] bg-[#131920] p-4">
              <div className="text-2xl font-bold text-slate-600">{n}</div>
              <div className="font-semibold text-slate-200 mt-1">{title}</div>
              <div className="text-xs text-slate-500 mt-1">{body}</div>
            </div>
          ))}
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {PACKS.map((pack) => (
            <PackCard key={pack.id} packId={pack.id} />
          ))}
        </section>

        <section className="mt-14">
          <h2 className="text-xl font-bold text-slate-100 mb-4">FAQ</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {FAQ.map((item) => (
              <div key={item.q} className="rounded-xl border border-[#1f2a36] bg-[#131920] p-4">
                <div className="text-sm font-semibold text-slate-200">{item.q}</div>
                <div className="text-xs text-slate-500 mt-1 leading-relaxed">{item.a}</div>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-14 border-t border-[#1f2a36] pt-5 text-xs text-slate-500 flex flex-col md:flex-row gap-2 justify-between">
          <p>
            All data comes from official public sources. Instant delivery after checkout, handled by Gumroad (Merchant
            of Record).
          </p>
          <p>
            Contact: <span className="text-slate-400">vinicius@vogatech.com.br</span>
          </p>
        </footer>
      </main>
    </div>
  );
}
