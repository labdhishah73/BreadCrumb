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
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-5xl w-full mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Import a DSA Sheet</h1>
          <p className="text-sm text-gray-400">
            Paste a link, CSV/Markdown table, or problem list — or upload a `.txt`, `.md`, or `.pdf` file.
          </p>
        </div>

        <form onSubmit={handlePreviewText} className="bg-gray-900/70 border border-gray-800 rounded-xl p-5 space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-gray-400">Sheet Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-gray-400">Or upload a file (.pdf, .txt, .md, .csv)</label>
              <input
                type="file"
                accept=".pdf,.txt,.md,.csv"
                onChange={handleFileUpload}
                className="w-full text-xs text-gray-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-gray-800 file:text-gray-200 hover:file:bg-gray-700"
              />
            </div>
          </div>

          <textarea
            rows={6}
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder={"Paste a URL or problem list, e.g.:\nTwo Sum | Arrays | Easy | https://leetcode.com/problems/two-sum/\nValid Parentheses | Stack | Easy"}
            className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-sm text-white font-mono"
          />

          {error && <p className="text-xs text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={loading || !source.trim()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-gray-950 font-semibold text-sm"
          >
            {loading ? "Parsing..." : "Preview Problems"}
          </button>
        </form>

        {drafts.length > 0 && (
          <div className="bg-gray-900/70 border border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-white">Preview ({drafts.length} problems)</h2>
              <button
                onClick={handleConfirm}
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-semibold text-sm"
              >
                Confirm & Save Sheet
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-gray-400 border-b border-gray-800">
                  <tr>
                    <th className="py-2 pr-2">Problem</th>
                    <th className="py-2 pr-2">Topic</th>
                    <th className="py-2 pr-2">Difficulty</th>
                    <th className="py-2">Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/70">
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
                          className="w-full bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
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
                          className="w-full bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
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
                          className="w-24 bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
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
                          className="w-full bg-gray-950 border border-gray-800 rounded px-2 py-1 text-gray-300"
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
