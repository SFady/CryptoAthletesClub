"use client";

import { useEffect, useRef, useState } from "react";
import { useDefitPrice } from "../api/useDefitPrice/useDefitPrice";
import { FaRunning, FaWalking, FaBiking, FaSwimmer, FaTshirt, FaSocks, FaShoePrints } from "react-icons/fa";
import { GiShorts, GiWatch } from "react-icons/gi";
import { sqrtPercent } from "@/lib/percent";
import { isAndroidNative, hcCheckPermissions, hcReadActivities } from "../healthConnectBridge";

function TierStars({ tier = 2 }) {
  const starPath = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.87L12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01z";
  const filledColor = tier === 1 ? "#6B7280" : tier === 3 ? "#FBBF24" : "#00BFFF";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="w-2.5 h-2.5" aria-hidden="true">
          <path d={starPath} fill={i <= tier ? filledColor : "none"} stroke={i <= tier ? "none" : "#64748B"} strokeWidth={1.5} />
        </svg>
      ))}
    </div>
  );
}

function EquipCard({ name, Icon, owned, level, condition, tier = 2, onClick }) {
  const pct = (v) => `${Math.min(100, Math.max(0, (v / 10) * 100))}%`;

  const cardStyle = {
    background: "linear-gradient(to bottom, rgba(45,56,122,0.85), rgba(16,23,66,0.90))",
    border: "1px solid #465196",
    borderBottom: "2px solid #958DA1",
    boxShadow: "0 6px 14px rgba(5,8,30,0.5), inset 0 1px 0 rgba(255,255,255,0.12)",
  };

  const tierColor = tier === 1 ? "#6B7280" : tier === 3 ? "#FBBF24" : "#00BFFF";
  const iconContainerStyle = { background: "rgba(55,66,135,0.80)", border: "1px solid rgba(70,81,150,0.80)", color: tierColor };

  return (
    <li
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick?.()}
      className="cursor-pointer flex flex-col gap-2 px-2.5 py-2 rounded-2xl backdrop-blur-md transition-transform duration-100 active:translate-y-px select-none"
      style={cardStyle}
    >
      <div className="w-full flex items-stretch justify-start gap-1.5">
        <div className="w-6 self-stretch rounded-sm flex items-center justify-center flex-shrink-0" style={iconContainerStyle}>
          <Icon style={{ fontSize: 16 }} />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[11px] font-semibold tracking-wide leading-tight truncate" style={{ color: "#E9DDFF" }}>{name}</span>
          <TierStars tier={tier} />
        </div>
      </div>
      <div className="flex items-center gap-1.5 w-full">
        <span className="w-6 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined" style={{ fontSize: "12px", lineHeight: 1, color: "#D2BBFF", fontVariationSettings: "'FILL' 1" }} aria-hidden="true">star</span>
        </span>
        <div className="relative flex-1 h-2.5 rounded-full overflow-hidden"
          style={{ background: "rgba(16,23,66,0.90)", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.5)" }}>
          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(level), background: "linear-gradient(to right, #4F46E5, #BF037A)" }} />
          <span className="absolute left-0 right-0 text-center text-[9px] font-semibold tabular-nums leading-none" style={{ color: "#E9DDFF", top: "50%", transform: "translateY(-50%)" }}>{level}/10</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 w-full">
        <span className="w-6 flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined" style={{ fontSize: "12px", lineHeight: 1, color: "#29E283", fontVariationSettings: "'FILL' 1" }} aria-hidden="true">shield</span>
        </span>
        <div className="relative flex-1 h-2.5 rounded-full overflow-hidden"
          style={{ background: "rgba(16,23,66,0.90)", border: "1px solid rgba(255,255,255,0.1)", boxShadow: "inset 0 1px 2px rgba(0,0,0,0.5)" }}>
          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(condition), background: "linear-gradient(to right, #065F46, #29E283)" }} />
          <span className="absolute left-0 right-0 text-center text-[9px] font-semibold tabular-nums leading-none" style={{ color: "#E9DDFF", top: "50%", transform: "translateY(-50%)" }}>{condition}/10</span>
        </div>
      </div>
    </li>
  );
}

function GearModal({ card, onClose }) {
  if (!card) return null;
  const { name, owned, level, condition } = card;
  const pct = (v) => `${Math.min(100, Math.max(0, (v / 10) * 100))}%`;

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-4"
      style={{ background: "rgba(16,23,66,0.80)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-lg p-6 flex flex-col gap-4"
        style={{ background: "#232E6E", border: "1px solid #465196", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold" style={{ color: "#E9DDFF" }}>{name}</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
              style={owned ? { background: "#065F46", color: "#E9DDFF" } : { background: "#374287", color: "#CCC3D8" }}>
              {owned ? "Equipped" : "Available"}
            </span>
          </div>
          <button onClick={onClose} aria-label="Close modal"
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: "#2D387A", border: "1px solid #465196", color: "#CCC3D8" }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-2 rounded-md p-3" style={{ background: "#192566", border: "1px solid #465196" }}>
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0" fill="#D2BBFF"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.87L12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01z"/></svg>
            <span className="text-xs w-12" style={{ color: "#CCC3D8" }}>Level</span>
            <div className="relative flex-1 h-4 rounded-full overflow-hidden flex items-center justify-center" style={{ background: "#374287" }}>
              <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(level), background: "linear-gradient(to right, #4F46E5, #BF037A)" }} />
              <span className="relative z-10 text-xs font-semibold tabular-nums" style={{ color: "#E9DDFF" }}>{level}/10</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="w-4 h-4 flex-shrink-0" fill="#29E283"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            <span className="text-xs w-12" style={{ color: "#CCC3D8" }}>State</span>
            <div className="relative flex-1 h-4 rounded-full overflow-hidden flex items-center justify-center" style={{ background: "#374287" }}>
              <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: pct(condition), background: "linear-gradient(to right, #065F46, #29E283)" }} />
              <span className="relative z-10 text-xs font-semibold tabular-nums" style={{ color: "#E9DDFF" }}>{condition}/10</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button className="w-full py-2.5 px-4 rounded-full flex items-center justify-between font-semibold text-sm text-white hover:opacity-90 transition-opacity"
            style={{ background: "linear-gradient(to right, #4F46E5, #BF037A)" }}>
            <span className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                <circle cx="12" cy="12" r="10"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v8M8 12l4-4 4 4"/>
              </svg>
              Upgrade
            </span>
            <span>-- $</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button className="py-2.5 px-3 rounded-full flex items-center justify-center gap-1.5 font-semibold text-sm text-white hover:opacity-90 transition-opacity"
              style={{ background: "#BF037A" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"/>
              </svg>
              Buy
            </button>
            <button className="py-2.5 px-3 rounded-full flex items-center justify-center gap-1.5 font-semibold text-sm hover:opacity-80 transition-opacity"
              style={{ background: "#2D387A", border: "1px solid #465196", color: "#CCC3D8" }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zM3 12h1m16 0h1M12 3v1m0 16v1"/>
              </svg>
              Sell
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function authHeader() {
  try {
    const { token } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

export default function Home() {
  const [defitAmount, setDefitAmount] = useState(0);
  const [dollarAmount, setDollarAmount] = useState(0);
  const [user_liquidity, setUserLiquidity] = useState(0);

  const USER_ID_MAP = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" };

  const [selected, setSelected] = useState("1");
  const [runnerDropdownOpen, setRunnerDropdownOpen] = useState(false);
  const runnerDropdownRef = useRef(null);
  const [activityType, setActivityType] = useState("Run");
  const [gearModal, setGearModal] = useState(null);

  const { price: defitPrice } = useDefitPrice();

  const [open, setOpen] = useState(false);
  const [showDefits, setShowDefits] = useState(false);
  const [pointValue, setPointValue] = useState(null);
  const [boostMax, setBoostMax] = useState(null);
  const [stravaConnected, setStravaConnected] = useState(false);
  const [stravaActivities, setStravaActivities] = useState(null);
  const [stravaPopup, setStravaPopup] = useState(false);
  const [dbDates, setDbDates] = useState(new Set());
  const [dbDays, setDbDays] = useState(new Set());
  const [stravaUserId, setStravaUserId] = useState(null);
  const [stravaUsername, setStravaUsername] = useState(null);
  const [maxDefits, setMaxDefits] = useState(null);
  const [quickEntryStatus, setQuickEntryStatus] = useState({});
  const [earnedToast, setEarnedToast] = useState(null);
  const [isAndroid, setIsAndroid] = useState(false);
  const [activitySource, setActivitySource] = useState("strava");
  const [fetchingActivities, setFetchingActivities] = useState(false);

  const fetchBoostMax = async (athleteId) => {
    try {
      const [wRes, dRes] = await Promise.all([
        fetch("/api/wallet"),
        fetch("/api/get-distributions", { headers: authHeader() }),
      ]);
      const wallet = await wRes.json();
      const distrib = await dRes.json();
      const disponible = Number(wallet.usdc ?? 0);
      if (isNaN(disponible) || wallet.error) { setBoostMax(null); return; }
      const u = distrib.byUser?.find(r => String(r.id) === String(athleteId));
      if (!u) { setBoostMax(null); return; }
      const allInvestValues = distrib.byUser.map(r => r.initial_liquidity);
      const userInvest = u.initial_liquidity;
      const percent = sqrtPercent(userInvest, allInvestValues);
      setBoostMax(0.5 * disponible * percent);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDefitAmount = async (athleteId) => {
    try {
      const res = await fetch(`/api/get-user-defit-amount?id=${athleteId}`, { headers: authHeader() });
      const data = await res.json();
      setDefitAmount(Number(data.defits) ?? 0);
      setDollarAmount(Number(data.dollars) ?? 0);
      setUserLiquidity(Number(data.user_liquidity) ?? 0);
    } catch (error) {
      console.error("Erreur fetch DEFIT:", error);
    }
  };

  useEffect(() => {
    let finalId = localStorage.getItem("selectedAthlete");
    if (!finalId) {
      try {
        const raw = localStorage.getItem("auth_session");
        if (raw) {
          const { user } = JSON.parse(raw);
          finalId = USER_ID_MAP[user] ?? "1";
        }
      } catch { /* ignore */ }
    }
    finalId = finalId ?? "1";

    setIsAndroid(isAndroidNative());
    setSelected(finalId);
    localStorage.setItem("selectedAthlete", finalId);
    fetchDefitAmount(finalId);
    fetchBoostMax(finalId);
    fetch('/api/app-config?key=show_defits', { headers: authHeader() }).then(r => r.json()).then(d => setShowDefits(d.value === 'true')).catch(() => {});
    fetch('/api/app-config?key=point_value_$', { headers: authHeader() }).then(r => r.json()).then(d => setPointValue(Number(d.value) || null)).catch(() => {});

    try {
      const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
      const userId = USER_ID_MAP[user];
      if (userId) {
        fetch(`/api/profil?id=${userId}`, { headers: authHeader() })
          .then(r => r.json())
          .then(d => setStravaConnected(!!d.stravaConnected));
      }
    } catch { /* ignore */ }
  }, []);

  const handleSelectId = (id) => {
    setSelected(id);
    setRunnerDropdownOpen(false);
    localStorage.setItem("selectedAthlete", id);
    fetchDefitAmount(id);
    fetchBoostMax(id);
  };

  useEffect(() => {
    if (!runnerDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (runnerDropdownRef.current && !runnerDropdownRef.current.contains(e.target)) {
        setRunnerDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [runnerDropdownOpen]);

  const dataBySelected = {
    "1": {
      "T-Shirt":   ["A", "10", 2],
      "Shorts":    ["A", "10", 2],
      "Socks":     ["A", "10", 2],
      "Shoes":     ["A", "10", 2],
      "Watch":     ["A", "10", 2],
      "Character": ["A", "10", 2],
    },
    "2": {
      "T-Shirt":   [, "10", 2],
      "Shorts":    [, "10", 2],
      "Socks":     [, "10", 2],
      "Shoes":     [, "10", 2],
      "Watch":     [, "10", 2],
      "Character": [, "10", 2],
    },
    "3": {
      "T-Shirt":   ["A", "10", 2],
      "Shorts":    ["A", "10", 2],
      "Socks":     ["A", "10", 2],
      "Shoes":     [, "10", 1],
      "Watch":     [, "10", 1],
      "Character": [, "10", 1],
    },
    "4": {
      "T-Shirt":   [, "10", 2],
      "Shorts":    [, "10", 2],
      "Socks":     ["A", "10", 2],
      "Shoes":     [, "10", 2],
      "Watch":     [, "10", 2],
      "Character": [, "10", 2],
    },
  };

  const activityIcon = {
    Run: (
      <span className="inline-flex items-center gap-0.5">
        <span className="flex flex-col gap-0.5">
          <span className="block h-px w-1.5 bg-white/60 rounded-full" />
          <span className="block h-px w-1 bg-white/40 rounded-full" />
          <span className="block h-px w-1.5 bg-white/60 rounded-full" />
        </span>
        <FaRunning className="text-white/80 text-lg" />
      </span>
    ),
    Walk: <FaWalking className="text-white/80 text-lg" />,
    Ride: <FaBiking className="text-white/80 text-lg" />,
    Swim: <FaSwimmer className="text-white/80 text-lg" />,
  };

  const activityTypeId = { Run: "1", Walk: "2", Ride: "3", Swim: "4" };
  const activityCoeff = { "1": 1, "2": 1, "3": 1 / 3, "4": 5 };
  const activityKmCap = { "1": 100, "2": 100, "3": 300, "4": 20 };

  const handleQuickEntry = async (a) => {
    const id = a.id;
    setQuickEntryStatus(prev => ({ ...prev, [id]: "loading" }));
    try {
      const type = activityTypeId[a.sport_type] ?? "1";
      const km = a.distance / 1000;
      const coeff = activityCoeff[type] ?? 1;
      const kmCap = activityKmCap[type] ?? 100;
      const x = Math.min(km, kmCap) * coeff;
      const score = 100 * Math.pow(x / 100, 0.179);
      const defitAmountVal = maxDefits ? (score / 100) * maxDefits : 0;
      const participationPercentage = stravaUsername === "usopp" ? 100 : 50;

      const d = new Date(a.start_date ?? a.start_date_local);
      const pad = (n) => String(n).padStart(2, "0");
      const dateClaimed = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
      const timeClaimed = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
      const movingSeconds = Math.round(a.moving_time ?? 0);
      const durationH = Math.floor(movingSeconds / 3600);
      const durationM = Math.floor((movingSeconds % 3600) / 60);
      const durationS = movingSeconds % 60;

      const fd = new FormData();
      fd.set("user_id", stravaUserId);
      fd.set("date_claimed", dateClaimed);
      fd.set("time_claimed", timeClaimed);
      fd.set("defit_amount", defitAmountVal.toFixed(2));
      fd.set("activity_type", type);
      fd.set("participation_percentage", String(participationPercentage));
      fd.set("kilometers", km.toFixed(2));
      fd.set("duration_h", String(durationH));
      fd.set("duration_m", String(durationM));
      fd.set("duration_s", String(durationS));
      fd.set("weth_value", "0");
      fd.set("current_liquidity", "0");
      fd.set("pool_weth", "0");
      fd.set("pool_usdc", "0");
      fd.set("rewards_weth", "0");
      fd.set("rewards_usdc", "0");

      const res = await fetch("/api/insert-data", { method: "POST", body: fd, headers: authHeader() });
      if (!res.ok) throw new Error("insert failed");
      const data = await res.json();
      if (!data.activityId) throw new Error("no activityId returned");

      const km10 = Math.round(km * 10);
      const timeKey = `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
      setDbDates(prev => new Set(prev).add(`${dateClaimed}_${timeKey}_${a.sport_type}_${km10}`));
      setDbDays(prev => new Set(prev).add(dateClaimed));

      const transferRes = await fetch("/api/transfer-boost", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({
          userId: stravaUserId,
          activityId: data.activityId,
          boostAmount: data.fees,
          bonusAmount: data.bonus,
          benefAmount: data.benef,
        }),
      });
      const transferData = await transferRes.json().catch(() => ({}));
      if (!transferRes.ok || transferData.error) throw new Error(transferData.error ?? "transfer failed");

      await fetch("/api/send-bonus", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({ activityId: data.activityId, minNonce: transferData.nextNonce ?? undefined }),
      }).catch(() => {});

      setQuickEntryStatus(prev => ({ ...prev, [id]: "done" }));
      const earned = Number(data.fees ?? 0);
      if (earned > 0) {
        setStravaPopup(false);
        setEarnedToast(earned);
        setTimeout(() => setEarnedToast(null), 4000);
      }
    } catch {
      setQuickEntryStatus(prev => ({ ...prev, [id]: "error" }));
    }
  };

  const handleHCButton = async () => {
    setFetchingActivities(true);
    try {
      const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
      const userId = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" }[user];
      if (!userId) { setFetchingActivities(false); return; }
      const { hasAllPermissions } = await hcCheckPermissions();
      if (!hasAllPermissions) {
        alert("Autorise d'abord Health Connect dans la page Profil");
        return;
      }
      const [hcData, dbRes] = await Promise.all([
        hcReadActivities(7),
        fetch(`/api/get-users-activities?userId=${userId}&limit=1000`, { headers: authHeader() }),
      ]);
      const dbData = await dbRes.json();
      const pad = (n) => String(n).padStart(2, "0");
      const dbEntries = new Set();
      (dbData.result ?? []).forEach(a => {
        const date = String(a.date_claimed).slice(0, 10);
        const typeMap = { "1": "Run", "2": "Walk", "3": "Ride", "4": "Swim" };
        const type = typeMap[String(a.activity_type)] ?? "Walk";
        const km = Math.round(Number(a.kilometers) * 10);
        if (a.time_claimed) {
          const rawT = String(a.time_claimed).replace(/:/g, "");
          const time = (rawT + "000000").slice(0, 6);
          dbEntries.add(`${date}_${time}_${type}_${km}`);
        }
        dbEntries.add(`${date}_${type}_${km}`);
      });
      setDbDates(dbEntries);
      setDbDays(new Set((dbData.result ?? []).filter(a => a.tx_boost).map(a => String(a.date_claimed).slice(0, 10))));
      setMaxDefits(Number(dbData.result?.[0]?.max_defits ?? 0));
      setStravaUserId(userId);
      setStravaUsername(user);
      const normalized = (hcData.activities ?? []).map(a => {
        const utc = new Date(a.startTime);
        const localISO = new Date(utc.getTime() - utc.getTimezoneOffset() * 60000)
          .toISOString().slice(0, 19);
        return {
          id: a.id,
          sport_type: a.type,
          start_date: a.startTime,
          start_date_local: localISO,
          distance: a.distanceKm * 1000,
          moving_time: Math.round(a.durationMin * 60),
        };
      });
      setStravaActivities(normalized);
      setActivitySource("hc");
      setStravaPopup(true);
    } catch (e) {
      console.error("HC activities error:", e);
    } finally {
      setFetchingActivities(false);
    }
  };

  const avatarSrc = activityType === "Walk"
    ? "/images/walker.png"
    : activityType === "Swim"
    ? "/images/swimmer.png"
    : activityType === "Cycle"
    ? "/images/cycler.png"
    : "/images/runner.png";

  const activityTabs = [
    { key: "Run",   label: "Run",   icon: (
      <svg className="w-5 h-4 shrink-0" viewBox="0 0 28 24" fill="currentColor" aria-hidden="true">
        <rect x="1.5" y="7" width="5.5" height="2" rx="1"/>
        <rect x="2.5" y="11" width="3.5" height="2" rx="1"/>
        <rect x="1.5" y="15" width="5.5" height="2" rx="1"/>
        <circle cx="19" cy="4.5" r="2.1"/>
        <path d="M16.2 8.2c-.6 0-1.2.2-1.7.6l-2.6 2.1a1 1 0 0 0 1.2 1.6l2.1-1.6 1.5.7-2.2 4.3-3.6.7a1.1 1.1 0 0 0 .4 2.1l4.4-.8c.4-.1.8-.3 1-.7l1.5-2.9 2.1 1.8-.8 4.1a1.1 1.1 0 1 0 2.1.4l1-4.9c.1-.4 0-.9-.4-1.2l-2.4-2.1 1-2.1 1.5 1.1c.3.2.7.3 1.1.2l2.1-.5a1 1 0 1 0-.5-1.9l-1.5.4-1.9-1.5a2.8 2.8 0 0 0-1.7-.7h-1.8Z"/>
      </svg>
    )},
    { key: "Walk",  label: "Walk",  icon: <span className="material-symbols-outlined shrink-0" style={{ fontSize: "16px" }} aria-hidden="true">directions_walk</span> },
    { key: "Cycle", label: "Cycle", icon: <span className="material-symbols-outlined shrink-0" style={{ fontSize: "16px" }} aria-hidden="true">directions_bike</span> },
    { key: "Swim",  label: "Swim",  icon: <span className="material-symbols-outlined shrink-0" style={{ fontSize: "16px" }} aria-hidden="true">pool</span> },
  ];

  const leftCards = [
    { key: "Character", name: "Runner",  Icon: FaRunning },
    { key: "T-Shirt",   name: "T-Shirt", Icon: FaTshirt  },
    { key: "Socks",     name: "Socks",   Icon: FaSocks   },
  ];

  const rightCards = [
    { key: "Watch",  name: "Watch",  Icon: GiWatch      },
    { key: "Shorts", name: "Shorts", Icon: GiShorts     },
    { key: "Shoes",  name: "Shoes",  Icon: FaShoePrints },
  ];

  const getCardProps = (key) => {
    const [col1, col2, tier] = dataBySelected[selected]?.[key] ?? [];
    const owned = col1 !== undefined;
    const level = parseInt(col2) || 0;
    return { owned, level, condition: level, tier: tier ?? 2 };
  };

  return (
    <main className="relative w-full max-w-[1600px] mx-auto px-4 md:px-16 flex flex-col gap-3 pt-3 md:pt-3 md:pb-0">

      {/* Toast */}
      {earnedToast !== null && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] px-8 py-6 rounded-2xl shadow-2xl border border-[#D6C48A]/40 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-xl flex flex-col items-center text-center">
          <span>You earned :</span>
          <span className="text-[#D6C48A]">{earnedToast.toFixed(2)} $</span>
        </div>
      )}

      {/* Strava / HC popup */}
      {stravaPopup && stravaActivities && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(16,23,66,0.80)", backdropFilter: "blur(4px)" }}
          onClick={() => setStravaPopup(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg p-4 flex flex-col gap-3"
            style={{
              background: "linear-gradient(to bottom, rgba(55,66,135,0.95), rgba(25,37,102,0.95))",
              border: "1px solid #465196",
              boxShadow: "0 20px 50px rgba(5,8,30,0.75), inset 0 1px 0 rgba(255,255,255,0.14)",
              backdropFilter: "blur(12px)",
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0" style={{ color: "#29E283" }} aria-hidden="true">
                  <path d="M2.5 12h3.5l2.2-6.5 3.6 13 2.5-6.5h7.2"/>
                </svg>
                <h2 className="font-bold text-base leading-none truncate" style={{ color: "#E9DDFF" }}>Recent activities</h2>
              </div>
              <button
                onClick={() => setStravaPopup(false)}
                aria-label="Close recent activities"
                className="inline-flex items-center justify-center w-10 h-10 rounded-md flex-shrink-0 transition-colors"
                style={{ background: "#2D387A", border: "1px solid #465196", color: "#CCC3D8" }}
              >
                <span className="material-symbols-outlined" style={{ fontSize: "24px", lineHeight: 1 }} aria-hidden="true">close</span>
              </button>
            </div>

            {/* Activity list */}
            {stravaActivities.filter(a => a.sport_type in activityTypeId).length === 0 ? (
              <p className="text-sm text-center" style={{ color: "#CCC3D8" }}>No activity this week</p>
            ) : (
              <ul className="flex flex-col gap-2 overflow-y-auto max-h-[55vh]">
                {stravaActivities.filter(a => a.sport_type in activityTypeId).sort((a, b) => new Date(b.start_date) - new Date(a.start_date)).map(a => {
                  const sdKey = new Date(a.start_date ?? a.start_date_local);
                  const dateKey = `${sdKey.getUTCFullYear()}-${String(sdKey.getUTCMonth() + 1).padStart(2, "0")}-${String(sdKey.getUTCDate()).padStart(2, "0")}`;
                  const timeKey = `${String(sdKey.getUTCHours()).padStart(2, "0")}${String(sdKey.getUTCMinutes()).padStart(2, "0")}00`;
                  const km = Math.round((a.distance / 1000) * 10);
                  const alreadyIn = dbDates.has(`${dateKey}_${timeKey}_${a.sport_type}_${km}`)
                                 || dbDates.has(`${dateKey}_${a.sport_type}_${km}`);
                  const dayUsed = !alreadyIn && dbDays.has(dateKey);
                  const done = quickEntryStatus[a.id] === "done" || alreadyIn;
                  const loading = quickEntryStatus[a.id] === "loading";
                  const error = quickEntryStatus[a.id] === "error";

                  const sportIcon = {
                    Run: (
                      <svg className="w-5 h-4" viewBox="0 0 28 24" fill="currentColor" style={{ color: "#D2BBFF" }} aria-hidden="true">
                        <rect x="1.5" y="7" width="5.5" height="2" rx="1"/>
                        <rect x="2.5" y="11" width="3.5" height="2" rx="1"/>
                        <rect x="1.5" y="15" width="5.5" height="2" rx="1"/>
                        <circle cx="19" cy="4.5" r="2.1"/>
                        <path d="M16.2 8.2c-.6 0-1.2.2-1.7.6l-2.6 2.1a1 1 0 0 0 1.2 1.6l2.1-1.6 1.5.7-2.2 4.3-3.6.7a1.1 1.1 0 0 0 .4 2.1l4.4-.8c.4-.1.8-.3 1-.7l1.5-2.9 2.1 1.8-.8 4.1a1.1 1.1 0 1 0 2.1.4l1-4.9c.1-.4 0-.9-.4-1.2l-2.4-2.1 1-2.1 1.5 1.1c.3.2.7.3 1.1.2l2.1-.5a1 1 0 1 0-.5-1.9l-1.5.4-1.9-1.5a2.8 2.8 0 0 0-1.7-.7h-1.8Z"/>
                      </svg>
                    ),
                    Walk: <span className="material-symbols-outlined" style={{ fontSize: "16px", lineHeight: 1, color: "#D2BBFF" }} aria-hidden="true">directions_walk</span>,
                    Ride: <span className="material-symbols-outlined" style={{ fontSize: "16px", lineHeight: 1, color: "#D2BBFF" }} aria-hidden="true">directions_bike</span>,
                    Swim: <span className="material-symbols-outlined" style={{ fontSize: "16px", lineHeight: 1, color: "#D2BBFF" }} aria-hidden="true">pool</span>,
                  };

                  return (
                    <li
                      key={a.id}
                      className={`rounded-md px-3 py-3 grid items-center gap-2 transition-colors ${dayUsed ? "opacity-40" : ""}`}
                      style={{
                        gridTemplateColumns: "22px 1fr auto 36px",
                        background: "rgba(16,23,66,0.85)",
                        border: "1px solid rgba(70,81,150,0.80)",
                      }}
                    >
                      <span className="justify-self-center flex items-center">{sportIcon[a.sport_type] ?? sportIcon.Run}</span>
                      <span className="text-sm whitespace-nowrap tabular-nums" style={{ color: "#CCC3D8" }}>
                        {(() => {
                          const d = new Date(a.start_date_local);
                          const pad = (n) => String(n).padStart(2, "0");
                          return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
                        })()}
                      </span>
                      <span className="font-bold text-sm whitespace-nowrap text-right tabular-nums" style={{ color: "#FBBF24" }}>{(a.distance / 1000).toFixed(2)} km</span>
                      <button
                        type="button"
                        disabled={done || dayUsed || loading}
                        onClick={() => handleQuickEntry(a)}
                        className="w-9 h-9 rounded-sm flex items-center justify-center transition-colors"
                        style={
                          done && !dayUsed
                            ? { background: "#065F46", border: "1px solid #29E283", color: "#E9DDFF", cursor: "default" }
                            : dayUsed
                            ? { background: "transparent", border: "1px solid rgba(70,81,150,0.4)", color: "rgba(255,255,255,0.2)", cursor: "not-allowed" }
                            : error
                            ? { background: "rgba(190,18,60,0.1)", border: "1px solid rgba(190,18,60,0.4)", color: "#fb7185" }
                            : { background: "transparent", border: "1px solid rgba(70,81,150,0.5)" }
                        }
                      >
                        {loading ? (
                          <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 animate-spin">
                            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={3} strokeOpacity="0.25" />
                            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
                          </svg>
                        ) : (done || error) ? (
                          <span className="material-symbols-outlined" style={{ fontSize: "20px", lineHeight: 1, color: done && !dayUsed ? "#E9DDFF" : "#fb7185" }} aria-hidden="true">
                            {done && !dayUsed ? "check" : "error"}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Runner selector + sync button */}
      <div className="w-full max-w-sm md:max-w-[550px] mx-auto flex items-center justify-between gap-3">
        <div className="relative" ref={runnerDropdownRef}>
          <button
            type="button"
            onClick={() => setRunnerDropdownOpen(v => !v)}
            className="inline-flex items-center justify-between gap-4 h-12 min-w-40 px-4 rounded-md text-base font-medium focus:outline-none"
            style={{ background: "#2D387A", border: "1px solid #465196", color: "#E9DDFF" }}
          >
            <span>{{ "1": "Usopp", "2": "DTeach", "3": "Nico Robin", "4": "Jinbe" }[selected]}</span>
            <span className="material-symbols-outlined" style={{ fontSize: "20px", lineHeight: 1, color: "#CCC3D8" }} aria-hidden="true">expand_more</span>
          </button>
          {runnerDropdownOpen && (
            <ul
              className="absolute left-0 mt-1 w-full rounded-md z-20 shadow-lg overflow-hidden"
              style={{ background: "#374287", border: "1px solid #465196" }}
            >
              {[{ id: "1", name: "Usopp" }, { id: "3", name: "Nico Robin" }, { id: "2", name: "DTeach" }, { id: "4", name: "Jinbe" }].map(r => (
                <li
                  key={r.id}
                  onClick={() => handleSelectId(r.id)}
                  className="px-4 py-3 text-base font-medium cursor-pointer transition-colors"
                  style={{ color: selected === r.id ? "#E9DDFF" : "#CCC3D8", background: selected === r.id ? "#2D387A" : "transparent" }}
                >
                  {r.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {isAndroid ? (
          <button
            onClick={handleHCButton}
            disabled={fetchingActivities}
            title="Fetch Health Connect activities"
            className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-md transition-colors"
            style={{ background: "#2D387A", border: "1px solid #465196", color: "#E9DDFF" }}
          >
            {fetchingActivities ? (
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 animate-spin flex-shrink-0">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={3} strokeOpacity="0.25"/>
                <path d="M21 12a9 9 0 0 0-9-9" stroke="#29E283" strokeWidth={3} strokeLinecap="round"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0" style={{ color: "#29E283" }}>
                <path d="M2.5 12h3.5l2.2-6.5 3.6 13 2.5-6.5h7.2"/>
              </svg>
            )}
            <span className="material-symbols-outlined flex-shrink-0" style={{ fontSize: "18px", lineHeight: 1, color: "#CCC3D8" }} aria-hidden="true">arrow_forward</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-6 h-6 flex-shrink-0" style={{ color: "#D2BBFF" }}>
              <rect x="6" y="2" width="12" height="20" rx="2.6" fill="currentColor" fillOpacity="0.16"/>
              <line x1="10" y1="5" x2="14" y2="5"/>
              <line x1="9.5" y1="19" x2="14.5" y2="19"/>
            </svg>
          </button>
        ) : (
          <button
            disabled={!stravaConnected}
            onClick={async () => {
              if (!stravaConnected) return;
              setFetchingActivities(true);
              try {
                const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
                const userId = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" }[user];
                if (!userId) { setFetchingActivities(false); return; }
                const [stravaRes, dbRes] = await Promise.all([
                  fetch(`/api/strava/activities?userId=${userId}`, { headers: authHeader() }),
                  fetch(`/api/get-users-activities?userId=${userId}&limit=1000`, { headers: authHeader() }),
                ]);
                const stravaData = await stravaRes.json();
                const dbData = await dbRes.json();
                const dbEntries = new Set();
                (dbData.result ?? []).forEach(a => {
                  const date = String(a.date_claimed).slice(0, 10);
                  const typeMap = { "1": "Run", "2": "Walk", "3": "Ride", "4": "Swim" };
                  const type = typeMap[String(a.activity_type)] ?? "Walk";
                  const km = Math.round(Number(a.kilometers) * 10);
                  if (a.time_claimed) {
                    const rawT = String(a.time_claimed).replace(/:/g, "");
                    const time = (rawT + "000000").slice(0, 6);
                    dbEntries.add(`${date}_${time}_${type}_${km}`);
                  }
                  dbEntries.add(`${date}_${type}_${km}`);
                });
                setDbDates(dbEntries);
                setDbDays(new Set((dbData.result ?? []).filter(a => a.tx_boost).map(a => String(a.date_claimed).slice(0, 10))));
                setStravaActivities(stravaData);
                setStravaUserId(userId);
                setStravaUsername(user);
                setMaxDefits(Number(dbData.result?.[0]?.max_defits ?? 0));
                setActivitySource("strava");
                setStravaPopup(true);
              } catch { /* ignore */ } finally {
                setFetchingActivities(false);
              }
            }}
            title="Fetch Strava activities"
            className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-md transition-colors"
            style={{
              background: "#2D387A",
              border: "1px solid #465196",
              color: stravaConnected ? "#E9DDFF" : "#CCC3D8",
              opacity: stravaConnected ? 1 : 0.5,
              cursor: stravaConnected ? "pointer" : "not-allowed",
            }}
          >
            {fetchingActivities ? (
              <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 animate-spin flex-shrink-0">
                <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={3} strokeOpacity="0.25"/>
                <path d="M21 12a9 9 0 0 0-9-9" stroke="#29E283" strokeWidth={3} strokeLinecap="round"/>
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 flex-shrink-0" style={{ color: "#29E283" }}>
                <path d="M2.5 12h3.5l2.2-6.5 3.6 13 2.5-6.5h7.2"/>
              </svg>
            )}
            <span className="material-symbols-outlined flex-shrink-0" style={{ fontSize: "18px", lineHeight: 1, color: "#CCC3D8" }} aria-hidden="true">arrow_forward</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="w-6 h-6 flex-shrink-0" style={{ color: "#D2BBFF" }}>
              <rect x="6" y="2" width="12" height="20" rx="2.6" fill="currentColor" fillOpacity="0.16"/>
              <line x1="10" y1="5" x2="14" y2="5"/>
              <line x1="9.5" y1="19" x2="14.5" y2="19"/>
            </svg>
          </button>
        )}
      </div>

      {/* Activity type segmented tabs */}
      <div className="w-full max-w-sm md:max-w-[550px] mx-auto grid grid-cols-4 gap-1 p-1.5 rounded-md"
        style={{ background: "#101742", border: "1px solid #465196" }}>
        {activityTabs.map(({ key, label, icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActivityType(key)}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-2 rounded-sm text-sm font-semibold whitespace-nowrap transition-colors"
            style={activityType === key
              ? { background: "#2D387A", color: "#E9DDFF" }
              : { color: "#CCC3D8" }}
          >
            {icon}
            <span className="leading-none">{label}</span>
          </button>
        ))}
      </div>

      {/* Equipment section */}
      <section className="relative w-full max-w-md md:max-w-[550px] mx-auto grid grid-cols-12 items-stretch gap-2" style={{ height: "300px" }}>
        {/* Left 3 columns */}
        <ul className="col-span-3 flex flex-col justify-between gap-2 h-full">
          {leftCards.map(({ key, name, Icon }) => {
            const { owned, level, condition, tier } = getCardProps(key);
            return (
              <EquipCard
                key={key}
                name={name}
                Icon={Icon}
                owned={owned}
                level={level}
                condition={condition}
                tier={tier}
                onClick={() => setGearModal({ name, owned, level, condition })}
              />
            );
          })}
        </ul>

        {/* Center 6 columns — avatar */}
        <div className="col-span-6 flex items-center justify-center h-full overflow-hidden">
          <div className="relative flex items-center justify-center w-full h-full">
            <div className="absolute w-32 h-48 rounded-full opacity-20 blur-3xl pointer-events-none" style={{ background: "#4F46E5" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatarSrc}
              alt="Athlete"
              className="relative z-10 w-auto object-contain"
              style={{ height: "290px" }}
              loading="eager"
            />
          </div>
        </div>

        {/* Right 3 columns */}
        <ul className="col-span-3 flex flex-col justify-between gap-2 h-full">
          {rightCards.map(({ key, name, Icon }) => {
            const { owned, level, condition, tier } = getCardProps(key);
            return (
              <EquipCard
                key={key}
                name={name}
                Icon={Icon}
                owned={owned}
                level={level}
                condition={condition}
                tier={tier}
                onClick={() => setGearModal({ name, owned, level, condition })}
              />
            );
          })}
        </ul>
      </section>

      {/* Max Reward Available */}
      <div className="w-full max-w-sm md:max-w-[550px] mx-auto rounded-full flex items-center justify-between px-6 py-3"
        style={{ background: "#2D387A", border: "1px solid #465196" }}>
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#E9DDFF" }}>Max Reward Available</span>
        <div className="flex flex-col items-end">
          {pointValue && boostMax !== null && !isNaN(boostMax) ? (
            <>
              <span className="font-bold text-base tabular-nums" style={{ color: "#29E283" }}>
                {Math.round(boostMax / pointValue).toLocaleString("fr-FR")} pts
              </span>
              <span className="text-xs tabular-nums" style={{ color: "#CCC3D8" }}>
                ({boostMax.toFixed(2)} $)
              </span>
            </>
          ) : (
            <span className="font-bold text-base tabular-nums" style={{ color: "#29E283" }}>
              {boostMax !== null && !isNaN(boostMax) ? boostMax.toFixed(2) : "—"} $
            </span>
          )}
        </div>
      </div>

      {/* Total Earned banner — matching reference */}
      <div className="w-full max-w-sm md:max-w-[550px] mx-auto rounded-lg"
        style={{ background: "linear-gradient(to right, #4F46E5, #BF037A)" }}>
        <div className="flex items-center justify-between px-6 py-3">
          <span className="font-bold text-sm uppercase tracking-wide text-white">TOTAL EARNED</span>
          <div className="flex flex-col items-end">
            {pointValue ? (
              <>
                <span className="font-bold text-base tabular-nums text-white">
                  {Math.round(Number(dollarAmount) / pointValue).toLocaleString("fr-FR")} pts
                </span>
                <span className="text-xs tabular-nums text-white/70">
                  ({Number(dollarAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $)
                </span>
              </>
            ) : (
              <span className="font-bold text-base tabular-nums text-white">
                {Number(dollarAmount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Gear modal */}
      {gearModal && <GearModal card={gearModal} onClose={() => setGearModal(null)} />}
    </main>
  );
}
