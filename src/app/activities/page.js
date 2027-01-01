"use client";

import { useEffect, useRef, useState } from "react";
import { useDefitPrice } from "../api/useDefitPrice/useDefitPrice";
import { FaRunning } from "react-icons/fa";

function fmtDuration(seconds) {
  const s = Number(seconds) || 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  if (h > 0) return `${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
  return `${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function fmtDate(val) {
  const d = new Date(val);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function fmtTime(val) {
  const d = new Date(val);
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
}

function authHeader() {
  try {
    const { token } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

function getActivityType(name) {
  const key = (name || "").toLowerCase();
  if (key === "run" || key === "running") return "run";
  if (key === "walk" || key === "marche") return "walk";
  if (key === "bike" || key === "cyclisme") return "cycle";
  if (key === "swim" || key === "natation") return "swim";
  return "other";
}

const ICON_MAP = {
  run:   { icon: "directions_run", color: "#fb923c", bg: "rgba(251,146,60,0.15)",  border: "rgba(251,146,60,0.25)" },
  walk:  { icon: "directions_walk", color: "#60a5fa", bg: "rgba(96,165,250,0.15)", border: "rgba(96,165,250,0.25)" },
  cycle: { icon: "directions_bike", color: "#4ade80", bg: "rgba(74,222,128,0.15)", border: "rgba(74,222,128,0.25)" },
  swim:  { icon: "pool",            color: "#22d3ee", bg: "rgba(34,211,238,0.15)", border: "rgba(34,211,238,0.25)" },
  other: { icon: "fitness_center",  color: "#D6C48A", bg: "rgba(214,196,138,0.15)",border: "rgba(214,196,138,0.25)" },
};

function ActivityIcon({ name }) {
  const type = getActivityType(name);
  const { icon, color, bg, border } = ICON_MAP[type] || ICON_MAP.other;
  return (
    <div
      className="w-10 h-10 rounded-md flex items-center justify-center shrink-0"
      style={{ background: bg, border: `1px solid ${border}` }}
    >
      {type === "run" ? (
        <span className="inline-flex items-center gap-0.5">
          <span className="flex flex-col gap-0.5">
            <span className="block h-px w-1.5 rounded-full" style={{ background: `${color}99` }} />
            <span className="block h-px w-1 rounded-full"   style={{ background: `${color}66` }} />
            <span className="block h-px w-1.5 rounded-full" style={{ background: `${color}99` }} />
          </span>
          <FaRunning style={{ color, fontSize: "1.125rem" }} />
        </span>
      ) : (
        <span className="material-symbols-outlined" style={{ fontSize: "20px", lineHeight: 1, color }} aria-hidden="true">{icon}</span>
      )}
    </div>
  );
}

function calcPace(duration, km, activityName) {
  if (!duration || Number(duration) === 0 || !km || Number(km) === 0) return null;
  const key = (activityName || "").toLowerCase();
  if (key === "swim" || key === "natation") {
    const secPer100m = Number(duration) / (Number(km) * 10);
    const min = Math.floor(secPer100m / 60);
    const sec = Math.round(secPer100m % 60);
    return `${min}'${String(sec).padStart(2,"0")}"/100m`;
  }
  if (key === "bike" || key === "cyclisme") {
    return `${((Number(km) / Number(duration)) * 3600).toFixed(1)} km/h`;
  }
  const secPerKm = Number(duration) / Number(km);
  const min = Math.floor(secPerKm / 60);
  const sec = Math.round(secPerKm % 60);
  return `${min}'${String(sec).padStart(2,"0")}"/km`;
}

const FILTERS = [
  { id: "all",   label: "All",   icon: null },
  { id: "run",   label: "Run",   icon: "directions_run" },
  { id: "walk",  label: "Walk",  icon: "directions_walk" },
  { id: "cycle", label: "Cycle", icon: "directions_bike" },
  { id: "swim",  label: "Swim",  icon: "pool" },
];

export default function ActivitiesPage() {
  const [rows, setRows] = useState([]);
  const [isClient, setIsClient] = useState(false);
  const { price: defitPrice } = useDefitPrice();
  const [selected, setSelected] = useState("0");
  const [activeFilter, setActiveFilter] = useState("all");

  const pageRef = useRef(1);
  const loadingRef = useRef(false);
  const hasMoreRef = useRef(true);
  const selectedRef = useRef("0");
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const rowsPerPage = 50;
  const sentinelRef = useRef(null);

  const [showGains, setShowGains] = useState(false);
  const [defitsEnabled, setDefitsEnabled] = useState(false);
  const [pointValue, setPointValue] = useState(null);

  const loadActivities = async (userId, pageNum, reset = false) => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    try {
      const res = await fetch(`/api/get-users-activities?userId=${userId}&page=${pageNum}&limit=${rowsPerPage}`, { headers: authHeader() });
      const data = await res.json();
      setRows(prev => {
        if (reset) return data.result;
        const ids = new Set(prev.map(r => r.id));
        return [...prev, ...data.result.filter(r => !ids.has(r.id))];
      });
      const more = data.result.length === rowsPerPage;
      hasMoreRef.current = more;
      setHasMore(more);
    } catch (err) {
      console.error("Failed to load activities:", err);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsClient(true);
    loadActivities("0", 1, true);
    fetch('/api/app-config?key=show_defits', { headers: authHeader() })
      .then(r => r.json())
      .then(d => setDefitsEnabled(d.value === 'true'))
      .catch(() => {});
    fetch('/api/app-config?key=point_value_$', { headers: authHeader() })
      .then(r => r.json())
      .then(d => setPointValue(Number(d.value) || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current && !loadingRef.current) {
          pageRef.current += 1;
          loadActivities(selectedRef.current, pageRef.current);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const handleSelect = (e) => {
    const id = e.target.value;
    setSelected(id);
    selectedRef.current = id;
    pageRef.current = 1;
    hasMoreRef.current = true;
    setHasMore(true);
    loadActivities(id, 1, true);
  };

  const filteredRows = activeFilter === "all"
    ? rows
    : rows.filter(r => getActivityType(r.activity_name) === activeFilter);

  const totalKm = filteredRows.reduce((s, r) => s + Number(r.kilometers ?? 0), 0);
  const totalEarned = filteredRows.reduce((s, r) => {
    const gainDefit = (defitsEnabled && showGains)
      ? (r.defit_amount * r.participation_percentage * defitPrice) / 100
      : 0;
    return s + parseFloat((Number(r.boost ?? 0) + gainDefit).toFixed(2));
  }, 0);

  return (
    <main className="flex flex-col gap-4 w-full max-w-[1600px] mx-auto px-4 md:px-16 pt-3 pb-6">

      {/* Athlete selector + Defits toggle */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <select
          value={selected}
          onChange={handleSelect}
          className="h-10 px-3 rounded-md text-sm font-medium focus:outline-none"
          style={{ background: "#2D387A", border: "1px solid #465196", color: "#E9DDFF" }}
        >
          <option value="0" style={{ background: "#232E6E" }}>All athletes</option>
          <option value="1" style={{ background: "#232E6E" }}>Usopp</option>
          <option value="3" style={{ background: "#232E6E" }}>Nico Robin</option>
          <option value="2" style={{ background: "#232E6E" }}>DTeach</option>
          <option value="4" style={{ background: "#232E6E" }}>Jinbe</option>
        </select>
        {defitsEnabled && (
          <div
            className="flex items-center gap-2 text-sm cursor-pointer select-none"
            style={{ color: "#CCC3D8" }}
            onClick={() => setShowGains(!showGains)}
          >
            <div
              className="relative w-10 h-5 rounded-full transition-colors duration-200"
              style={{ background: showGains ? "#29E283" : "#465196" }}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${showGains ? "translate-x-5" : "translate-x-0"}`} />
            </div>
            Show Defits
          </div>
        )}
      </div>

      {/* Monthly Totals */}
      <section aria-label="Activity summary" className="grid grid-cols-2 gap-3">
        <article
          className="rounded-lg p-3 flex flex-col gap-1"
          style={{ background: "rgba(35,46,110,0.75)", border: "1px solid #465196" }}
        >
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#CCC3D8" }}>Distance</span>
          <span className="text-lg font-bold tabular-nums" style={{ color: "#E9DDFF" }}>{totalKm.toFixed(2)} km</span>
        </article>
        <article
          className="rounded-lg p-3 flex flex-col gap-1"
          style={{ background: "rgba(35,46,110,0.75)", border: "1px solid #465196" }}
        >
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#CCC3D8" }}>Total Earned</span>
          {pointValue ? (
            <>
              <span className="text-lg font-bold tabular-nums" style={{ color: "#29E283" }}>{Math.round(totalEarned / pointValue)} pts</span>
              <span className="text-xs tabular-nums" style={{ color: "#CCC3D8" }}>({totalEarned.toFixed(2)} $)</span>
            </>
          ) : (
            <span className="text-lg font-bold tabular-nums" style={{ color: "#29E283" }}>{totalEarned.toFixed(2)} $</span>
          )}
        </article>
      </section>

      {/* Activity Type Filter Tabs */}
      <section aria-label="Filter activities" className="grid grid-cols-5 gap-1 p-1.5 rounded-md" style={{ background: "#101742", border: "1px solid #465196" }}>
        {FILTERS.map(f => (
          <button
            key={f.id}
            type="button"
            onClick={() => setActiveFilter(f.id)}
            className="inline-flex items-center justify-center gap-1 py-2 px-1 rounded-sm text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              background: activeFilter === f.id ? "#2D387A" : "transparent",
              color: activeFilter === f.id ? "#E9DDFF" : "#CCC3D8",
            }}
          >
            {f.id === "run" ? (
              <span className="inline-flex items-center gap-0.5">
                <span className="flex flex-col gap-0.5">
                  <span className="block h-px w-1 rounded-full" style={{ background: "currentColor", opacity: 0.7 }} />
                  <span className="block rounded-full" style={{ height: "1px", width: "6px", background: "currentColor", opacity: 0.5 }} />
                  <span className="block h-px w-1 rounded-full" style={{ background: "currentColor", opacity: 0.7 }} />
                </span>
                <FaRunning style={{ fontSize: "14px" }} />
              </span>
            ) : f.icon ? (
              <span className="material-symbols-outlined" style={{ fontSize: "16px", lineHeight: 1 }} aria-hidden="true">{f.icon}</span>
            ) : null}
            <span>{f.label}</span>
          </button>
        ))}
      </section>

      {/* Activity List */}
      <section aria-label="Activity history">
        <ul className="flex flex-col gap-3">
          {filteredRows.map(row => {
            const type = getActivityType(row.activity_name);
            const gainDefit = (defitsEnabled && showGains)
              ? (row.defit_amount * row.participation_percentage * defitPrice) / 100
              : 0;
            const totalReward = Number(row.boost ?? 0) + gainDefit;
            const paceVal = calcPace(row.duration, row.kilometers, row.activity_name);
            const isBike = type === "cycle";
            const isSwim = type === "swim";
            return (
              <li key={row.id}>
                <article
                  className="w-full rounded-lg p-4 flex flex-col gap-3"
                  style={{ background: "#232E6E", border: "1px solid #465196" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ActivityIcon name={row.activity_name} />
                      <div className="flex flex-col gap-0.5">
                        <span className="text-base font-semibold capitalize" style={{ color: "#E9DDFF" }}>
                          {row.activity_name || "Activity"}
                        </span>
                        <span className="text-xs" style={{ color: "#CCC3D8" }}>
                          {isClient ? `${fmtDate(row.date_claimed)} · ${fmtTime(row.date_claimed)}` : ""} · {row.user_name}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      {pointValue ? (
                        <>
                          <span className="text-base font-semibold tabular-nums" style={{ color: "#29E283" }}>
                            {Math.round(totalReward / pointValue)} pts
                          </span>
                          <span className="text-xs tabular-nums" style={{ color: "#CCC3D8" }}>
                            ({totalReward.toFixed(2)} $)
                          </span>
                        </>
                      ) : (
                        <span className="text-base font-semibold tabular-nums" style={{ color: "#29E283" }}>
                          {totalReward.toFixed(2)} $
                        </span>
                      )}
                      {defitsEnabled && showGains && (
                        <span className="text-xs tabular-nums" style={{ color: "#FFAFD1" }}>
                          {row.defit_amount} Defits
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-3" style={{ borderTop: "1px solid rgba(70,81,150,0.6)" }}>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs" style={{ color: "#CCC3D8" }}>Distance</span>
                      <span className="text-sm font-semibold tabular-nums" style={{ color: "#E9DDFF" }}>{Number(row.kilometers ?? 0).toFixed(2)} km</span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs" style={{ color: "#CCC3D8" }}>Duration</span>
                      <span className="text-sm font-semibold tabular-nums" style={{ color: "#E9DDFF" }}>{fmtDuration(row.duration)}</span>
                    </div>
                    <div className="flex flex-col gap-0.5 items-end">
                      <span className="text-xs" style={{ color: "#CCC3D8" }}>{isBike ? "Speed" : isSwim ? "Pace" : "Pace"}</span>
                      <span className="text-sm font-semibold tabular-nums" style={{ color: "#E9DDFF" }}>{paceVal ?? "—"}</span>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </section>

      <div ref={sentinelRef} className="py-4 text-center text-sm" style={{ color: "rgba(204,195,216,0.4)" }}>
        {loading ? "Loading..." : !hasMore ? "End of activities" : ""}
      </div>
    </main>
  );
}
