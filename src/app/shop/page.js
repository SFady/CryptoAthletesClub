"use client";

import { useEffect, useState } from "react";

function authHeader() {
  try {
    const { token } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch { return {}; }
}

const VOUCHER_AMOUNTS = [
  { id: 1, title: "Amazon 10 $",  dollars: 10  },
  { id: 2, title: "Amazon 25 $",  dollars: 25  },
  { id: 3, title: "Amazon 50 $",  dollars: 50  },
  { id: 4, title: "Amazon 100 $", dollars: 100 },
];

export default function ShopPage() {
  const [points, setPoints] = useState(null);
  const [pointValue, setPointValue] = useState(null);
  const [dollars, setDollars] = useState(null);
  const [userId, setUserId] = useState(null);
  const [codes, setCodes] = useState([]);
  const [pending, setPending] = useState(null);
  const [tab, setTab] = useState("available");

  useEffect(() => {
    const USER_ID_MAP = { usopp: "1", dteach: "2", nicor: "3", jinbe: "4" };
    let uid = "1";
    try {
      const { user } = JSON.parse(localStorage.getItem("auth_session") ?? "{}");
      uid = USER_ID_MAP[user] ?? "1";
    } catch { /* ignore */ }
    setUserId(Number(uid));

    Promise.all([
      fetch(`/api/get-user-defit-amount?id=${uid}`, { headers: authHeader() }).then(r => r.json()),
      fetch("/api/app-config?key=point_value_$", { headers: authHeader() }).then(r => r.json()),
    ]).then(([defit, config]) => {
      const pv = Number(config.value) || null;
      setPointValue(pv);
      const d = Number(defit.dollars ?? 0);
      setDollars(d);
      setPoints(pv ? Math.round(d / pv) : 0);
    }).catch(() => setPoints(0));
  }, []);

  const VOUCHERS = VOUCHER_AMOUNTS.map(v => ({
    ...v,
    cost: v.dollars * 100,
  }));

  const handleBuy = (voucher) => {
    if (points === null || points < voucher.cost) return;
    setPending(voucher);
  };

  const confirmBuy = async () => {
    if (!pending) return;
    try {
      await fetch("/api/shop/redeem", {
        method: "POST",
        headers: { ...authHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({ voucherId: pending.id }),
      });
      const spentDollars = pointValue ? pending.cost * pointValue : null;
      fetch("/api/logs", {
        method: "POST",
        headers: { ...authHeader(), "Content-Type": "application/json" },
        body: JSON.stringify({
          log_type_id: 1,
          user_id: userId,
          value1: String(pending.cost),
          value2: dollars !== null ? dollars.toFixed(2) : null,
          value3: dollars !== null && spentDollars !== null ? (dollars - spentDollars).toFixed(2) : null,
        }),
      }).catch(() => {});
      setPoints(p => p - pending.cost);
      setDollars(d => d !== null && spentDollars !== null ? d - spentDollars : d);
      const now = new Date();
      const pad = n => String(n).padStart(2,"0");
      const date = `${now.getFullYear()}/${pad(now.getMonth()+1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      setCodes(prev => [{ ...pending, uid: Date.now(), date, status: "pending" }, ...prev]);
      setTab("history");
    } catch { /* ignore */ }
    setPending(null);
  };

  const cancelOrder = (uid, cost) => {
    const refundDollars = pointValue ? cost * pointValue : null;
    fetch("/api/logs", {
      method: "POST",
      headers: { ...authHeader(), "Content-Type": "application/json" },
      body: JSON.stringify({
        log_type_id: 1,
        user_id: userId,
        value1: String(cost),
        value2: dollars !== null ? dollars.toFixed(2) : null,
        value3: dollars !== null && refundDollars !== null ? (dollars + refundDollars).toFixed(2) : null,
      }),
    }).catch(() => {});
    setCodes(prev => prev.filter(c => c.uid !== uid));
    setPoints(p => p + cost);
    setDollars(d => d !== null && refundDollars !== null ? d + refundDollars : d);
  };

  return (
    <main className="flex flex-col gap-4 w-full max-w-[1600px] mx-auto px-4 md:px-16 pt-3 pb-6">

      {/* Points Balance */}
      <section aria-label="Points balance">
        <div
          className="w-full rounded-lg p-4 flex items-center justify-between gap-3"
          style={{ background: "linear-gradient(to right, #4F46E5, #BF037A)" }}
        >
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-white/80">Available Points</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white tabular-nums">
                {points === null ? "—" : points.toLocaleString("fr-FR")}
              </span>
              <span className="text-sm font-semibold text-white/80">pts</span>
            </div>
          </div>
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
            style={{ background: "rgba(16,23,66,0.25)" }}
          >
            <span className="material-symbols-outlined text-white" style={{ fontSize: "24px", fontVariationSettings: "'FILL' 1" }} aria-hidden="true">stars</span>
          </div>
        </div>
      </section>

      {/* Tab selector */}
      <div className="grid grid-cols-2 gap-1 p-1.5 rounded-md" style={{ background: "#101742", border: "1px solid #465196" }}>
        {[{ id: "available", label: "Available" }, { id: "history", label: "History" }].map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className="py-2 rounded-sm text-sm font-semibold transition-colors"
            style={{
              background: tab === t.id ? "#2D387A" : "transparent",
              color: tab === t.id ? "#E9DDFF" : "#CCC3D8",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Vouchers */}
      {tab === "available" && <section aria-label="Amazon gift cards">
        <ul className="flex flex-col gap-3">
          {VOUCHERS.map(v => {
            const affordable = points !== null && points >= v.cost;
            const ptsLeft = points !== null ? Math.max(0, v.cost - points) : v.cost;
            const progress = points !== null ? Math.min((points / v.cost) * 100, 100) : 0;
            return (
              <li key={v.id}>
                <article
                  className="w-full rounded-lg p-4 flex flex-col gap-3"
                  style={{ background: "#232E6E", border: "1px solid #465196" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-md flex items-center justify-center shrink-0"
                        style={{
                          background: "#2D387A",
                          border: "1px solid #465196",
                          color: affordable ? "#D2BBFF" : "#CCC3D8",
                        }}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: "24px" }} aria-hidden="true">
                          {affordable ? "card_giftcard" : "lock"}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-base font-semibold" style={{ color: "#E9DDFF" }}>{v.title}</span>
                        <span className="text-xs" style={{ color: "#CCC3D8" }}>
                          {v.cost.toLocaleString("en-US")} pts
                          {!affordable && points !== null && ` · ${ptsLeft.toLocaleString("en-US")} pts left`}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => handleBuy(v)}
                      className="shrink-0 inline-flex items-center justify-center px-4 py-1.5 rounded-full text-sm font-semibold transition-opacity"
                      style={affordable
                        ? { background: "#4F46E5", color: "#EDE9FE" }
                        : { background: "#374287", color: "#CCC3D8", opacity: 0.7, cursor: "not-allowed" }
                      }
                    >
                      {affordable ? "Buy" : "Locked"}
                    </button>
                  </div>
                  {points !== null && (
                    <div
                      className="relative w-full h-2 rounded-full overflow-hidden"
                      style={{ background: "#374287" }}
                      role="progressbar"
                      aria-valuenow={points}
                      aria-valuemin={0}
                      aria-valuemax={v.cost}
                    >
                      <div
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{ width: `${progress}%`, background: "linear-gradient(to right, #4F46E5, #BF037A)" }}
                      />
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      </section>}

      {/* Redeemed Codes */}
      {tab === "history" && codes.length > 0 && (
        <section aria-label="Redeemed codes">
          <ul className="flex flex-col gap-3">
            {codes.map((c) => (
              <li key={c.uid}>
                <article
                  className="w-full rounded-lg p-4 flex flex-col gap-3"
                  style={{ background: "#232E6E", border: "1px solid #465196" }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-base font-semibold" style={{ color: "#E9DDFF" }}>{c.title}</span>
                      <span className="text-xs" style={{ color: "#CCC3D8" }}>{c.date} · {c.cost.toLocaleString("fr-FR")} pts</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {c.status === "pending" ? (
                        <>
                          <span
                            className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: "rgba(251,191,36,0.15)", color: "#FBBF24", border: "1px solid rgba(251,191,36,0.3)" }}
                          >In progress</span>
                          <button
                            type="button"
                            onClick={() => cancelOrder(c.uid, c.cost)}
                            className="px-2 py-0.5 rounded-full text-xs font-semibold transition-opacity hover:opacity-80"
                            style={{ background: "rgba(190,18,60,0.15)", color: "#fb7185", border: "1px solid rgba(190,18,60,0.3)" }}
                          >Cancel</button>
                        </>
                      ) : (
                        <span
                          className="px-2 py-0.5 rounded-full text-xs font-semibold"
                          style={{ background: "#007640", color: "#78FFA9" }}
                        >Active</span>
                      )}
                    </div>
                  </div>
                  {c.code && (
                    <div
                      className="flex items-center justify-between gap-3 px-3 py-2 rounded-md"
                      style={{ background: "#101742", border: "1px solid #465196" }}
                    >
                      <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: "#D2BBFF" }}>{c.code}</span>
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-xs font-semibold"
                        style={{ color: "#CCC3D8" }}
                        onClick={() => navigator.clipboard?.writeText(c.code)}
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: "16px" }} aria-hidden="true">content_copy</span>
                        Copy
                      </button>
                    </div>
                  )}
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}
      {tab === "history" && codes.length === 0 && (
        <p className="text-sm text-center py-8" style={{ color: "#CCC3D8" }}>No redemption yet</p>
      )}

      {/* Confirmation Modal */}
      {pending && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: "rgba(16,23,66,0.80)", backdropFilter: "blur(4px)" }}
          onClick={() => setPending(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-lg p-6 flex flex-col gap-5 shadow-xl"
            style={{ background: "#232E6E", border: "1px solid #465196" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-bold" style={{ color: "#E9DDFF" }}>Confirm Exchange</h2>
              <p className="text-sm" style={{ color: "#CCC3D8" }}>
                Exchange {pending.cost.toLocaleString("en-US")} pts for a {pending.title} gift card?
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPending(null)}
                className="py-2 px-4 rounded-full text-sm font-semibold transition-colors"
                style={{ background: "#2D387A", border: "1px solid #465196", color: "#E9DDFF" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmBuy}
                className="py-2 px-4 rounded-full text-sm font-semibold transition-opacity hover:opacity-90"
                style={{ background: "linear-gradient(to right, #4F46E5, #BF037A)", color: "#fff" }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
