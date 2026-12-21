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
  const [starter, setStarter] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    Promise.all([api.me(), api.getSuggestedProblem(), api.listSheets(), api.listStarterProblems()])
      .then(([u, sug, sh, st]) => {
        setUser(u);
        setSuggested(sug);
        setSheets(sh);
        setStarter(st);
      })
      .catch(() => router.replace("/"))
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-12">
        {loading ? (
          <p className="font-mono-csi text-sm text-[var(--ink-3)]">&gt; Loading dashboard...</p>
        ) : (
          <>
            {/* Section 01: Suggested Problem + Profile */}
            <section className="line-grid border border-[var(--line)] p-6 md:p-8 space-y-6">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.01<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>NEXT_SUGGESTED_PROBLEM</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
                <span className="hidden sm:inline text-[11px] text-[var(--accent)]">
                  {user?.goal} · {user?.level}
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
                    {suggested ? `${suggested.name}.` : "All caught up."}
                  </h1>
                  {suggested && (
                    <div className="flex gap-2 pt-1">
                      <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                        {suggested.topic}
                      </span>
                      <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                        {suggested.difficulty}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {suggested && (
                    <Link href={`/solve/${suggested.id}`} className="csi-btn-primary">
                      <span className="inline-block w-2 h-2 bg-current" />
                      Solve Next
                    </Link>
                  )}
                  <Link href="/import" className="csi-btn-outline">
                    Import Sheet <span>↗</span>
                  </Link>
                </div>
              </div>
            </section>

            {/* Section 02: Imported Sheets */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.02<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>IMPORTED_DSA_SHEETS</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
                <Link href="/import" className="text-[var(--accent)] hover:underline">
                  + IMPORT ↗
                </Link>
              </div>

              {sheets.length === 0 ? (
                <div className="border border-[var(--line)] bg-[var(--bg-subtle)] p-6 text-sm text-[var(--ink-2)]">
                  No custom DSA sheets imported yet.{" "}
                  <Link href="/import" className="font-mono-upper text-xs text-[var(--accent)] underline">
                    Import from link, CSV, or PDF ↗
                  </Link>
                </div>
              ) : (
                <div className="space-y-6">
                  {sheets.map((sheet) => (
                    <div key={sheet.id} className="space-y-2">
                      <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
                        <h2 className="text-lg font-medium tracking-[-0.03em] text-[var(--ink)]">
                          {sheet.title}
                        </h2>
                        <span className="font-mono-csi text-xs text-[var(--ink-3)]">
                          {sheet.problems.filter((p) => p.status === "solved").length} /{" "}
                          {sheet.problems.length} SOLVED
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                        {sheet.problems.map((p, idx) => (
                          <ProblemCard key={p.id} problem={p} index={idx + 1} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Section 03: Starter Practice */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
                <span>
                  [B.03<span className="text-[var(--ink-3)]">/03</span>]
                </span>
                <span className="w-6 h-px bg-[var(--line)]" />
                <span>&gt;</span>
                <span>STARTER_PROBLEMS</span>
                <span className="flex-1 h-px bg-[var(--line)]" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {starter.map((p, idx) => (
                  <ProblemCard key={p.id} problem={p} index={idx + 1} />
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function ProblemCard({ problem, index }: { problem: Problem; index: number }) {
  const padded = String(index).padStart(3, "0");
  return (
    <Link
      href={`/solve/${problem.id}`}
      className="group border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--bg)] p-6 relative flex flex-col justify-between gap-4 transition-colors"
    >
      <span className="absolute top-4 right-4 font-mono-csi text-xs text-[var(--ink)] group-hover:text-[var(--accent)]">
        <span className="text-[var(--ink-3)]">//</span> {padded}
      </span>

      <div className="space-y-2.5 pr-12">
        <div className="flex flex-wrap gap-1.5">
          <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
            {problem.topic}
            {problem.topic_guessed ? " *" : ""}
          </span>
          {problem.status === "solved" && (
            <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--accent)] text-[var(--on-accent)]">
              SOLVED
            </span>
          )}
        </div>
        <h3 className="text-xl font-medium tracking-[-0.04em] text-[var(--ink)]">
          {problem.name}
        </h3>
      </div>

      <div className="font-mono-upper text-xs text-[var(--ink-3)] group-hover:text-[var(--accent)] flex items-center justify-between">
        <span>{problem.difficulty}</span>
        <span>SOLVE ↗</span>
      </div>
    </Link>
  );
}
