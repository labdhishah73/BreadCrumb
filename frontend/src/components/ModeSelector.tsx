"use client";

import { TutorMode } from "@/lib/api";

const MODES: { id: TutorMode; label: string; desc: string }[] = [
  { id: "hint", label: "Hint", desc: "Full ladder (0-4)" },
  { id: "socratic", label: "Socratic", desc: "Questions only" },
  { id: "dry_run", label: "Dry-run", desc: "Trace step by step" },
  { id: "concept", label: "Concept", desc: "Mini lesson first" },
  { id: "review", label: "Review", desc: "Critique solution" },
  { id: "exam", label: "Exam", desc: "No hints" },
];

export function ModeSelector({
  mode,
  onChange,
}: {
  mode: TutorMode;
  onChange: (m: TutorMode) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={`text-left px-2.5 py-2 rounded-lg border transition ${
            mode === m.id
              ? "bg-amber-500/15 border-amber-500/50 text-amber-200"
              : "bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200"
          }`}
        >
          <div className="text-xs font-semibold">{m.label}</div>
          <div className="text-[10px] opacity-75 truncate">{m.desc}</div>
        </button>
      ))}
    </div>
  );
}
