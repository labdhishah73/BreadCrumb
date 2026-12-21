"use client";

import { useState } from "react";
import { HintOut, TutorMode } from "@/lib/api";
import { ModeSelector } from "./ModeSelector";

export function HintPanel({
  mode,
  onModeChange,
  hints,
  currentLevel,
  loading,
  pendingConfirm,
  onRequestHint,
  onConfirmFullSolution,
}: {
  mode: TutorMode;
  onModeChange: (m: TutorMode) => void;
  hints: HintOut[];
  currentLevel: number;
  loading: boolean;
  pendingConfirm: boolean;
  onRequestHint: (question: string) => void;
  onConfirmFullSolution: () => void;
}) {
  const [question, setQuestion] = useState("");

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] border border-[var(--line)]">
      <div className="p-4 border-b border-[var(--line)] space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono-upper text-[12px] text-[var(--ink-3)]">
            // TUTOR_MODE
          </span>
          <span className="font-mono-upper text-[11px] px-2 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink)] border border-[var(--line)]">
            LADDER: {currentLevel < 0 ? "READY" : `L${currentLevel}`} / 5
          </span>
        </div>
        <ModeSelector mode={mode} onChange={onModeChange} />
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {hints.length === 0 ? (
          <div className="text-sm text-[var(--ink-2)] bg-[var(--bg-subtle)] border border-[var(--line)] p-3.5">
            Write your approach first. When stuck, press{" "}
            <span className="font-mono-upper text-xs text-[var(--accent)]">ASK FOR HINT</span> to
            climb the hint ladder one small step at a time.
          </div>
        ) : (
          hints.map((h, i) => (
            <div
              key={h.id ?? i}
              className="border border-[var(--line)] bg-[var(--bg-subtle)] p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between font-mono-upper text-[11px]">
                <span className="text-[var(--accent)] font-medium">
                  // LEVEL 0{h.level} · {h.level_name}
                </span>
                <span className="text-[var(--ink-3)]">
                  {h.mode} · {h.guard_passed ? "GUARDED" : "TEMPLATE"}
                </span>
              </div>
              <p className="text-sm text-[var(--ink)] whitespace-pre-wrap leading-relaxed">
                {h.content}
              </p>
            </div>
          ))
        )}

        {pendingConfirm && (
          <div className="border border-[var(--ink)] bg-[var(--bg-subtle)] p-3.5 space-y-2.5">
            <p className="text-xs text-[var(--ink)]">
              Unlock Level 5 (Full Solution)? This problem will be marked for a repeat attempt.
            </p>
            <button
              type="button"
              onClick={onConfirmFullSolution}
              className="csi-btn-primary h-9 px-3 text-xs"
            >
              Confirm Full Solution
            </button>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onRequestHint(question);
          setQuestion("");
        }}
        className="p-4 border-t border-[var(--line)] space-y-2.5 bg-[var(--bg)]"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Optional: what have you tried?"
          className="w-full px-3 py-2 text-xs font-mono-csi bg-[var(--bg-subtle)] border border-[var(--line)] text-[var(--ink)] placeholder-[var(--ink-3)] focus:border-[var(--ink)] focus:outline-none"
        />
        <button type="submit" disabled={loading} className="csi-btn-primary w-full">
          <span className="inline-block w-2 h-2 bg-current" />
          {loading ? "THINKING..." : "ASK FOR HINT"}
        </button>
      </form>
    </div>
  );
}
