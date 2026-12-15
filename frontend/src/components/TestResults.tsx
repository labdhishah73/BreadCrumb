"use client";

import { RunResult } from "@/lib/api";

export function TestResults({ result }: { result: RunResult | null }) {
  if (!result) return null;

  const isPass = result.status === "passed";
  return (
    <div
      className={`rounded-xl border p-3 text-xs space-y-2 ${
        isPass
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
          : "border-rose-500/40 bg-rose-500/10 text-rose-200"
      }`}
    >
      <div className="flex items-center justify-between font-semibold">
        <span>
          {isPass ? "All tests passed!" : `Result: ${result.status.replace("_", " ").toUpperCase()}`}
        </span>
        {result.total_count > 0 && (
          <span>
            {result.passed_count} / {result.total_count} passed
          </span>
        )}
      </div>

      {result.error_message && (
        <pre className="whitespace-pre-wrap bg-black/30 p-2 rounded text-[11px] font-mono">
          {result.error_message}
        </pre>
      )}

      {result.results.length > 0 && (
        <div className="space-y-1 max-h-36 overflow-y-auto">
          {result.results.map((tc) => (
            <div
              key={tc.index}
              className="flex items-center justify-between bg-black/25 px-2.5 py-1.5 rounded font-mono text-[11px]"
            >
              <span className="truncate max-w-[45%]">in: {tc.input_repr}</span>
              <span className="truncate max-w-[45%]">
                {tc.passed
                  ? `ok (${tc.actual_repr})`
                  : `got ${tc.actual_repr}, expected ${tc.expected_repr}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
