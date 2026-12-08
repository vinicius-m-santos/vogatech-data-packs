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
        <span>{pack.totalRows.toLocaleString()} verified rows</span>
        <span>Freshness: {formatDate(pack.generatedAt)}</span>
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

        {hasLocked && (
          <div className="blur-fade absolute inset-x-0 bottom-0 flex justify-center pb-6 pt-24">
            <div className="rounded-xl border border-[#2a3746] bg-[#0d1217]/95 p-5 text-center shadow-2xl">
              <p className="text-sm text-slate-300 mb-1">
                <span className="text-slate-100 font-semibold">{pack.totalRows - unlocked} rows locked</span> — the full{' '}
                {pack.fileName} unlocks instantly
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
        )}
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

      <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">
          {pack.totalRows.toLocaleString()} rows
        </span>
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">{pack.headers.length} columns</span>
        <span className="rounded-md bg-[#0d1217] border border-[#1f2a36] px-2 py-1">{packConfig.source}</span>
      </div>

      <div className="flex gap-2 mt-1">
        <button
          onClick={() => setOpen(!open)}
          className="flex-1 rounded-lg border border-[#2a3746] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#1a222c] transition"
        >
          {open ? 'Hide live sample' : 'Inspect 12 live rows'}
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
          <div className="text-right text-[11px] text-slate-500">
            Last refresh
            <div className="text-slate-400">{generatedAt}</div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-8">
        <section className="mb-8">
          <h1 className="text-2xl font-bold text-slate-100">Buy fresh, verified B2B data. No calls, no contracts.</h1>
          <p className="text-sm text-slate-400 mt-2 max-w-2xl">
            Every pack is compiled from official public registries (SEC, NPPES, municipal open data, Shopify, Google Ads
            Transparency). Inspect real rows before you pay — the first 12 are always unlocked.
          </p>
        </section>

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {PACKS.map((pack) => (
            <PackCard key={pack.id} packId={pack.id} />
          ))}
        </section>

        <footer className="mt-12 border-t border-[#1f2a36] pt-5 text-xs text-slate-500">
          <p>
            All data comes from official public sources. Delivery is instant after checkout and handled by Gumroad
            (Merchant of Record). Questions? Reach us at <span className="text-slate-400">support@vogatech.io</span>.
          </p>
        </footer>
      </main>
    </div>
  );
}
