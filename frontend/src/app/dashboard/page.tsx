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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
        {loading ? (
          <p className="text-gray-400 text-sm">Loading your dashboard...</p>
        ) : (
          <>
            <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-900/70 border border-gray-800 rounded-2xl p-6">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold text-white">
                  Welcome back, {user?.name}
                </h1>
                <p className="text-sm text-gray-400">
                  Goal: {user?.goal} · Level: {user?.level} · Preferred: {user?.preferred_language}
                </p>
              </div>
              {suggested && (
                <Link
                  href={`/solve/${suggested.id}`}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-gray-950 font-semibold text-sm transition text-center"
                >
                  Next Suggested: {suggested.name} →
                </Link>
              )}
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">Your Imported DSA Sheets</h2>
                <Link
                  href="/import"
                  className="text-xs px-3 py-1.5 rounded-lg border border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
                >
                  + Import Sheet
                </Link>
              </div>
              {sheets.length === 0 ? (
                <div className="border border-dashed border-gray-800 rounded-xl p-6 text-sm text-gray-400">
                  You haven&apos;t imported a custom DSA sheet yet.{" "}
                  <Link href="/import" className="text-amber-400 underline">
                    Import one from a link, text, CSV, or PDF
                  </Link>
                  , or practice with the starter problems below.
                </div>
              ) : (
                <div className="space-y-4">
                  {sheets.map((sheet) => (
                    <div
                      key={sheet.id}
                      className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-white">{sheet.title}</h3>
                        <span className="text-xs text-gray-400">
                          {sheet.problems.filter((p) => p.status === "solved").length} /{" "}
                          {sheet.problems.length} solved
                        </span>
                      </div>
                      <div className="divide-y divide-gray-800/80">
                        {sheet.problems.map((p) => (
                          <ProblemRow key={p.id} problem={p} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-white">Starter Practice Problems</h2>
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl divide-y divide-gray-800/80">
                {starter.map((p) => (
                  <ProblemRow key={p.id} problem={p} />
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function ProblemRow({ problem }: { problem: Problem }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-white/[0.02]">
      <div className="space-y-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-white">{problem.name}</span>
          {problem.status === "solved" && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
              Solved
            </span>
          )}
        </div>
        <div className="text-xs text-gray-400 flex items-center gap-2">
          <span>
            {problem.topic}
            {problem.topic_guessed ? " (guessed)" : ""}
          </span>
          <span>·</span>
          <span>{problem.difficulty}</span>
        </div>
      </div>
      <Link
        href={`/solve/${problem.id}`}
        className="px-3.5 py-1.5 rounded-lg bg-gray-800 hover:bg-amber-500 hover:text-gray-950 text-xs font-semibold text-gray-200 transition"
      >
        Solve
      </Link>
    </div>
  );
}
