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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-white">Session History & Mistakes</h1>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Filter by topic..."
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-xs text-white"
            />
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-xs text-white"
            >
              <option value="">All outcomes</option>
              <option value="solved_alone">Solved alone</option>
              <option value="solved_with_hints">Solved with hints</option>
              <option value="gave_up">Gave up</option>
              <option value="in_progress">In progress</option>
            </select>
          </div>
        </div>

        <section className="space-y-3">
          {sessions.length === 0 ? (
            <p className="text-sm text-gray-400">No sessions recorded yet.</p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-white">{s.problem_name}</span>
                    <span className="ml-2 text-xs text-gray-400">
                      {s.problem_topic} · Mode: {s.mode} · Hints: {s.hints_used}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-amber-300">
                      {s.outcome.replace("_", " ")}
                    </span>
                    <Link
                      href={`/solve/${s.problem_id}`}
                      className="text-xs px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 text-white"
                    >
                      Retry
                    </Link>
                    <button
                      onClick={async () => {
                        await api.deleteSession(s.id);
                        loadData();
                      }}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                {s.takeaway && <p className="text-xs text-gray-300">Takeaway: {s.takeaway}</p>}
              </div>
            ))
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-white">Logged Mistakes</h2>
          {mistakes.length === 0 ? (
            <p className="text-sm text-gray-400">No mistakes logged yet.</p>
          ) : (
            <div className="bg-gray-900/60 border border-gray-800 rounded-xl divide-y divide-gray-800">
              {mistakes.map((m) => (
                <div key={m.id} className="px-4 py-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-rose-300 uppercase">{m.category}</span>
                    <span className="text-gray-400">{m.topic}</span>
                  </div>
                  <p className="text-gray-300">{m.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
