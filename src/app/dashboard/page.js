"use client";


import { useEffect, useState } from "react";
import { useDefitPrice } from "../api/useDefitPrice/useDefitPrice";
import { FaRunning, FaWalking, FaBiking, FaSwimmer, FaTshirt, FaSocks, FaShoePrints } from "react-icons/fa";
import { GiShorts, GiWatch } from "react-icons/gi";
import { sqrtPercent } from "@/lib/percent";
import { isAndroidNative, hcCheckPermissions, hcReadActivities } from "../healthConnectBridge";

function EquipCard({ name, Icon, hasData, starVal, shieldVal, featured, grow }) {
  const pct = (v) => `${Math.min(100, Math.max(0, (v / 10) * 100))}%`;
  return (
    <div
      className="rounded-lg px-1.5 py-1 flex flex-col gap-0.5"
      style={{
        background: "#5C42A6",
        border: featured
          ? "1.5px solid rgba(0,210,180,0.8)"
          : "1.5px solid rgba(255,255,255,0.12)",
        boxShadow: featured ? "0 0 10px rgba(0,210,180,0.25)" : "none",
      }}
    >
      <div className="flex items-center gap-1.5">
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0"
          style={{
            background: featured ? "rgba(0,210,180,0.2)" : "rgba(255,255,255,0.08)",
            color: featured ? "#00D2B4" : "rgba(255,255,255,0.6)",
          }}
        >
          <Icon style={{ fontSize: 13 }} />
        </div>
        <span className="text-white text-[10px] font-semibold truncate">{name}</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-[10px] w-2.5 text-center" style={{ color: "#a855f7" }}>★</span>
        <div className="flex-1 rounded-full overflow-hidden" style={{ height: 4, background: "rgba(255,255,255,0.1)" }}>
          <div className="h-full rounded-full" style={{ width: pct(starVal), background: "#a855f7" }} />
        </div>
        <span className="text-[8px] w-6 text-right tabular-nums" style={{ color: "rgba(255,255,255,0.6)" }}>{starVal}/10</span>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-[10px] w-2.5 text-center" style={{ color: "#22c55e" }}>●</span>
        <div className="flex-1 rounded-full overflow-hidden" style={{ height: 4, background: "rgba(255,255,255,0.1)" }}>
          <div className="h-full rounded-full" style={{ width: pct(shieldVal), background: "#22c55e" }} />
        </div>
        <span className="text-[8px] w-6 text-right tabular-nums" style={{ color: "rgba(255,255,255,0.6)" }}>{shieldVal}/10</span>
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

  const { price: defitPrice } = useDefitPrice();

  const [open, setOpen] = useState(false);
  const [showDefits, setShowDefits] = useState(false);
  const [boostMax, setBoostMax] = useState(null);
  const [stravaConnected, setStravaConnected] = useState(false);
  const [stravaActivities, setStravaActivities] = useState(null);
  const [stravaPopup, setStravaPopup] = useState(false);
  const [dbDates, setDbDates] = useState(new Set());
  const [dbDays,  setDbDays]  = useState(new Set());
  const [stravaUserId, setStravaUserId] = useState(null);
  const [stravaUsername, setStravaUsername] = useState(null);
  const [maxDefits, setMaxDefits] = useState(null);
  const [quickEntryStatus, setQuickEntryStatus] = useState({}); // { [activityId]: 'loading' | 'done' | 'error' }
  const [earnedToast, setEarnedToast] = useState(null); // dollar amount shown in the "Vous avez gagné" toast
  const [isAndroid, setIsAndroid] = useState(false);
  const [activitySource, setActivitySource] = useState("strava"); // "strava" | "hc"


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


  const handleSelect = (e) => {
    const id = e.target.value;
    setSelected(id);
    localStorage.setItem("selectedAthlete", id);
    fetchDefitAmount(id);
    fetchBoostMax(id);
  };

  // Values for each ID (1 to 4)
  const dataBySelected = {
    "1": {
      "T-Shirt": ["A", "0"],
      "Shorts": ["A", "0"],
      "Socks": ["A", "0"],
      "Shoes": ["A", "0"],
      "Watch": ["A", "0"],
      "Character": ["A", "0"],
    },
    "2": {
      "T-Shirt": [,],
      "Shorts": [,],
      "Socks": [,],
      "Shoes": [,],
      "Watch": [,],
      "Character": [,],
    },
    "3": {
      "T-Shirt": ["A", "0"],
      "Shorts": ["A", "0"],
      "Socks": ["A", "0"],
      "Shoes": [,],
      "Watch": [,],
      "Character": [,],
    },
    "4": {
      "T-Shirt": [,],
      "Shorts": [,],
      "Socks": ["A", "0"],
      "Shoes": [,],
      "Watch": [,],
      "Character": [,],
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
    Ride: <FaBiking  className="text-white/80 text-lg" />,
    Swim: <FaSwimmer className="text-white/80 text-lg" />,
  };

  // Même barème que /sfy1024 (score borné [0,100] par activité)
  const activityTypeId = { Run: "1", Walk: "2", Ride: "3", Swim: "4" };
  const activityCoeff  = { "1": 1, "2": 1,   "3": 1 / 3, "4": 5  };
  const activityKmCap  = { "1": 100, "2": 100, "3": 300, "4": 20 };

  const handleQuickEntry = async (a) => {
    const id = a.id;
    setQuickEntryStatus(prev => ({ ...prev, [id]: "loading" }));
    try {
      const type  = activityTypeId[a.sport_type] ?? "1";
      const km    = a.distance / 1000;
      const coeff = activityCoeff[type] ?? 1;
      const kmCap = activityKmCap[type] ?? 100;
      const x     = Math.min(km, kmCap) * coeff;
      const score = 100 * Math.pow(x / 100, 0.179);
      const defitAmount = maxDefits ? (score / 100) * maxDefits : 0;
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
      fd.set("defit_amount", defitAmount.toFixed(2));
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

      // Même opération que le transfert USDC de /position, mais ciblée précisément sur
      // l'activité qu'on vient d'insérer (son id, retourné directement par insert-data) —
      // pas une activité "la plus récente par date" qui pourrait être une autre ligne.
      const transferRes = await fetch("/api/transfer-boost", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeader() },
        body: JSON.stringify({
          userId:      stravaUserId,
          activityId:  data.activityId,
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
    try {
      const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
      const userId = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" }[user];
      if (!userId) return;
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
      // Normalize HC activities to Strava-compatible format
      // start_date stays UTC (for key matching); start_date_local is local wall-clock (no Z) for display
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
    }
  };

  return (
    <main className="relative w-full max-w-[1600px] mx-auto px-6 md:px-16 flex flex-col justify-center min-h-[calc(100svh-144px)] md:min-h-[calc(100vh-96px)] md:justify-start md:pt-0 md:pb-0">

      {/* Toast "Vous avez gagné X $" */}
      {earnedToast !== null && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[60] px-8 py-6 rounded-2xl shadow-2xl border border-[#D6C48A]/40 bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-bold text-xl flex flex-col items-center text-center">
          <span>You earned :</span>
          <span className="text-[#D6C48A]">{earnedToast.toFixed(2)} $</span>
        </div>
      )}

      {/* Popup activités Strava */}
      {stravaPopup && stravaActivities && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={() => setStravaPopup(false)}>
          <div className="bg-[#2a1a6e] border border-white/20 rounded-2xl shadow-2xl p-5 w-full max-w-sm" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-bold text-lg flex items-center gap-2">
                {activitySource === "hc" ? (
                  <svg viewBox="0 0 24 24" fill="#34d399" className="w-5 h-5">
                    <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"/>
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="#FC4C02" className="w-5 h-5">
                    <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.599h4.172L10.463 0l-7 13.828h4.169" />
                  </svg>
                )}
                Recent activities
              </h2>
              <button onClick={() => setStravaPopup(false)} className="text-gray-400 hover:text-white text-xl leading-none">×</button>
            </div>
            {stravaActivities.length === 0 ? (
              <p className="text-gray-400 text-sm text-center">No activity this week</p>
            ) : (
              <ul className="flex flex-col gap-2 overflow-y-auto max-h-[55vh]">
                {stravaActivities.filter(a => a.sport_type in activityTypeId).sort((a, b) => new Date(b.start_date) - new Date(a.start_date)).map(a => {
                  const sd = new Date(a.start_date_local);
                  const sdKey = new Date(a.start_date ?? a.start_date_local);
                  const dateKey = `${sdKey.getUTCFullYear()}-${String(sdKey.getUTCMonth() + 1).padStart(2, "0")}-${String(sdKey.getUTCDate()).padStart(2, "0")}`;
                  const timeKey = `${String(sdKey.getUTCHours()).padStart(2, "0")}${String(sdKey.getUTCMinutes()).padStart(2, "0")}00`;
                  const km = Math.round((a.distance / 1000) * 10);
                  const alreadyIn = dbDates.has(`${dateKey}_${timeKey}_${a.sport_type}_${km}`)
                                 || dbDates.has(`${dateKey}_${a.sport_type}_${km}`);
                  const dayUsed   = !alreadyIn && dbDays.has(dateKey);
                  return (
                    <li key={a.id} className={`flex items-center justify-between rounded-xl px-3 py-2.5 ${dayUsed ? "bg-white/[0.02] opacity-40" : "bg-white/5"}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 flex justify-center flex-shrink-0">{activityIcon[a.sport_type]}</div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-gray-400 text-[15px] whitespace-nowrap [font-variant-numeric:tabular-nums]">
                            {(() => {
                              const d = new Date(a.start_date_local);
                              const pad = (n) => String(n).padStart(2, "0");
                              // start_date_local is Strava's local wall-clock time labeled as UTC (Z) —
                              // use UTC getters so we display it as-is, not shifted by the viewer's own timezone.
                              const dateStr = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
                              const timeStr = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
                              return `${dateStr} ${timeStr}`;
                            })()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[#FF8C5A] font-bold text-[15px] w-[78px] text-right [font-variant-numeric:tabular-nums]">{(a.distance / 1000).toFixed(2)} km</span>
                        <button
                          type="button"
                          disabled={alreadyIn || dayUsed || quickEntryStatus[a.id] === "loading" || quickEntryStatus[a.id] === "done"}
                          onClick={() => handleQuickEntry(a)}
                          title="Save this activity"
                          className={`flex items-center justify-center transition-colors border rounded-lg p-2.5
                            ${(quickEntryStatus[a.id] === "done" || alreadyIn)
                              ? "text-emerald-400 border-emerald-400/40 cursor-default"
                              : dayUsed
                              ? "text-white/20 border-white/10 cursor-not-allowed"
                              : quickEntryStatus[a.id] === "error"
                              ? "text-rose-400 border-rose-400/40 hover:border-rose-400/60"
                              : "text-white/60 hover:text-white border-white/30 hover:border-white/60"}`}
                        >
                          {quickEntryStatus[a.id] === "loading" ? (
                            <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 animate-spin">
                              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth={3} strokeOpacity="0.25" />
                              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
                            </svg>
                          ) : (quickEntryStatus[a.id] === "done" || alreadyIn) && !dayUsed ? (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} className="w-6 h-6">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} className="w-6 h-6">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
                            </svg>
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Sélecteur d’athlète centré au-dessus de l’image */}
      <div className="relative w-full max-w-sm md:max-w-[550px] mx-auto flex justify-center items-end gap-3 mb-2 mt-1 md:mt-10">
        {isAndroid ? (
          <button
            onClick={handleHCButton}
            title="Fetch Health Connect activities"
            className="absolute left-2 inset-y-0 my-auto h-fit flex items-center gap-0.5 transition-all rounded-lg border p-1 text-emerald-400 border-white/20 hover:border-emerald-400/60 bg-white/5 hover:bg-white/10 cursor-pointer"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z"/>
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} className="w-6 h-6 -ml-2 translate-x-0.5 text-white/60">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        ) : (
          <button
            disabled={!stravaConnected}
            onClick={async () => {
              if (!stravaConnected) return;
              try {
                const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
                const userId = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" }[user];
                if (!userId) return;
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
              } catch { /* ignore */ }
            }}
            title="Fetch Strava activities"
            className={`absolute left-2 inset-y-0 my-auto h-fit flex items-center gap-0.5 transition-all rounded-lg border p-1
              ${stravaConnected
                ? "text-[#FC4C02] border-white/20 hover:border-[#FC4C02]/60 bg-white/5 hover:bg-white/10 cursor-pointer"
                : "text-[#FC4C02]/30 border-white/10 bg-white/5 cursor-not-allowed"}`}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.599h4.172L10.463 0l-7 13.828h4.169" />
            </svg>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3.5} className="w-6 h-6 -ml-2 text-white/60">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        )}
        <select
          value={selected}
          onChange={handleSelect}
          className="bg-white/10 text-white px-3 py-2 rounded-lg border border-white/20
               focus:outline-none focus:ring-2 focus:ring-white/30
               md:px-4 md:py-2 md:text-base"
        >
          <option value="1" className="bg-[#3b2d8a] text-white">Usopp</option>
          <option value="3" className="bg-[#3b2d8a] text-white">Nico Robin</option>
          <option value="2" className="bg-[#3b2d8a] text-white">DTeach</option>
          <option value="4" className="bg-[#3b2d8a] text-white">Jinbe</option>
        </select>
      </div>


      {/* Equipment cards + Avatar */}
      <div className="flex items-center gap-2 mb-2 w-full max-w-sm md:max-w-[550px] mx-auto">

        {/* Left cards: Runner, T-Shirt, Socks */}
        <div className="flex flex-col gap-1.5 flex-shrink-0" style={{ width: 80 }}>
          {[
            { key: "Character", name: "Runner",  Icon: FaRunning,     featured: true },
            { key: "T-Shirt",   name: "T-Shirt", Icon: FaTshirt,      featured: false },
            { key: "Socks",     name: "Socks",   Icon: FaSocks,       featured: false },
          ].map(({ key, name, Icon, featured }) => {
            const [col1, col2] = dataBySelected[selected]?.[key] ?? [];
            const hasData = col1 !== undefined;
            const val = parseInt(col2) || 0;
            return <EquipCard key={key} name={name} Icon={Icon} hasData={hasData} starVal={val} shieldVal={val} featured={featured} grow />;
          })}
        </div>

        {/* Avatar */}
        <div className="relative flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selected === "1" ? "/images/runner_init3.png" : selected === "4" ? "/images/runner_init1.png" : selected === "2" ? "/images/runner_init4.png" : "/images/runner_init2.png"}
            alt="Athlete"
            className="w-full rounded-2xl"
            loading="eager"
          />
        </div>

        {/* Right cards: Watch, Shorts, Shoes */}
        <div className="flex flex-col gap-1.5 flex-shrink-0" style={{ width: 80 }}>
          {[
            { key: "Watch",  name: "Watch",  Icon: GiWatch       },
            { key: "Shorts", name: "Shorts", Icon: GiShorts      },
            { key: "Shoes",  name: "Shoes",  Icon: FaShoePrints  },
          ].map(({ key, name, Icon }) => {
            const [col1, col2] = dataBySelected[selected]?.[key] ?? [];
            const hasData = col1 !== undefined;
            const val = parseInt(col2) || 0;
            return <EquipCard key={key} name={name} Icon={Icon} hasData={hasData} starVal={val} shieldVal={val} featured={false} grow />;
          })}
        </div>


      </div>

      {/* Boost maximum disponible */}
      <div className="rounded-xl overflow-hidden shadow-lg border border-white/10 mb-4 w-full max-w-sm md:max-w-[550px] mx-auto flex items-center justify-between px-8 py-2" style={{ background: "#5C42A6" }}>
        <span className="text-white text-xs font-semibold uppercase tracking-wide">Max reward available</span>
        <span className="text-[#D6C48A] font-bold text-base">{boostMax !== null && !isNaN(boostMax) ? boostMax.toFixed(2) : "—"} $</span>
      </div>

      {/* Tableau des stats */}
      <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-lg p-4 mb-4 w-full max-w-sm md:max-w-[550px] mx-auto">
        <table className="w-full text-base">
          <tbody>
            {showDefits && <tr className="border-b border-white/20">
              <td className="py-2 px-2">
                <span className="inline-flex items-center">
                  DEFIT
                  <span
                    onClick={() => setOpen(!open)}
                    className="ml-1 relative inline-flex items-center justify-center 
                 w-4 h-4 text-xs border border-white/50 rounded-full 
                 cursor-pointer align-middle"
                  >
                    ?

                    {open && (
                      <span
                        className="absolute bottom-full mb-2 
                          left-0 sm:left-1/2 sm:-translate-x-1/2
                          w-[230px] sm:w-[300px] lg:w-[350px]
                          px-3 py-2 
                          bg-black text-white text-xs rounded 
                          whitespace-pre-line text-left sm:text-center
                          shadow-lg z-10"
                      >
                        Defits currently locked and not withdrawable.
                        {`\n`}Not counted in the total.
                      </span>
                    )}
                  </span>
                </span>
              </td>
              <td className="py-2 px-2 text-right font-semibold text-gray-400">
                {Number(defitAmount * defitPrice)?.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }) + " $" ?? "..."}
              </td>
            </tr>}
            <tr className="border-b border-white/20">
              <td className="py-2 px-2">Items</td>
              <td className="py-2 px-2 text-right font-semibold">
                {Number(user_liquidity)?.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).replace(",", " ") + " $" ?? "..."}
              </td>
            </tr>
            <tr className="border-b border-white/20">
              <td className="py-2 px-2">Earned</td>
              <td className="py-2 px-2 text-right font-semibold">
                {Number(dollarAmount)?.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).replace(",", " ") + " $" ?? "..."}
              </td>
            </tr>
            <tr className="border-t-4 border-transparent text-white bg-gradient-to-r from-purple-500 via-pink-500 to-rose-400">
              <td className="py-2 px-2 font-bold">TOTAL</td>
              <td className="py-2 px-2 text-right font-semibold">
                {Number(dollarAmount + user_liquidity)?.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).replace(",", " ") + " $" ?? "..."}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}
