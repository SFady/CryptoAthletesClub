"use client";

import { useDefitPrice } from "../api/useDefitPrice/useDefitPrice";
import { useEffect, useState } from "react";

function authHeader() {
  try {
    const { token } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

const PERIODS = [
  { id: 1, label: "Year" },
  { id: 2, label: "Month" },
  { id: 3, label: "Week" },
];

const SPORTS = [
  { id: 0, label: "All" },
  { id: 1, label: "Run" },
  { id: 2, label: "Walk" },
  { id: 3, label: "Cycle" },
  { id: 4, label: "Swim" },
];

const MEDAL_COLORS = ["#fbbf24", "#cbd5e1", "#d97706"];

function RankCell({ idx }) {
  if (idx < 3) {
    return (
      <span className="flex items-center justify-center" style={{ color: MEDAL_COLORS[idx] }}>
        <span className="material-symbols-outlined" style={{ fontSize: "20px", lineHeight: 1, fontVariationSettings: "'FILL' 1" }} aria-hidden="true">military_tech</span>
      </span>
    );
  }
  return <span className="text-center text-xs font-mono tabular-nums" style={{ color: "#CCC3D8" }}>{idx + 1}</span>;
}

function valueColor(idx) {
  if (idx === 0) return "#29E283";
  if (idx === 1) return "#fbbf24";
  return "#CCC3D8";
}

function PillGroup({ options, value, onChange }) {
  return (
    <div className="grid p-1 rounded-md gap-1" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)`, background: "#101742", border: "1px solid #465196" }}>
      {options.map(o => (
        <button
          key={o.id}
          type="button"
          onMouseDown={e => e.preventDefault()}
          onClick={() => onChange(o.id)}
          className="h-8 px-1 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap"
          style={value === o.id
            ? { background: "#2D387A", color: "#E9DDFF" }
            : { background: "transparent", color: "#CCC3D8" }
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Filters({ period, onPeriod, sport, onSport }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex-1 max-w-[220px]">
        <PillGroup options={PERIODS} value={period} onChange={onPeriod} />
      </div>
      <PillGroup options={SPORTS} value={sport} onChange={onSport} />
    </div>
  );
}

function Leaderboard({ rows, valueKey, valueLabel, renderValue }) {
  return (
    <div className="rounded-md overflow-hidden" style={{ background: "rgba(16,23,66,0.9)", border: "1px solid #465196" }}>
      <div
        className="grid items-center gap-3 px-3 py-2 border-b"
        style={{ gridTemplateColumns: "28px 1fr auto", background: "rgba(25,37,102,0.8)", borderColor: "rgba(70,81,150,0.8)" }}
      >
        <span className="sr-only">Rank</span>
        <span className="col-start-2 text-xs font-semibold uppercase tracking-wider" style={{ color: "#CCC3D8" }}>Athlete</span>
        <span className="text-xs font-semibold uppercase tracking-wider text-right" style={{ color: "#CCC3D8" }}>{valueLabel}</span>
      </div>
      <ul>
        {rows.length > 0 ? rows.map((row, idx) => (
          <li
            key={idx}
            className="grid items-center gap-3 px-3 py-2.5"
            style={{
              borderTop: idx > 0 ? "1px solid rgba(70,81,150,0.12)" : "none",
              gridTemplateColumns: "28px 1fr auto",
              background: idx === 0 ? "rgba(79,70,229,0.12)" : "transparent",
            }}
          >
            <RankCell idx={idx} />
            <span className="text-sm" style={{ color: "#E9DDFF" }}>{row.name}</span>
            <span className="text-sm font-semibold tabular-nums text-right font-mono" style={{ color: valueColor(idx) }}>
              {renderValue(row)}
            </span>
          </li>
        )) : (
          <li className="px-3 py-4 text-center text-sm italic" style={{ color: "#CCC3D8" }}>
            No data for this period
          </li>
        )}
      </ul>
    </div>
  );
}

function CardSection({ icon, title, subtitle, children }) {
  return (
    <article className="w-full rounded-lg overflow-hidden" style={{ background: "#232E6E", border: "1px solid #465196" }}>
      <div
        className="px-4 py-3 flex items-center justify-between gap-2"
        style={{ background: "linear-gradient(to right, #4F46E5, #BF037A)" }}
      >
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-white" style={{ fontSize: "20px", lineHeight: 1 }} aria-hidden="true">{icon}</span>
          <h2 className="text-base font-bold uppercase tracking-wide text-white leading-none">{title}</h2>
        </div>
        {subtitle && <span className="text-xs text-white/80 tabular-nums leading-none">{subtitle}</span>}
      </div>
      <div className="p-4 flex flex-col gap-4">{children}</div>
    </article>
  );
}

export default function StatisticsPage() {
  const { price: defitPrice } = useDefitPrice();

  const [totals, setTotals] = useState([]);
  const [totals2, setTotals2] = useState([]);
  const [totals3, setTotals3] = useState([]);
  const [walletBonus, setWalletBonus] = useState(null);

  const [period1, setPeriod1] = useState(1);
  const [sport1, setSport1] = useState(0);
  const [period2, setPeriod2] = useState(1);
  const [sport2, setSport2] = useState(0);
  const [period3, setPeriod3] = useState(1);
  const [sport3, setSport3] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [defitsEnabled, setDefitsEnabled] = useState(false);

  const fetchTotals = async (period, act, setter) => {
    try {
      const res = await fetch(`/api/get-user-totals?id=${period}&activity=${act}`, { headers: authHeader() });
      setter((await res.json()) || []);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    setPeriod1(Number(localStorage.getItem("statsPeriodGains")) || 1);
    setPeriod2(Number(localStorage.getItem("statsPeriodDistance")) || 1);
    setPeriod3(Number(localStorage.getItem("statsPeriodDefits")) || 1);
    setSport1(Number(localStorage.getItem("statsActivityGains")) || 0);
    setSport2(Number(localStorage.getItem("statsActivityDistance")) || 0);
    setSport3(Number(localStorage.getItem("statsActivityDefits")) || 0);
    setMounted(true);
    fetch('/api/wallet-bonus').then(r => r.json()).then(d => setWalletBonus(d.usdc ?? null)).catch(() => {});
    fetch('/api/app-config?key=show_defits', { headers: authHeader() }).then(r => r.json()).then(d => setDefitsEnabled(d.value === 'true')).catch(() => {});
  }, []);

  useEffect(() => {
    if (!mounted) return;
    fetchTotals(period1, sport1, setTotals);
    localStorage.setItem("statsPeriodGains", period1);
    localStorage.setItem("statsActivityGains", sport1);
  }, [mounted, period1, sport1]);

  useEffect(() => {
    if (!mounted) return;
    fetchTotals(period2, sport2, setTotals2);
    localStorage.setItem("statsPeriodDistance", period2);
    localStorage.setItem("statsActivityDistance", sport2);
  }, [mounted, period2, sport2]);

  useEffect(() => {
    if (!mounted) return;
    fetchTotals(period3, sport3, setTotals3);
    localStorage.setItem("statsPeriodDefits", period3);
    localStorage.setItem("statsActivityDefits", sport3);
  }, [mounted, period3, sport3]);

  const fmt = (n) => Number(n ?? 0).toFixed(2);

  const sortedEarnings = [...totals].sort((a, b) => (b.boost ?? 0) - (a.boost ?? 0));
  const sortedDistance = [...totals2].sort((a, b) => (b.kilometers ?? 0) - (a.kilometers ?? 0));
  const sortedDefits = [...totals3].sort((a, b) =>
    (defitPrice ?? 0) * (b.defit_amount ?? 0) - (defitPrice ?? 0) * (a.defit_amount ?? 0)
  );

  return (
    <main className="flex flex-col gap-4 w-full max-w-[1600px] mx-auto px-4 md:px-16 pt-3 pb-6">

      {/* Current Bonus */}
      <CardSection icon="track_changes" title="Current Bonus" subtitle="Dec 28 – Jan 03">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm" style={{ color: "#CCC3D8" }}>Best weekly running distance</span>
          <span className="text-base font-bold tabular-nums" style={{ color: "#29E283" }}>
            {walletBonus !== null ? `${walletBonus} $` : "—"}
          </span>
        </div>
      </CardSection>

      {/* Earnings */}
      <CardSection icon="payments" title="Earnings ($)">
        <Filters period={period1} onPeriod={setPeriod1} sport={sport1} onSport={setSport1} />
        <Leaderboard
          rows={sortedEarnings}
          valueLabel="Total ($)"
          renderValue={row => fmt(row.boost)}
        />
      </CardSection>

      {/* Distance */}
      <CardSection icon="straighten" title="Distance (km)">
        <Filters period={period2} onPeriod={setPeriod2} sport={sport2} onSport={setSport2} />
        <Leaderboard
          rows={sortedDistance}
          valueLabel="Total (km)"
          renderValue={row => fmt(row.kilometers)}
        />
      </CardSection>

      {/* Defits */}
      {defitsEnabled && (
        <CardSection icon="currency_bitcoin" title={`Defit Earnings (${defitPrice?.toFixed(4) ?? "…"} $)`}>
          <Filters period={period3} onPeriod={setPeriod3} sport={sport3} onSport={setSport3} />
          <Leaderboard
            rows={sortedDefits}
            valueLabel="Defits ($)"
            renderValue={row => fmt((defitPrice ?? 0) * (row.defit_amount ?? 0))}
          />
        </CardSection>
      )}

    </main>
  );
}
