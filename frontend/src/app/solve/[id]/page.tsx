"use client";

import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HintPanel } from "@/components/HintPanel";
import { Navbar } from "@/components/Navbar";
import { TestResults } from "@/components/TestResults";
import { api, getToken, HintOut, Problem, RunResult, StudySession, TutorMode } from "@/lib/api";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), { ssr: false });

export default function SolvePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const problemId = Number(params.id);

  const [problem, setProblem] = useState<Problem | null>(null);
  const [session, setSession] = useState<StudySession | null>(null);
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<TutorMode>("hint");
  const [hints, setHints] = useState<HintOut[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showEndModal, setShowEndModal] = useState(false);
  const [takeaway, setTakeaway] = useState("");
  const [outcome, setOutcome] = useState<"solved_alone" | "solved_with_hints" | "gave_up">("solved_with_hints");

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    async function init() {
      const p = await api.getProblem(problemId);
      setProblem(p);
      setCode(p.starter_code || "def solve(*args):\n    pass\n");
      const s = await api.startSession(problemId, "hint");
      setSession(s);
    }
    init().catch(() => router.replace("/dashboard"));
  }, [problemId, router]);

  async function handleRun() {
    if (!session) return;
    setRunning(true);
    setErrorMsg("");
    try {
      const res = await api.runCode(session.id, code);
      setRunResult(res);
      if (res.status === "passed") {
        setOutcome(hints.length === 0 ? "solved_alone" : "solved_with_hints");
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run tests. Is the backend running on port 8000?");
    } finally {
      setRunning(false);
    }
  }

  async function handleHint(question: string, confirmFull = false) {
    if (!session) return;
    setHintLoading(true);
    setErrorMsg("");
    try {
      const lastFailure = runResult && runResult.status !== "passed" ? runResult.status : "";
      const h = await api.requestHint(session.id, {
        code,
        mode,
        student_message: question,
        confirm_full_solution: confirmFull,
        last_failure: lastFailure,
      });
      if (h.requires_confirmation) {
        setPendingConfirm(true);
      } else {
        setPendingConfirm(false);
        setHints((prev) => [...prev, h]);
        setCurrentLevel(h.level);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to fetch hint. Is the backend running on port 8000?");
    } finally {
      setHintLoading(false);
    }
  }

  async function handleEndSession(e: React.FormEvent) {
    e.preventDefault();
    if (!session) return;
    await api.endSession(session.id, { outcome, final_code: code, takeaway });
    router.push("/history");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Problem + Editor + Runner */}
        <div className="lg:col-span-8 flex flex-col gap-3 min-h-[75vh]">
          <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-bold text-white">{problem?.name || "Loading..."}</h1>
                <p className="text-xs text-gray-400">
                  {problem?.topic} · {problem?.difficulty}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRun}
                  disabled={running || !session}
                  className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-gray-950 font-semibold text-xs"
                >
                  {running ? "Running..." : "Run Tests"}
                </button>
                <button
                  onClick={() => setShowEndModal(true)}
                  className="px-3 py-1.5 rounded-lg border border-gray-700 hover:border-gray-500 text-xs text-gray-200"
                >
                  Finish Session
                </button>
              </div>
            </div>
            <p className="text-sm text-gray-300 whitespace-pre-wrap">{problem?.description}</p>
          </div>

          <div className="flex-1 min-h-[360px] border border-gray-800 rounded-xl overflow-hidden bg-[#1e1e1e]">
            <MonacoEditor
              height="100%"
              defaultLanguage="python"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{ minimap: { enabled: false }, fontSize: 14, scrollBeyondLastLine: false }}
            />
          </div>

          <TestResults result={runResult} />
          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Right: Hint Ladder & Tutor Modes */}
        <div className="lg:col-span-4 min-h-[75vh]">
          <HintPanel
            mode={mode}
            onModeChange={setMode}
            hints={hints}
            currentLevel={currentLevel}
            loading={hintLoading}
            pendingConfirm={pendingConfirm}
            onRequestHint={(q) => handleHint(q, false)}
            onConfirmFullSolution={() => handleHint("", true)}
          />
        </div>
      </main>

      {showEndModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleEndSession}
            className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-white">Save Session Summary</h2>
            <div className="space-y-1">
              <label className="text-xs text-gray-400">Outcome</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as typeof outcome)}
                className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
              >
                <option value="solved_alone">Solved alone</option>
                <option value="solved_with_hints">Solved with hints</option>
                <option value="gave_up">Gave up / revisit later</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400">
                Takeaway (leave blank to auto-generate)
              </label>
              <textarea
                rows={3}
                value={takeaway}
                onChange={(e) => setTakeaway(e.target.value)}
                placeholder="What did you learn from this problem?"
                className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="px-4 py-2 rounded-lg text-xs text-gray-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-gray-950 font-semibold text-xs"
              >
                Save & View History
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
