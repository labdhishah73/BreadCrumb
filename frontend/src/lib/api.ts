const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export type TutorMode = "hint" | "socratic" | "dry_run" | "review" | "concept" | "exam";

export interface User {
  id: number;
  email: string;
  name: string;
  goal: string;
  level: string;
  preferred_language: string;
}

export interface Problem {
  id: number;
  sheet_id: number | null;
  order_index: number;
  name: string;
  topic: string;
  difficulty: string;
  link: string;
  source: string;
  sheet_tag: string;
  topic_guessed: boolean;
  status: string;
  description: string;
  starter_code: string;
  has_verified_tests: boolean;
}

export interface Sheet {
  id: number;
  title: string;
  source_type: string;
  created_at: string;
  problems: Problem[];
}

export interface HintOut {
  id?: number;
  level: number;
  level_name: string;
  mode: string;
  content: string;
  guard_passed: boolean;
  requires_confirmation: boolean;
  created_at?: string;
}

export interface TestCaseResult {
  index: number;
  input_repr: string;
  expected_repr: string;
  actual_repr: string;
  passed: boolean;
}

export interface RunResult {
  status: "passed" | "syntax" | "crash" | "too_slow" | "wrong_answer" | "no_tests";
  passed_count: number;
  total_count: number;
  error_message: string;
  results: TestCaseResult[];
}

export interface MistakeRecord {
  id: number;
  category: string;
  topic: string;
  detail: string;
  recovery_level: number | null;
  created_at: string;
}

export interface PageDetectResult {
  page_found: boolean;
  corners: [number, number][];
  sharpness: number;
  is_blurry: boolean;
  tip: string;
}

export interface PaperBlock {
  type: "dry_run_table" | "flowchart" | "code" | "notes" | string;
  confidence?: "high" | "low" | string;
  unclear?: boolean;
  text?: string;
  table_rows?: Record<string, string | number>[];
  flowchart?: {
    nodes: { id: string; type: string; label?: string }[];
    edges: { from: string; to: string; label?: string }[];
  };
}

export interface PaperCheck {
  ok: boolean;
  kind: string;
  message?: string;
  issues?: string[];
  step?: number;
  variable?: string;
}

export interface PaperReading {
  id: number;
  session_id: number;
  version: number;
  summary_text: string;
  has_unclear: boolean;
  blocks: PaperBlock[];
  checks: PaperCheck[];
  created_at: string;
}

export interface CatalogItem {
  key: string;
  name: string;
  topic: string;
  tags: string[];
  rating: number | null;
  difficulty: string;
  source: string;
  sheet_tag: string;
  link: string;
  has_verified_tests: boolean;
  summary?: string;
  status?: "solved" | "unsolved";
}

export interface CatalogResponse {
  total: number;
  page: number;
  page_size: number;
  items: CatalogItem[];
  tags: string[];
}

export interface StudySession {
  id: number;
  problem_id: number;
  problem_name: string;
  problem_topic: string;
  mode: TutorMode;
  current_level: number;
  hints_used: number;
  started_at: string;
  ended_at: string | null;
  outcome: string;
  final_code: string;
  takeaway: string;
  hints: HintOut[];
  mistakes: MistakeRecord[];
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("breadcrumb_token");
}

export function setAuth(token: string, user: User) {
  localStorage.setItem("breadcrumb_token", token);
  localStorage.setItem("breadcrumb_user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("breadcrumb_token");
  localStorage.removeItem("breadcrumb_user");
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  signup: (data: { email: string; name: string; password: string; goal: string; level: string; preferred_language: string }) =>
    apiFetch<{ access_token: string; user: User }>("/api/auth/signup", { method: "POST", body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    apiFetch<{ access_token: string; user: User }>("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: () => apiFetch<User>("/api/auth/me"),

  listStarterProblems: () => apiFetch<Problem[]>("/api/problems/starter"),
  getCatalogStats: () => apiFetch<Record<string, number>>("/api/problems/stats"),
  summarizeProblem: (payload: {
    key: string;
    name: string;
    source: string;
    topic: string;
    tags: string[];
    difficulty: string;
  }) =>
    apiFetch<{ summary: string }>("/api/problems/summarize", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  searchCatalog: (params: {
    q?: string;
    source?: string;
    tag?: string;
    min_rating?: number;
    max_rating?: number;
    verified_only?: boolean;
    status?: string;
    sort?: string;
    page?: number;
    page_size?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set("q", params.q);
    if (params.source) sp.set("source", params.source);
    if (params.tag) sp.set("tag", params.tag);
    if (params.min_rating !== undefined) sp.set("min_rating", String(params.min_rating));
    if (params.max_rating !== undefined) sp.set("max_rating", String(params.max_rating));
    if (params.verified_only) sp.set("verified_only", "true");
    if (params.status) sp.set("status", params.status);
    if (params.sort) sp.set("sort", params.sort);
    sp.set("page", String(params.page || 1));
    sp.set("page_size", String(params.page_size || 24));
    return apiFetch<CatalogResponse>(`/api/problems/catalog?${sp.toString()}`);
  },
  openCatalogProblem: (item: {
    name: string;
    topic: string;
    difficulty: string;
    link: string;
    source: string;
    sheet_tag: string;
  }) =>
    apiFetch<Problem>("/api/problems/open-external", {
      method: "POST",
      body: JSON.stringify(item),
    }),
  getSuggestedProblem: () => apiFetch<Problem | null>("/api/problems/suggested"),
  getProblem: (id: number) => apiFetch<Problem>(`/api/problems/${id}`),

  listSheets: () => apiFetch<Sheet[]>("/api/sheets"),
  previewSheetText: (title: string, source: string) =>
    apiFetch<{ title: string; source_type: string; problems: Omit<Problem, "id" | "sheet_id" | "order_index" | "status" | "description" | "starter_code">[] }>(
      "/api/sheets/preview-text",
      { method: "POST", body: JSON.stringify({ title, source }) }
    ),
  previewSheetFile: (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return apiFetch<{ title: string; source_type: string; problems: Omit<Problem, "id" | "sheet_id" | "order_index" | "status" | "description" | "starter_code">[] }>(
      "/api/sheets/preview-file",
      { method: "POST", body: fd }
    );
  },
  confirmSheet: (payload: { title: string; source_type: string; problems: unknown[] }) =>
    apiFetch<Sheet>("/api/sheets/confirm", { method: "POST", body: JSON.stringify(payload) }),

  startSession: (problem_id: number, mode: TutorMode = "hint") =>
    apiFetch<StudySession>("/api/sessions", { method: "POST", body: JSON.stringify({ problem_id, mode }) }),
  runCode: (sessionId: number, code: string) =>
    apiFetch<RunResult>(`/api/sessions/${sessionId}/run`, { method: "POST", body: JSON.stringify({ code }) }),
  requestHint: (
    sessionId: number,
    payload: { code: string; mode?: TutorMode; student_message?: string; confirm_full_solution?: boolean; last_failure?: string }
  ) => apiFetch<HintOut>(`/api/sessions/${sessionId}/hint`, { method: "POST", body: JSON.stringify(payload) }),
  endSession: (sessionId: number, payload: { outcome: "solved_alone" | "solved_with_hints" | "gave_up"; final_code: string; takeaway: string }) =>
    apiFetch<StudySession>(`/api/sessions/${sessionId}/end`, { method: "POST", body: JSON.stringify(payload) }),

  listHistory: (params?: { topic?: string; outcome?: string }) => {
    const q = new URLSearchParams();
    if (params?.topic) q.set("topic", params.topic);
    if (params?.outcome) q.set("outcome", params.outcome);
    const qs = q.toString() ? `?${q.toString()}` : "";
    return apiFetch<StudySession[]>(`/api/history${qs}`);
  },
  listMistakes: () => apiFetch<MistakeRecord[]>("/api/history/mistakes"),
  updateTakeaway: (sessionId: number, takeaway: string) =>
    apiFetch<StudySession>(`/api/history/${sessionId}/takeaway`, { method: "PATCH", body: JSON.stringify({ takeaway }) }),
  deleteSession: (sessionId: number) =>
    apiFetch<{ deleted: boolean }>(`/api/history/${sessionId}`, { method: "DELETE" }),

  detectPage: (blob: Blob) => {
    const fd = new FormData();
    fd.append("file", blob, "frame.jpg");
    return apiFetch<PageDetectResult>("/api/paper/detect", { method: "POST", body: fd });
  },
  analyzePaper: (sessionId: number, blob: Blob, studentCode: string) => {
    const fd = new FormData();
    fd.append("file", blob, "page.jpg");
    fd.append("student_code", studentCode);
    return apiFetch<PaperReading>(`/api/paper/sessions/${sessionId}/analyze`, {
      method: "POST",
      body: fd,
    });
  },
  listPaperReadings: (sessionId: number) =>
    apiFetch<PaperReading[]>(`/api/paper/sessions/${sessionId}/readings`),
  deletePaperReading: (readingId: number) =>
    apiFetch<{ deleted: boolean }>(`/api/paper/readings/${readingId}`, { method: "DELETE" }),
  checkDryRun: (payload: { student_table: Record<string, string | number>[]; student_code: string; input_args: unknown[] }) =>
    apiFetch<PaperCheck>("/api/paper/check-dry-run", { method: "POST", body: JSON.stringify(payload) }),
  checkFlowchart: (payload: { nodes: unknown[]; edges: unknown[] }) =>
    apiFetch<PaperCheck>("/api/paper/check-flowchart", { method: "POST", body: JSON.stringify(payload) }),
};
