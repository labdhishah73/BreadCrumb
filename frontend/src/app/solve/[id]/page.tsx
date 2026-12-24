"use client";

import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HintPanel } from "@/components/HintPanel";
import { Navbar } from "@/components/Navbar";
import { PaperModePanel } from "@/components/PaperModePanel";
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
  const codeRef = useRef("");
  const [mode, setMode] = useState<TutorMode>("hint");
  const [workspaceView, setWorkspaceView] = useState<"code" | "paper">("code");
  const [hints, setHints] = useState<HintOut[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showEndModal, setShowEndModal] = useState(false);
  const [showPassedModal, setShowPassedModal] = useState(false);
  const [nextProblem, setNextProblem] = useState<Problem | null>(null);
  const [saving, setSaving] = useState(false);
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
      const initialCode = p.starter_code || "def solve(*args):\n    pass\n";
      setCode(initialCode);
      codeRef.current = initialCode;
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
        const solvedOutcome = hints.length === 0 ? "solved_alone" : "solved_with_hints";
        setOutcome(solvedOutcome);
        await api.endSession(session.id, {
          outcome: solvedOutcome,
          final_code: code,
          takeaway: "",
        });
        const suggested = await api.getSuggestedProblem();
        setNextProblem(suggested && suggested.id !== problemId ? suggested : null);
        setShowPassedModal(true);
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
        code: codeRef.current,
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
    if (!session || saving) return;
    setSaving(true);
    setErrorMsg("");
    try {
      await api.endSession(session.id, { outcome, final_code: code, takeaway });
      window.location.assign("/history");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save session.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <main id="main-content" className="flex-1 max-w-[1440px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-6 space-y-4">
        <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
          <span>
            [S.01<span className="text-[var(--ink-3)]">/02</span>]
          </span>
          <span className="w-6 h-px bg-[var(--line)]" />
          <span>&gt;</span>
          <span>WORKSPACE // {problem?.name || "LOADING"}</span>
          <span className="flex-1 h-px bg-[var(--line)]" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* Left: Problem + Dot-Grid Code Window + Runner */}
          <div className="lg:col-span-8 flex flex-col gap-2 min-h-[75vh]">
            <div className="border border-[var(--line)] bg-[var(--bg)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="font-mono-upper text-[11px] px-1.5 py-0.5 border border-[var(--line)] text-[var(--ink)]">
                      {problem?.source || "Custom"}
                    </span>
                    <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                      {problem?.topic || "..."}
                    </span>
                    <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]">
                      {problem?.difficulty || "..."}
                    </span>
                    {problem?.has_verified_tests && (
                      <span className="font-mono-upper text-[11px] px-1.5 py-0.5 bg-[var(--accent-soft)] text-[var(--accent)]">
                        VERIFIED TESTS
                      </span>
                    )}
                  </div>
                  <h1 className="text-2xl font-medium tracking-[-0.04em] text-[var(--ink)]">
                    {problem?.name || "Loading..."}
                  </h1>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRun}
                    disabled={running || !session}
                    className="csi-btn-primary h-10 px-4 text-xs"
                  >
                    <span className="inline-block w-2 h-2 bg-current" />
                    {running ? "RUNNING..." : "RUN TESTS"}
                  </button>
                  <button
                    onClick={() => setShowEndModal(true)}
                    className="csi-btn-outline h-10 px-4 text-xs"
                  >
                    Finish Session
                  </button>
                </div>
              </div>

              <p className="text-sm text-[var(--ink-2)] whitespace-pre-wrap max-w-[68ch]">
                {problem?.description}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex border border-[var(--line)] w-fit">
                  <button
                    type="button"
                    onClick={() => setWorkspaceView("code")}
                    className={`font-mono-upper text-xs px-4 py-2 transition-colors ${
                      workspaceView === "code"
                        ? "bg-[var(--accent)] text-[var(--on-accent)]"
                        : "bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                    }`}
                  >
                    Code Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkspaceView("paper")}
                    className={`font-mono-upper text-xs px-4 py-2 border-l border-[var(--line)] transition-colors ${
                      workspaceView === "paper"
                        ? "bg-[var(--accent)] text-[var(--on-accent)]"
                        : "bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                    }`}
                  >
                    Paper Mode
                  </button>
                </div>

                {problem?.link && (
                  <a
                    href={problem.link}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono-upper text-xs px-3 py-2 border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  >
                    Open on {problem.source || "Source"} ↗
                  </a>
                )}
              </div>
            </div>

            {workspaceView === "paper" ? (
              <PaperModePanel sessionId={session?.id ?? null} studentCode={code} />
            ) : (
              <div className="dot-grid border border-[var(--line)] p-3 flex-1 flex flex-col gap-2">
                <div className="border border-[var(--line-dark)] bg-[var(--panel)] flex-1 flex flex-col min-h-[360px]">
                  <div className="h-11 bg-[#262626] border-b border-[var(--line-dark)] px-3.5 flex items-center justify-between font-mono-csi text-[13px] text-[#C4C4C4]">
                    <span>▪▪ solve.py</span>
                    <span className="text-[11px] text-[#8A8A8A] uppercase">PYTHON 3.12 · SANDBOX</span>
                  </div>
                  <div className="flex-1 min-h-[320px]">
                    <MonacoEditor
                      height="100%"
                      defaultLanguage="python"
                      theme="vs-dark"
                      value={code}
                      onChange={(v) => {
                        const next = v ?? "";
                        codeRef.current = next;
                        setCode(next);
                      }}
                      options={{ minimap: { enabled: false }, fontSize: 13.5, scrollBeyondLastLine: false }}
                    />
                  </div>
                </div>

                <TestResults result={runResult} />

                {errorMsg && (
                  <div className="border border-[var(--ink)] bg-[var(--bg)] px-3 py-2 font-mono-csi text-xs text-rose-600">
                    &gt; ERROR: {errorMsg}
                  </div>
                )}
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
        </div>
      </main>

      {showEndModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <form
            onSubmit={handleEndSession}
            className="w-full max-w-md bg-[var(--bg)] border border-[var(--ink)] p-6 space-y-4"
          >
            <div className="font-mono-upper text-xs text-[var(--ink-3)]">// SAVE_SESSION</div>
            <h2 className="text-xl font-medium tracking-[-0.03em] text-[var(--ink)]">
              Save Session Summary
            </h2>
            <div className="space-y-1.5">
              <label className="font-mono-upper text-[11px] text-[var(--ink-3)]">Outcome</label>
              <select
                value={outcome}
                onChange={(e) => setOutcome(e.target.value as typeof outcome)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
              >
                <option value="solved_alone">Solved alone</option>
                <option value="solved_with_hints">Solved with hints</option>
                <option value="gave_up">Gave up / revisit later</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="font-mono-upper text-[11px] text-[var(--ink-3)]">
                Takeaway (blank = auto-generate)
              </label>
              <textarea
                rows={3}
                value={takeaway}
                onChange={(e) => setTakeaway(e.target.value)}
                placeholder="What did you learn from this problem?"
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] text-sm text-[var(--ink)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEndModal(false)}
                className="csi-btn-outline h-10 px-4 text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="csi-btn-primary h-10 px-4 text-xs">
                {saving ? "SAVING..." : "Save & View History"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showPassedModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[70]">
          <div className="w-full max-w-md bg-[var(--bg)] border border-[var(--ink)] p-6 space-y-5 relative">
            <span className="absolute top-1.5 left-1.5 w-3 h-3 bg-[var(--ink)] pointer-events-none" />
            <span className="absolute top-1.5 right-1.5 w-3 h-3 bg-[var(--ink)] pointer-events-none" />
            <span className="absolute bottom-1.5 left-1.5 w-3 h-3 bg-[var(--ink)] pointer-events-none" />
            <span className="absolute bottom-1.5 right-1.5 w-3 h-3 bg-[var(--ink)] pointer-events-none" />

            <div className="space-y-1 pt-1">
              <div className="font-mono-upper text-xs text-[var(--accent)]">
                // ALL_TESTS_PASSED · SAVED
              </div>
              <h2 className="text-2xl font-medium tracking-[-0.04em] text-[var(--ink)]">
                {problem?.name} solved.
              </h2>
              <p className="text-sm text-[var(--ink-2)]">
                Session saved to your history. Where would you like to go next?
              </p>
            </div>

            <div className="flex flex-col gap-2">
              {nextProblem && (
                <button
                  type="button"
                  onClick={() => window.location.assign(`/solve/${nextProblem.id}`)}
                  className="csi-btn-primary w-full justify-between"
                >
                  <span>Next: {nextProblem.name}</span>
                  <span>↗</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => window.location.assign("/dashboard")}
                className="csi-btn-outline w-full justify-between"
              >
                <span>Back to Dashboard</span>
                <span>↗</span>
              </button>
              <button
                type="button"
                onClick={() => window.location.assign("/history")}
                className="csi-btn-outline w-full justify-between"
              >
                <span>View History</span>
                <span>↗</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPassedModal(false)}
                className="font-mono-upper text-xs py-2 text-[var(--ink-3)] hover:text-[var(--ink)]"
              >
                Stay here to review code
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
