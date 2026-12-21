"use client";

import { RunResult } from "@/lib/api";

export function TestResults({ result }: { result: RunResult | null }) {
  if (!result) return null;

  const isPass = result.status === "passed";
  const isNoTests = result.status === "no_tests";
  return (
    <div className="border border-[var(--line)] bg-[var(--bg)] p-3.5 text-xs space-y-2.5">
      <div className="flex items-center justify-between font-mono-upper">
        <span className={isPass ? "text-[var(--accent)] font-medium" : "text-[var(--ink)] font-medium"}>
          &gt; {isPass ? "ALL TESTS PASSED" : isNoTests ? "SYNTAX OK · NO TESTS" : `STATUS: ${result.status.replace("_", " ")}`}
        </span>
        {result.total_count > 0 && (
          <span className="font-mono-csi text-[var(--ink-3)]">
            {result.passed_count} / {result.total_count} PASSED
          </span>
        )}
      </div>

      {result.error_message && (
        <pre className="whitespace-pre-wrap bg-[var(--panel)] text-[#D8D8D8] p-2.5 text-[11px] font-mono-csi border border-[var(--line-dark)]">
          {result.error_message}
        </pre>
      )}

      {result.results.length > 0 && (
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {result.results.map((tc) => (
            <div
              key={tc.index}
              className="flex items-center justify-between bg-[var(--bg-subtle)] border border-[var(--line)] px-2.5 py-1.5 font-mono-csi text-[11px] text-[var(--ink)]"
            >
              <span className="truncate max-w-[45%]">in: {tc.input_repr}</span>
              <span className={`truncate max-w-[45%] ${tc.passed ? "text-[var(--accent)]" : "text-[var(--ink-2)]"}`}>
                {tc.passed
                  ? `PASS (${tc.actual_repr})`
                  : `FAIL: got ${tc.actual_repr}, expected ${tc.expected_repr}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
