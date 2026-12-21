"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { api } from "@/lib/api";

interface DraftRow {
  name: string;
  topic: string;
  difficulty: string;
  link: string;
  topic_guessed: boolean;
}

export default function ImportPage() {
  const router = useRouter();
  const [title, setTitle] = useState("My DSA Sheet");
  const [source, setSource] = useState("");
  const [sourceType, setSourceType] = useState("text");
  const [drafts, setDrafts] = useState<DraftRow[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handlePreviewText(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.previewSheetText(title, source);
      setSourceType(res.source_type);
      setDrafts(res.problems);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse sheet");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setLoading(true);
    try {
      const res = await api.previewSheetFile(file);
      setTitle(res.title);
      setSourceType(res.source_type);
      setDrafts(res.problems);
      if (res.problems.length === 0) {
        setError("No DSA problems were detected in that file. Try pasting a problem list or uploading a CSV/Markdown/text PDF.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to read file");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    setLoading(true);
    setError("");
    try {
      await api.confirmSheet({ title, source_type: sourceType, problems: drafts });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save sheet");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
            <span>
              [I.01<span className="text-[var(--ink-3)]">/02</span>]
            </span>
            <span className="w-6 h-px bg-[var(--line)]" />
            <span>&gt;</span>
            <span>SHEET_IMPORTER</span>
            <span className="flex-1 h-px bg-[var(--line)]" />
          </div>
          <h1 className="text-3xl font-medium tracking-[-0.05em] text-[var(--ink)]">
            Import a DSA Sheet.
          </h1>
          <p className="text-sm text-[var(--ink-2)] max-w-[60ch]">
            Paste a link, CSV/Markdown table, or problem list—or upload a `.pdf`, `.txt`, `.md`, or `.csv` file.
          </p>
        </div>

        <form onSubmit={handlePreviewText} className="border border-[var(--line)] bg-[var(--bg)] p-6 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-mono-upper text-[11px] text-[var(--ink-3)]">Sheet Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--bg-subtle)] border border-[var(--line)] text-sm text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="font-mono-upper text-[11px] text-[var(--ink-3)]">
                Upload File (.pdf, .txt, .md, .csv)
              </label>
              <input
                type="file"
                accept=".pdf,.txt,.md,.csv"
                onChange={handleFileUpload}
                className="w-full font-mono-csi text-xs text-[var(--ink-2)] file:mr-3 file:py-2 file:px-3 file:border file:border-[var(--line)] file:bg-[var(--bg-subtle)] file:text-[var(--ink)] file:font-mono-upper file:text-[11px]"
              />
            </div>
          </div>

          <textarea
            rows={6}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder={"Paste a URL or problem list, e.g.:\nTwo Sum | Arrays | Easy | https://leetcode.com/problems/two-sum/\nValid Parentheses | Stack | Easy"}
            className="w-full px-3 py-2.5 bg-[var(--bg-subtle)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />

          {error && <p className="font-mono-csi text-xs text-rose-600">{error}</p>}

          <button type="submit" disabled={loading || !source.trim()} className="csi-btn-primary">
            <span className="inline-block w-2 h-2 bg-current" />
            {loading ? "PARSING..." : "PREVIEW PROBLEMS"}
          </button>
        </form>

        {drafts.length > 0 && (
          <div className="border border-[var(--line)] bg-[var(--bg)] p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono-upper text-xs text-[var(--ink)]">
                // PREVIEW ({drafts.length} PROBLEMS)
              </span>
              <button onClick={handleConfirm} disabled={loading} className="csi-btn-primary">
                Confirm &amp; Save Sheet
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono-csi text-xs border-collapse">
                <thead className="font-mono-upper text-[11px] text-[var(--ink-3)] border-b border-[var(--line)]">
                  <tr>
                    <th className="py-2 pr-2">Problem</th>
                    <th className="py-2 pr-2">Topic</th>
                    <th className="py-2 pr-2">Difficulty</th>
                    <th className="py-2">Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {drafts.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-2">
                        <input
                          value={row.name}
                          onChange={(e) => {
                            const copy = [...drafts];
                            copy[idx].name = e.target.value;
                            setDrafts(copy);
                          }}
                          className="w-full bg-[var(--bg-subtle)] border border-[var(--line)] px-2 py-1 text-[var(--ink)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          value={row.topic}
                          onChange={(e) => {
                            const copy = [...drafts];
                            copy[idx].topic = e.target.value;
                            copy[idx].topic_guessed = false;
                            setDrafts(copy);
                          }}
                          className="w-full bg-[var(--bg-subtle)] border border-[var(--line)] px-2 py-1 text-[var(--ink)]"
                        />
                      </td>
                      <td className="py-2 pr-2">
                        <input
                          value={row.difficulty}
                          onChange={(e) => {
                            const copy = [...drafts];
                            copy[idx].difficulty = e.target.value;
                            setDrafts(copy);
                          }}
                          className="w-24 bg-[var(--bg-subtle)] border border-[var(--line)] px-2 py-1 text-[var(--ink)]"
                        />
                      </td>
                      <td className="py-2">
                        <input
                          value={row.link}
                          onChange={(e) => {
                            const copy = [...drafts];
                            copy[idx].link = e.target.value;
                            setDrafts(copy);
                          }}
                          className="w-full bg-[var(--bg-subtle)] border border-[var(--line)] px-2 py-1 text-[var(--ink-2)]"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
