"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { api, CatalogItem, getToken } from "@/lib/api";

const PAGE_SIZE = 12;
const PLATFORMS = ["LeetCode", "Codeforces", "AtCoder", "GeeksforGeeks", "HackerRank"];

const RATING_PRESETS = [
  { id: "any", label: "Any rating", min: undefined, max: undefined },
  { id: "800-1000", label: "800–1000 (Beginner)", min: 800, max: 1000 },
  { id: "1100-1300", label: "1100–1300 (Easy+)", min: 1100, max: 1300 },
  { id: "1400-1600", label: "1400–1600 (Medium)", min: 1400, max: 1600 },
  { id: "1700+", label: "1700+ (Hard)", min: 1700, max: 4000 },
];

function LibraryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSource = searchParams.get("source") || "";

  const [source, setSource] = useState(urlSource);
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("");
  const [ratingPreset, setRatingPreset] = useState("any");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("rating_asc");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [openingKey, setOpeningKey] = useState("");
  const [aiSummaries, setAiSummaries] = useState<Record<string, string>>({});
  const [summarizingKey, setSummarizingKey] = useState("");

  useEffect(() => {
    setSource(urlSource);
    setPage(1);
    setTag("");
    setQ("");
    setRatingPreset("any");
    setVerifiedOnly(false);
  }, [urlSource]);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/");
      return;
    }
    if (!source) return;

    const preset = RATING_PRESETS.find((r) => r.id === ratingPreset) || RATING_PRESETS[0];
    setLoading(true);
    api
      .searchCatalog({
        q,
        source,
        tag,
        min_rating: source === "Codeforces" ? preset.min : undefined,
        max_rating: source === "Codeforces" ? preset.max : undefined,
        verified_only: source === "LeetCode" ? verifiedOnly : false,
        status: statusFilter,
        sort: sortBy,
        page,
        page_size: PAGE_SIZE,
      })
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
        if (res.tags?.length) setTags(res.tags);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [q, source, tag, ratingPreset, statusFilter, sortBy, verifiedOnly, page, router]);

  async function handleOpen(item: CatalogItem) {
    setOpeningKey(item.key);
    try {
      const p = await api.openCatalogProblem({
        name: item.name,
        topic: item.topic,
        difficulty: item.difficulty,
        link: item.link,
        source: item.source,
        sheet_tag: item.sheet_tag,
      });
      router.push(`/solve/${p.id}`);
    } finally {
      setOpeningKey("");
    }
  }

  async function handleSummarize(item: CatalogItem) {
    setSummarizingKey(item.key);
    try {
      const res = await api.summarizeProblem({
        key: item.key,
        name: item.name,
        source: item.source,
        topic: item.topic,
        tags: item.tags,
        difficulty: item.difficulty,
      });
      setAiSummaries((prev) => ({ ...prev, [item.key]: res.summary }));
    } finally {
      setSummarizingKey("");
    }
  }

  if (!source) {
    return (
      <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
            <span>[L.01<span className="text-[var(--ink-3)]">/01</span>]</span>
            <span className="w-6 h-px bg-[var(--line)]" />
            <span>&gt;</span>
            <span>SELECT_PLATFORM</span>
            <span className="flex-1 h-px bg-[var(--line)]" />
          </div>
          <h1 className="text-3xl font-medium tracking-[-0.05em] text-[var(--ink)]">
            Pick a problem set.
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {PLATFORMS.map((pf, idx) => (
            <Link
              key={pf}
              href={`/library?source=${encodeURIComponent(pf)}`}
              className="group border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--bg)] p-7 space-y-3 transition-colors"
            >
              <div className="font-mono-upper text-xs text-[var(--ink-3)] group-hover:text-[var(--accent)]">
                // 00{idx + 1}
              </div>
              <h2 className="text-2xl font-medium tracking-[-0.04em] text-[var(--ink)]">{pf}</h2>
              <div className="font-mono-upper text-xs text-[var(--ink)] group-hover:text-[var(--accent)]">
                BROWSE {pf.toUpperCase()} ↗
              </div>
            </Link>
          ))}
        </div>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <main id="main-content" className="max-w-[1280px] w-full mx-auto px-[clamp(16px,4vw,32px)] py-10 space-y-6">
      <div className="space-y-3">
        <div className="flex items-center gap-2.5 font-mono-upper text-xs text-[var(--ink-2)]">
          <Link href="/dashboard" className="text-[var(--ink-3)] hover:text-[var(--accent)]">
            ← DASHBOARD
          </Link>
          <span className="w-4 h-px bg-[var(--line)]" />
          <span>&gt;</span>
          <span>{source.toUpperCase()}_PROBLEM_SET</span>
          <span className="flex-1 h-px bg-[var(--line)]" />
          <span className="font-mono-csi text-[11px] text-[var(--accent)]">
            {total.toLocaleString()} PROBLEMS
          </span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-medium tracking-[-0.05em] text-[var(--ink)]">
            {source} Problemset.
          </h1>

          <div className="flex flex-wrap border border-[var(--line)]">
            {PLATFORMS.map((pf, i) => (
              <Link
                key={pf}
                href={`/library?source=${encodeURIComponent(pf)}`}
                className={`font-mono-upper text-[11px] px-3 py-2 ${i > 0 ? "border-l border-[var(--line)]" : ""} ${
                  source === pf
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--bg)] text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {pf}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="border border-[var(--line)] bg-[var(--bg-subtle)] p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={q}
          onChange={(e) => {
            setPage(1);
            setQ(e.target.value);
          }}
          placeholder={`Search ${source} name or tag...`}
          className="md:col-span-3 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
        />

        <select
          value={tag}
          onChange={(e) => {
            setPage(1);
            setTag(e.target.value);
          }}
          className="md:col-span-2 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
        >
          <option value="">All Topics / Tags</option>
          {tags.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          className="md:col-span-2 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
        >
          <option value="">All Status</option>
          <option value="unsolved">Unsolved</option>
          <option value="solved">Solved</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => {
            setPage(1);
            setSortBy(e.target.value);
          }}
          className="md:col-span-2 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
        >
          <option value="rating_asc">Sort: Lowest → Highest</option>
          <option value="rating_desc">Sort: Highest → Lowest</option>
          <option value="name_asc">Sort: Name (A → Z)</option>
        </select>

        {source === "Codeforces" ? (
          <select
            value={ratingPreset}
            onChange={(e) => {
              setPage(1);
              setRatingPreset(e.target.value);
            }}
            className="md:col-span-3 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-csi text-xs text-[var(--ink)]"
          >
            {RATING_PRESETS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        ) : (
          <label className="md:col-span-3 px-3 py-2 bg-[var(--bg)] border border-[var(--line)] font-mono-upper text-[11px] text-[var(--ink)] flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => {
                setPage(1);
                setVerifiedOnly(e.target.checked);
              }}
              className="accent-[var(--accent)]"
            />
            Verified Tests Only
          </label>
        )}
      </div>

      {/* Cards */}
      {loading ? (
        <p className="font-mono-csi text-sm text-[var(--ink-3)]">&gt; Loading {source} problems...</p>
      ) : items.length === 0 ? (
        <p className="font-mono-csi text-sm text-[var(--ink-3)]">&gt; No matching problems found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {items.map((item, idx) => {
            const shownSummary = aiSummaries[item.key] || item.summary;
            return (
              <div
                key={item.key}
                className="border border-[var(--line)] hover:border-[var(--ink)] bg-[var(--bg)] p-5 relative flex flex-col justify-between gap-4 transition-colors"
              >
                <span className="absolute top-3.5 right-3.5 font-mono-csi text-[11px] text-[var(--ink-3)]">
                  // {String((page - 1) * PAGE_SIZE + idx + 1).padStart(3, "0")}
                </span>

                <div className="space-y-2 pr-12">
                  <div className="flex flex-wrap gap-1">
                    {(item.tags?.slice(0, 3) || [item.topic]).map((t) => (
                      <span
                        key={t}
                        className="font-mono-upper text-[10px] px-1.5 py-0.5 bg-[var(--bg-subtle)] text-[var(--ink-2)]"
                      >
                        {t}
                      </span>
                    ))}
                    {item.has_verified_tests && (
                      <span className="font-mono-upper text-[10px] px-1.5 py-0.5 bg-[var(--accent-soft)] text-[var(--accent)]">
                        VERIFIED
                      </span>
                    )}
                    {item.status === "solved" && (
                      <span className="font-mono-upper text-[10px] px-1.5 py-0.5 bg-[var(--accent)] text-[var(--on-accent)]">
                        SOLVED
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-medium tracking-[-0.03em] text-[var(--ink)]">
                    {item.name}
                  </h2>

                  {shownSummary && (
                    <p className="text-xs text-[var(--ink-2)] leading-relaxed">
                      {shownSummary}
                    </p>
                  )}

                  {!item.has_verified_tests && !aiSummaries[item.key] && (
                    <button
                      type="button"
                      disabled={summarizingKey === item.key}
                      onClick={() => handleSummarize(item)}
                      className="font-mono-upper text-[10px] text-[var(--accent)] hover:underline"
                    >
                      {summarizingKey === item.key ? "SUMMARIZING..." : "✦ AI Summary"}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                  <span className="font-mono-upper text-[11px] text-[var(--ink-3)]">
                    {item.difficulty}
                  </span>
                  <div className="flex items-center gap-2">
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono-upper text-[10px] px-2 py-1 border border-[var(--line)] text-[var(--ink-2)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    >
                      {item.source} ↗
                    </a>
                    <button
                      type="button"
                      disabled={openingKey === item.key}
                      onClick={() => handleOpen(item)}
                      className="font-mono-upper text-[10px] px-2.5 py-1 bg-[var(--ink)] text-[var(--bg)] hover:bg-[var(--accent)] hover:text-[var(--on-accent)]"
                    >
                      {openingKey === item.key ? "..." : "Solve"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between border-t border-[var(--line)] pt-4 font-mono-upper text-xs">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="csi-btn-outline h-9 px-4 text-xs disabled:opacity-40"
        >
          ← Prev
        </button>
        <span className="text-[var(--ink-3)]">
          PAGE {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          className="csi-btn-outline h-9 px-4 text-xs disabled:opacity-40"
        >
          Next →
        </button>
      </div>
    </main>
  );
}

export default function LibraryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      <Navbar />
      <Suspense fallback={<div className="p-10 font-mono-csi text-sm text-[var(--ink-3)]">&gt; Loading library...</div>}>
        <LibraryContent />
      </Suspense>
    </div>
  );
}
