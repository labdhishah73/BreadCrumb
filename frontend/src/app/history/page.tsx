"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { api, getToken, MistakeRecord, StudySession } from "@/lib/api";

export default function HistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [topicFilter, setTopicFilter] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState("");

  async function loadData() {
    const [hist, m] = await Promise.all([
      api.listHistory({ topic: topicFilter || undefined, outcome: outcomeFilter || undefined }),
      api.listMistakes(),
    ]);
    setSessions(hist);
    setMistakes(m);
  }

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    loadData().catch(() => router.replace("/"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topicFilter, outcomeFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-10">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
            <span>
              [H.01<span className="text-[var(--ink-3)]">/02</span>]
            </span>
            <span className="w-6 h-px bg-[var(--line)]" />
            <span>&gt;</span>
            <span>SESSION_HISTORY</span>
            <span className="flex-1 h-px bg-[var(--line)]" />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h1 className="text-3xl font-medium tracking-[-0.05em] text-[var(--ink)]">
              History &amp; Mistakes.
            </h1>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Filter by topic..."
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
              />
              <select
                value={outcomeFilter}
                onChange={(e) => setOutcomeFilter(e.target.value)}
                className="px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
              >
                <option value="">All outcomes</option>
                <option value="solved_alone">Solved alone</option>
                <option value="solved_with_hints">Solved with hints</option>
                <option value="gave_up">Gave up</option>
                <option value="in_progress">In progress</option>
              </select>
            </div>
          </div>
        </div>

        <section className="border-t border-[var(--line)] divide-y divide-[var(--line)]">
          {sessions.length === 0 ? (
            <p className="py-6 font-mono-csi text-sm text-[var(--ink-3)]">
              &gt; No sessions recorded yet.
            </p>
          ) : (
            sessions.map((s, idx) => (
              <div key={s.id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span className="font-mono-csi text-xs text-[var(--ink-3)]">
                      // {String(idx + 1).padStart(3, "0")}
                    </span>
                    <div>
                      <span className="text-lg font-medium tracking-[-0.03em] text-[var(--ink)]">
                        {s.problem_name}
                      </span>
                      <span className="ml-3 font-mono-upper text-[11px] text-[var(--ink-3)]">
                        {s.problem_topic} · {s.mode} · {s.hints_used} HINTS
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--ink)]">
                      {s.outcome.replace("_", " ")}
                    </span>
                    <Link
                      href={`/solve/${s.problem_id}`}
                      className="font-mono-upper text-[11px] px-2.5 py-1 border border-[var(--ink)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]"
                    >
                      Retry ↗
                    </Link>
                    <button
                      onClick={async () => {
                        await api.deleteSession(s.id);
                        loadData();
                      }}
                      className="font-mono-upper text-[11px] px-2 py-1 text-[var(--ink-3)] hover:text-rose-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {s.takeaway && (
                  <p className="pl-12 text-sm text-[var(--ink-2)]">Takeaway: {s.takeaway}</p>
                )}
              </div>
            ))
          )}
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
            <span>
              [H.02<span className="text-[var(--ink-3)]">/02</span>]
            </span>
            <span className="w-6 h-px bg-[var(--line)]" />
            <span>&gt;</span>
            <span>LOGGED_MISTAKES</span>
            <span className="flex-1 h-px bg-[var(--line)]" />
          </div>

          {mistakes.length === 0 ? (
            <p className="font-mono-csi text-sm text-[var(--ink-3)]">&gt; No mistakes logged yet.</p>
          ) : (
            <div className="border border-[var(--line)] divide-y divide-[var(--line)]">
              {mistakes.map((m) => (
                <div key={m.id} className="px-4 py-3 text-xs space-y-1 bg-[var(--bg)]">
                  <div className="flex items-center justify-between font-mono-upper">
                    <span className="text-[var(--accent)] font-medium">{m.category}</span>
                    <span className="text-[var(--ink-3)]">{m.topic}</span>
                  </div>
                  <p className="font-mono-csi text-[var(--ink-2)]">{m.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
