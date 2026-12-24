"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { api, getToken, Problem, Sheet, User } from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [suggested, setSuggested] = useState<Problem | null>(null);
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    Promise.all([api.me(), api.getSuggestedProblem(), api.listSheets(), api.getCatalogStats()])
      .then(([u, sug, sh, st]) => {
        setUser(u);
        setSuggested(sug);
        setSheets(sh);
        setStats(st);
      })
      .catch(() => router.replace("/"))
      .finally(() => setLoading(false));
  }, [router]);

  const platforms = [
    {
      index: "001",
      name: "LeetCode",
      tag: "INTERVIEW DSA",
      desc: "Blind 75 + NeetCode 150+ problem sets for placements and coding interviews.",
      meta: `${(stats.LeetCode || 150).toLocaleString()} PROBLEMS · ${stats.verified || 20} VERIFIED TESTS`,
      cta: "OPEN LEETCODE ↗",
      href: "/library?source=LeetCode",
    },
    {
      index: "002",
      name: "Codeforces",
      tag: "COMPETITIVE PROGRAMMING",
      desc: "Full official Codeforces problemset filterable by rating (800–3500) and tags.",
      meta: `${(stats.Codeforces || 11628).toLocaleString()} PROBLEMS · OFFICIAL API`,
      cta: "OPEN CODEFORCES ↗",
      href: "/library?source=Codeforces",
    },
    {
      index: "003",
      name: "AtCoder",
      tag: "CONTEST ARCHIVE",
      desc: "AtCoder Beginner, Regular, and Grand Contest tasks synced from public metadata.",
      meta: `${(stats.AtCoder || 3041).toLocaleString()} PROBLEMS · ABC / ARC / AGC`,
      cta: "OPEN ATCODER ↗",
      href: "/library?source=AtCoder",
    },
    {
      index: "004",
      name: "GeeksforGeeks",
      tag: "PLACEMENT CLASSICS",
      desc: "Must-do arrays, trees, graphs, DP, and greedy classics for college placements.",
      meta: `${(stats.GeeksforGeeks || 24).toLocaleString()} CURATED PROBLEMS`,
      cta: "OPEN GFG ↗",
      href: "/library?source=GeeksforGeeks",
    },
    {
      index: "005",
      name: "HackerRank",
      tag: "INTERVIEW PREP KIT",
      desc: "Classic warmup, hash maps, stacks, greedy, and DP challenges.",
      meta: `${(stats.HackerRank || 24).toLocaleString()} CURATED PROBLEMS`,
      cta: "OPEN HACKERRANK ↗",
      href: "/library?source=HackerRank",
    },
    {
      index: "006",
      name: "Import Custom Sheet",
      tag: "BRING YOUR OWN",
      desc: "Upload a PDF, CSV, Markdown table, or paste any custom list of DSA problems.",
      meta: "AUTO-MATCHED TO VERIFIED TESTS",
      cta: "IMPORT SHEET ↗",
      href: "/import",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-12">
        {loading ? (
          <p className="font-mono-csi text-sm text-[var(--ink-3)]">&gt; Loading dashboard...</p>
        ) : (
          <>
            {/* Section 01: Focused Next Problem */}
            <section className="line-grid border border-[var(--line)] p-6 md:p-8 space-y-6">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.01<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>CONTINUE_LEARNING</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
                <span className="hidden sm:inline text-[11px] text-[var(--accent)]">
                  {(stats.total || 0).toLocaleString()} TOTAL PROBLEMS
                </span>
              </div>

              <div className="border border-[var(--ink)] bg-[var(--bg)] p-7 relative flex flex-col md:flex-row md:items-center justify-between gap-6">
                <span className="absolute top-1.5 left-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
                <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
                <span className="absolute bottom-1.5 left-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />
                <span className="absolute bottom-1.5 right-1.5 w-3.5 h-3.5 bg-[var(--ink)] pointer-events-none" />

                <div className="space-y-2 pt-1">
                  <div className="font-mono-upper text-xs text-[var(--ink-3)]">
                    WELCOME BACK, {user?.name} · {user?.preferred_language}
                  </div>
                  <h1 className="text-3xl md:text-5xl font-medium tracking-[-0.05em] leading-none text-[var(--ink)]">
                    {suggested ? `${suggested.name}.` : "Choose a platform below."}
                  </h1>
                  {suggested && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="font-mono-upper text-[11px] px-2 py-0.5 border border-[var(--line)] text-[var(--ink)]">
                        {suggested.source || "Custom"}
                      </span>
                      <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                        {suggested.topic}
                      </span>
                      <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                        {suggested.difficulty}
                      </span>
                    </div>
                  )}
                </div>

                {suggested && (
                  <Link href={`/solve/${suggested.id}`} className="csi-btn-primary shrink-0">
                    <span className="inline-block w-2 h-2 bg-current" />
                    Resume Problem
                  </Link>
                )}
              </div>
            </section>

            {/* Section 02: Platform Hub */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.02<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>CHOOSE_YOUR_PLATFORM</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {platforms.map((pf) => (
                  <Link
                    key={pf.index}
                    href={pf.href}
                    className="group border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--bg)] p-6 relative flex flex-col justify-between gap-5 transition-colors"
                  >
                    <span className="absolute top-4 right-4 font-mono-csi text-xs text-[var(--ink)] group-hover:text-[var(--accent)]">
                      <span className="text-[var(--ink-3)]">//</span> {pf.index}
                    </span>

                    <div className="space-y-2 pr-12">
                      <span className="inline-block font-mono-upper text-[10px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                        {pf.tag}
                      </span>
                      <h2 className="text-2xl font-medium tracking-[-0.04em] text-[var(--ink)]">
                        {pf.name}
                      </h2>
                      <p className="text-sm text-[var(--ink-2)]">{pf.desc}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3.5 font-mono-upper text-[11px]">
                      <span className="text-[var(--ink-3)]">{pf.meta}</span>
                      <span className="text-[var(--ink)] group-hover:text-[var(--accent)] font-medium">
                        {pf.cta}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Section 03: User's Imported Sheets */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.03<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>YOUR_IMPORTED_SHEETS</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
                <Link href="/import" className="text-[var(--accent)] hover:underline">
                  + IMPORT ↗
                </Link>
              </div>

              {sheets.length === 0 ? (
                <div className="border border-[var(--line)] bg-[var(--bg-subtle)] p-5 text-sm text-[var(--ink-2)] flex flex-wrap items-center justify-between gap-3">
                  <span>No custom sheets imported yet. Pick a platform above or import your own sheet.</span>
                  <Link href="/import" className="font-mono-upper text-xs text-[var(--accent)] underline">
                    Import Sheet ↗
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {sheets.map((sheet) => {
                    const solved = sheet.problems.filter((p) => p.status === "solved").length;
                    const firstUnsolved = sheet.problems.find((p) => p.status !== "solved") || sheet.problems[0];
                    return (
                      <div
                        key={sheet.id}
                        className="border border-[var(--line)] bg-[var(--bg)] p-5 flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <h3 className="text-lg font-medium tracking-[-0.03em] text-[var(--ink)]">
                            {sheet.title}
                          </h3>
                          <div className="font-mono-csi text-xs text-[var(--ink-3)]">
                            {solved} / {sheet.problems.length} SOLVED
                          </div>
                        </div>
                        {firstUnsolved && (
                          <Link href={`/solve/${firstUnsolved.id}`} className="csi-btn-outline h-9 px-3 text-xs">
                            Continue ↗
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
