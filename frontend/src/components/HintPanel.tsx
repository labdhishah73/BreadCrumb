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
    <div className="flex flex-col h-full bg-gray-900/70 border border-gray-800 rounded-xl overflow-hidden">
      <div className="p-3 border-b border-gray-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Tutor Mode
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-gray-800 text-amber-300">
            Ladder Level: {currentLevel < 0 ? "Ready" : currentLevel} / 5
          </span>
        </div>
        <ModeSelector mode={mode} onChange={onModeChange} />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {hints.length === 0 ? (
          <div className="text-sm text-gray-400 bg-gray-950/60 border border-gray-800/80 rounded-lg p-3">
            Try writing your approach first. When you get stuck, click{" "}
            <strong className="text-amber-300">Ask for Hint</strong> to climb the hint ladder one
            small step at a time.
          </div>
        ) : (
          hints.map((h, i) => (
            <div
              key={h.id ?? i}
              className="rounded-lg border border-gray-800 bg-gray-950/80 p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-amber-300">
                  Level {h.level} · {h.level_name}
                </span>
                <span className="text-gray-500 uppercase text-[10px]">
                  {h.mode} {h.guard_passed ? "· Guarded" : "· Safe Template"}
                </span>
              </div>
              <p className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">
                {h.content}
              </p>
            </div>
          ))
        )}

        {pendingConfirm && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 space-y-2">
            <p className="text-xs text-red-200">
              Show the full Level 5 solution? You will still save this problem for a repeat attempt.
            </p>
            <button
              type="button"
              onClick={onConfirmFullSolution}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-red-500 text-white hover:bg-red-400"
            >
              Yes, show full solution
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
        className="p-3 border-t border-gray-800 space-y-2 bg-gray-950/50"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Optional: tell the tutor what you tried..."
          className="w-full px-3 py-2 text-xs rounded-lg bg-gray-900 border border-gray-800 text-gray-200 placeholder-gray-500 focus:outline-none focus:border-amber-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-gray-950 font-semibold text-sm transition"
        >
          {loading ? "Thinking..." : "Ask for Hint"}
        </button>
      </form>
    </div>
  );
}
