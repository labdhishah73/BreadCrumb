"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAuth } from "@/lib/api";

const THEMES = [
  { id: "", label: "Theme: Light" },
  { id: "theme-dark", label: "Theme: Dark" },
  { id: "theme-hacker", label: "Theme: Hacker" },
  { id: "theme-retro", label: "Theme: Retro" },
  { id: "theme-noir", label: "Theme: Noir/Red" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem("breadcrumb_theme") || "";
    setTheme(saved);
    THEMES.forEach((t) => {
      if (t.id) document.documentElement.classList.remove(t.id);
    });
    if (saved) document.documentElement.classList.add(saved);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setPaletteOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function applyTheme(next: string) {
    setTheme(next);
    localStorage.setItem("breadcrumb_theme", next);
    THEMES.forEach((t) => {
      if (t.id) document.documentElement.classList.remove(t.id);
    });
    if (next) document.documentElement.classList.add(next);
  }

  const tabClass = (active: boolean) =>
    `font-mono-upper text-[13px] font-medium px-4 border border-[var(--line)] border-t-0 -ml-px first:ml-0 inline-flex items-center gap-2 transition-colors ${
      active
        ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)] pt-3 pb-4"
        : "bg-[var(--bg)] text-[var(--ink)] hover:border-[var(--ink)] py-3"
    }`;

  const commands = [
    { group: "NAV", title: "Dashboard", hint: "G D", action: () => router.push("/dashboard") },
    { group: "NAV", title: "Problem Library (11,688+)", hint: "G L", action: () => router.push("/library") },
    { group: "NAV", title: "Import DSA Sheet", hint: "G I", action: () => router.push("/import") },
    { group: "NAV", title: "History & Mistakes", hint: "G H", action: () => router.push("/history") },
    { group: "THEME", title: "Switch to Light", hint: "T 1", action: () => applyTheme("") },
    { group: "THEME", title: "Switch to Dark", hint: "T 2", action: () => applyTheme("theme-dark") },
    { group: "THEME", title: "Switch to Hacker / Terminal", hint: "T 3", action: () => applyTheme("theme-hacker") },
    { group: "THEME", title: "Switch to Retro", hint: "T 4", action: () => applyTheme("theme-retro") },
    { group: "THEME", title: "Switch to Noir / Red", hint: "T 5", action: () => applyTheme("theme-noir") },
  ].filter((c) => c.title.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <header className="sticky top-0 z-50 bg-[var(--bg)] border-b border-[var(--line)]">
        <div className="max-w-[1280px] mx-auto px-[clamp(16px,4vw,32px)] flex flex-wrap items-start justify-between gap-2">
          <nav className="flex flex-wrap items-start" aria-label="Primary">
            <Link href="/dashboard" className={tabClass(pathname.startsWith("/dashboard"))}>
              <span>{pathname.startsWith("/dashboard") ? "< Breadcrumb />" : "Breadcrumb"}</span>
            </Link>
            <Link href="/library" className={tabClass(pathname.startsWith("/library"))}>
              <span>{pathname.startsWith("/library") ? "< Library >" : "Library"}</span>
            </Link>
            <Link href="/import" className={tabClass(pathname.startsWith("/import"))}>
              <span>{pathname.startsWith("/import") ? "< Import >" : "Import"}</span>
            </Link>
            <Link href="/history" className={tabClass(pathname.startsWith("/history"))}>
              <span>{pathname.startsWith("/history") ? "< History >" : "History"}</span>
            </Link>
          </nav>

          <div className="flex items-start">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="font-mono-upper text-[12px] px-3 py-2.5 border border-[var(--line)] border-t-0 bg-[var(--bg)] text-[var(--ink-2)] hover:bg-[var(--ink)] hover:text-[var(--bg)] hover:border-[var(--ink)]"
            >
              Search <span className="font-mono-csi text-[11px]">[⌘K]</span>
            </button>

            <select
              value={theme}
              onChange={(e) => applyTheme(e.target.value)}
              aria-label="Select theme"
              className="font-mono-upper text-[12px] px-3 py-2.5 border border-[var(--line)] border-t-0 -ml-px bg-[var(--bg)] text-[var(--ink-2)] hover:border-[var(--ink)] cursor-pointer"
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                clearAuth();
                router.push("/");
              }}
              className="font-mono-upper text-[12px] px-3 py-2.5 border border-[var(--line)] border-t-0 -ml-px bg-[var(--bg)] text-[var(--ink-3)] hover:bg-[var(--ink)] hover:text-[var(--bg)] hover:border-[var(--ink)]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      {paletteOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 flex items-start justify-center pt-[14vh] p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <div className="w-full max-w-[620px] bg-[var(--bg)] border border-[var(--ink)]">
            <div className="px-3.5 py-3 flex items-center gap-2 border-b border-[var(--line)]">
              <span className="font-mono-csi text-sm text-[var(--accent)]">&gt;</span>
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or destination..."
                className="w-full bg-transparent text-[var(--ink)] font-mono-csi text-[13px] outline-none"
              />
              <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-3)]">
                ESC
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[var(--line)]">
              {commands.map((cmd) => (
                <button
                  key={cmd.title}
                  type="button"
                  onClick={() => {
                    cmd.action();
                    setPaletteOpen(false);
                    setQuery("");
                  }}
                  className="w-full text-left grid grid-cols-[84px_1fr_56px] px-3.5 py-2.5 font-mono-csi text-[12px] text-[var(--ink)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                >
                  <span className="opacity-70">{cmd.group}</span>
                  <span>{cmd.title}</span>
                  <span className="text-right opacity-70">{cmd.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
