"use client";

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import ClientGate from "./ClientGate";
import LoginGate from "./LoginGate";
import PullToRefresh from "./PullToRefresh";
import { useEffect, useState } from "react";
import { AuthProvider, useAuth } from "./AuthContext";
import { isAndroidNative } from "./healthConnectBridge";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>The Crypto Athletes Club</title>
        <meta name="description" content="Dashboard de suivi des performances & actifs" />
        <meta charSet="UTF-8" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block" rel="stylesheet" />
      </head>

      <body suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} antialiased h-[100dvh] overflow-hidden md:h-auto md:overflow-visible`}>
        <AuthProvider>
          <AppShell>{children}</AppShell>
        </AuthProvider>
      </body>
    </html>
  );
}

function UpdateBanner() {
  const [updateUrl, setUpdateUrl] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!isAndroidNative()) return;
    try {
      if (sessionStorage.getItem("update_banner_dismissed")) return;
    } catch { /* ignore */ }

    const check = async () => {
      try {
        const { App } = await import("@capacitor/app");
        const info = await App.getInfo();
        const nativeBuild = parseInt(info.build, 10);
        const data = await fetch("/api/latest-version").then(r => r.json());
        if (data.versionCode > nativeBuild) {
          setUpdateUrl(data.downloadUrl);
        }
      } catch { /* ignore */ }
    };
    check();
  }, []);

  if (!updateUrl || dismissed) return null;

  return (
    <div className="relative z-50 w-full flex items-center justify-between gap-3 bg-yellow-500 text-black px-4 py-3 mt-6 mx-3 rounded-xl text-sm font-semibold shadow-lg" style={{ width: "calc(100% - 1.5rem)" }}>
      <span>Mise à jour disponible !</span>
      <div className="flex items-center gap-2">
        <a
          href={updateUrl}
          download
          className="bg-black/15 hover:bg-black/25 transition-colors rounded-lg px-3 py-1 text-xs font-bold"
        >
          Télécharger
        </a>
        <button
          onClick={() => {
            try { sessionStorage.setItem("update_banner_dismissed", "1"); } catch { /* ignore */ }
            setDismissed(true);
          }}
          className="text-black/60 hover:text-black transition-colors ml-1"
          aria-label="Fermer"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

function NewBadge({ className = "" }) {
  return (
    <span className={`pointer-events-none inline-flex h-4 items-center justify-center rounded-full bg-red-500 px-1.5 text-[9px] font-bold uppercase leading-none tracking-wide text-white shadow ${className}`}>
      New
    </span>
  );
}

function AppShell({ children }) {
  const centralWidth = 1600;
  const [showLink, setShowLink] = useState(false);
  const [showDivers, setShowDivers] = useState(false);
  const [showBurger, setShowBurger] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { ready, authed, openLogin, logout } = useAuth();

  const PUBLIC_PAGES = ["/home", "/", "/profil"];

  useEffect(() => {
    if (!ready || authed) return;
    if (!PUBLIC_PAGES.includes(pathname)) {
      router.replace("/home");
    }
  }, [ready, authed, pathname, router]);

  useEffect(() => {
    if (!showDivers) return;
    const close = () => setShowDivers(false);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [showDivers]);

  const DIVERS_ITEMS = [
    { label: "Profile", href: "/profil" },
    ...(showLink ? [{ label: "Entry",    href: "/sfy1024"  }] : []),
    ...(showLink ? [{ label: "Position", href: "/position" }] : []),
    { label: "About",  href: "/about" },
  ];

  const MAIN_PAGES = ["/dashboard", "/activities", "/statistics", "/shop"];

  useEffect(() => {
    try {
      const raw = localStorage.getItem("auth_session");
      if (raw) {
        const { user } = JSON.parse(raw);
        setShowLink(user === "usopp");
      }
    } catch { /* ignore */ }
    if (MAIN_PAGES.includes(pathname)) {
      localStorage.setItem("lastMainPage", pathname);
    }
  }, [pathname]);

  const PAGE_TITLES = {
    "/dashboard": "Dashboard",
    "/activities": "Activities",
    "/statistics": "Statistics",
    "/shop": "Shop",
    "/profil": "Profile",
  };

  return (
        <div className="relative flex flex-col h-[100dvh] md:min-h-screen text-white">

          {/* FOND — dégradé navy pur correspondant au fichier de référence */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[1]" style={{ background: "linear-gradient(to bottom, #192566 0%, #141E52 50%, #101742 100%)" }} />

          {/* Bandeau d'en-tête mobile — fixé en haut, correspond au fichier de référence */}
          <header
            className="md:hidden fixed top-0 left-0 right-0 z-30 flex items-center justify-between"
            style={{
              background: "rgba(25,37,102,0.85)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              paddingTop: "max(1.5rem, env(safe-area-inset-top, 1.5rem))",
              paddingBottom: "0.75rem",
              paddingLeft: "1rem",
              paddingRight: "1rem",
            }}
          >
            <div className="flex items-center gap-3">
              {authed && (
                <button
                  onClick={() => setShowBurger(v => !v)}
                  aria-label="Open menu"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-full text-white hover:opacity-80 transition-opacity"
                  style={{ background: "#2D387A", border: "1px solid #465196" }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              )}
              <h1 className="font-bold text-[22px] leading-none" style={{ color: "#E9DDFF" }}>
                {PAGE_TITLES[pathname] || "Move4X"}
              </h1>
            </div>
            <Link href="/" className="flex items-center select-none">
              <img
                src="/images/move4x-logo-ref.png"
                alt="Move4X"
                className="h-4 w-auto object-contain"
                style={{ filter: "drop-shadow(0 2px 3px rgba(5,8,30,0.9)) drop-shadow(0 4px 10px rgba(0,0,0,0.55))" }}
              />
            </Link>
          </header>

          {/* HEADER FIXE */}
          <header className="hidden md:block fixed top-0 left-0 w-full py-0.5 px-4 shadow-md z-30 backdrop-blur-md" style={{ background: "rgba(16,23,66,0.92)" }}>
            <div className="flex w-full max-w-[1600px] px-6 md:px-12 mx-auto items-center justify-between">
              {/* Burger mobile — gauche */}
              {authed && (
                <button
                  onClick={() => setShowBurger(v => !v)}
                  className="md:hidden text-gray-300 hover:text-white transition-colors flex-shrink-0"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-6 h-6">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              )}

              {/* Logo — gauche desktop / droite mobile */}
              <Link href="/" className="group flex items-center gap-1 ml-auto md:ml-0">
                <img
                  src="/images/move4x-logo-futuriste.png"
                  alt="Move4X"
                  className="h-14 w-auto object-contain opacity-95 transition-transform duration-200 group-hover:scale-105"
                  style={{ filter: "drop-shadow(2px 2px 6px rgba(0,0,0,0.8))" }}
                />
              </Link>

              {/* Nav desktop */}
              <nav className="hidden md:flex gap-8 text-sm font-medium justify-end ml-auto">
                {authed && [
                  { href: "/dashboard", label: "Dashboard" },
                  { href: "/activities", label: "Activities" },
                  { href: "/statistics", label: "Statistics" },
                  { href: "/shop", label: "Shop" },
                ].map(({ href, label, isNew }) => (
                  <Link key={href} href={href} className={`relative transition-colors ${pathname === href ? "text-white" : "text-gray-400 hover:text-white"}`}>
                    {label}
                    {isNew && <NewBadge className="absolute -top-2.5 -right-7" />}
                  </Link>
                ))}
                {/* Divers desktop */}
                {authed && (
                  <div className="relative">
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowDivers(v => !v); }}
                      className="text-gray-400 hover:text-white transition-colors text-sm flex items-center gap-1"
                    >
                      More
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-3 h-3">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {showDivers && (
                      <div className="absolute left-0 top-full mt-2 w-40 bg-[#2a1a6e] border border-white/20 rounded-xl shadow-xl z-50 overflow-hidden">
                        {DIVERS_ITEMS.map(({ label, href }) => href ? (
                          <Link key={label} href={href} onClick={() => setShowDivers(false)}
                            className={`block px-4 py-2.5 text-sm hover:bg-white/10 hover:text-white transition-colors ${pathname === href ? "text-white font-medium" : "text-gray-300"}`}>
                            {label}
                          </Link>
                        ) : (
                          <button key={label} onClick={() => setShowDivers(false)}
                            className="w-full text-left px-4 py-2.5 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-colors">
                            {label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <button onClick={authed ? logout : openLogin} className="text-gray-400 hover:text-white transition-colors text-sm">
                  {authed ? "Logout" : "Login"}
                </button>
              </nav>
            </div>
          </header>

          <PullToRefresh />

          {/* ZONE CENTRALE - scroll global */}
          <main className="relative flex flex-col pb-20 flex-1 overflow-x-hidden overflow-y-auto md:pt-24" style={{ paddingTop: "max(5rem, calc(env(safe-area-inset-top, 0px) + 4rem))" }}>
            <UpdateBanner />
            <div className="relative z-20 flex flex-col w-full md:max-w-[1600px] md:mx-auto px-0 md:px-12">
              {(PUBLIC_PAGES.includes(pathname) || (ready && authed)) && (
                <ClientGate>
                  {children}
                </ClientGate>
              )}
            </div>
          </main>

          <LoginGate />

          {/* FOOTER MOBILE */}
          <footer
            className="fixed bottom-0 left-0 w-full z-30 block md:hidden"
            style={{
              background: "rgba(16,23,66,0.95)",
              backdropFilter: "blur(12px)",
              borderTop: "1px solid rgba(70,81,150,0.6)",
              boxShadow: "0 -8px 24px rgba(8,12,40,0.45)",
              paddingBottom: "max(0.5rem, env(safe-area-inset-bottom, 0px))",
            }}
          >
            <nav className="px-2 pt-2 pb-0.5">
              <ul className="grid grid-cols-5 gap-1 items-stretch">
                {authed && [
                  { href: "/dashboard", label: "Dashboard", icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M3 9.75L12 3l9 6.75V21a1 1 0 01-1 1H5a1 1 0 01-1-1V9.75z"/><path fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" d="M9 22V12h6v10"/></svg>
                  )},
                  { href: "/activities", label: "Activities", icon: (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M3 12h3l3-8 4 16 3-8h5"/></svg>
                  )},
                  { href: "/statistics", label: "Stats", icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><rect x="3" y="12" width="4" height="8" rx="1"/><rect x="10" y="8" width="4" height="12" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/></svg>
                  )},
                  { href: "/shop", label: "Shop", icon: (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><path fill="none" stroke="white" strokeWidth={1.5} strokeLinecap="round" d="M3 6h18M16 10a4 4 0 01-8 0"/></svg>
                  )},
                ].map(({ href, label, icon, isNew }) => {
                  const isActive = pathname === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        className="flex flex-col items-center justify-center gap-1 py-1 text-center w-full"
                        style={{ color: isActive ? "#E9DDFF" : "#CCC3D8" }}
                      >
                        <span
                          className="flex items-center justify-center rounded-full transition-all"
                          style={isActive
                            ? { width: 48, height: 28, background: "rgba(79,70,229,0.8)" }
                            : { width: 48, height: 28 }
                          }
                        >
                          {icon}
                        </span>
                        <span className="text-[11px] font-semibold leading-none whitespace-nowrap">{label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <button
                    onClick={authed ? logout : openLogin}
                    className="flex flex-col items-center justify-center gap-1 py-1 text-center w-full"
                    style={{ color: "#CCC3D8" }}
                  >
                    <span className="flex items-center justify-center rounded-full" style={{ width: 48, height: 28 }}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"/></svg>
                    </span>
                    <span className="text-[11px] font-semibold leading-none whitespace-nowrap">{authed ? "Logout" : "Login"}</span>
                  </button>
                </li>
              </ul>
            </nav>
          </footer>

          {/* Drawer burger mobile */}
          {/* Drawer burger mobile */}
          {showBurger && (
            <div className="fixed inset-0 z-40 md:hidden" onClick={() => setShowBurger(false)}>
              <div className="absolute top-16 left-6 w-48 backdrop-blur-md border border-white/20 rounded-2xl shadow-xl overflow-hidden" style={{ background: "rgba(25,37,102,0.95)" }} onClick={e => e.stopPropagation()}>
                {DIVERS_ITEMS.map(({ label, href }) => href ? (
                  <Link key={label} href={href} onClick={() => setShowBurger(false)}
                    className={`block px-5 py-3 text-sm hover:bg-white/10 hover:text-white transition-colors border-b border-white/10 last:border-0 ${pathname === href ? "text-white font-medium" : "text-gray-300"}`}>
                    {label}
                  </Link>
                ) : (
                  <button key={label} onClick={() => setShowBurger(false)}
                    className="w-full text-left px-5 py-3 text-sm text-gray-300 hover:bg-white/10 hover:text-white transition-colors border-b border-white/10 last:border-0">
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>
  );
}
