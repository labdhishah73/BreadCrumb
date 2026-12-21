"use client";

import { TutorMode } from "@/lib/api";

const MODES: { id: TutorMode; label: string; desc: string }[] = [
  { id: "hint", label: "Hint", desc: "Ladder 0-4" },
  { id: "socratic", label: "Socratic", desc: "Questions only" },
  { id: "dry_run", label: "Dry-run", desc: "Step trace" },
  { id: "concept", label: "Concept", desc: "Mini lesson" },
  { id: "review", label: "Review", desc: "Critique" },
  { id: "exam", label: "Exam", desc: "Silent" },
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
      {MODES.map((m) => {
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={`text-left px-2.5 py-2 border transition-colors ${
              active
                ? "bg-[var(--accent)] border-[var(--accent)] text-[var(--on-accent)]"
                : "bg-[var(--bg)] border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            }`}
          >
            <div className="font-mono-upper text-[11px] font-medium">{m.label}</div>
            <div className={`font-mono-csi text-[10px] truncate ${active ? "opacity-90" : "text-[var(--ink-3)]"}`}>
              {m.desc}
            </div>
          </button>
        );
      })}
    </div>
  );
}
