# Breadcrumb

**An AI Data Structures & Algorithms (DSA) tutor that gives hints, not answers.**

Most students paste coding problems into an AI chatbot and get a full solution in seconds—skipping the actual skill of getting stuck, thinking, and finding the way out. **Breadcrumb** takes the opposite approach: it guides students through a structured **6-level hint ladder**, one small step at a time, while adapting to their work.

---

## Key Features

- **6-Level Hint Ladder (0–5) + Hint Guard**
  - **Level 0 — Check Understanding:** Ask the student to explain the problem or what they've tried.
  - **Level 1 — Nudge:** A small guiding question pointing in the right direction.
  - **Level 2 — Concept:** Name the underlying pattern or data structure without applying it.
  - **Level 3 — Approach:** Plain-word steps, no code.
  - **Level 4 — Skeleton:** Pseudocode with blanks for the student to fill in.
  - **Level 5 — Full Solution:** Locked until the student has genuinely tried (3+ hints) and explicitly confirms.
  - Every hint passes through a **Hint Guard** (rule-based checks + Gemini verification) so it never leaks more than the current level allows.
- **6 Selectable Tutor Modes:** `Hint` (default), `Socratic` (questions only), `Dry-run`, `Concept`, `Review`, and `Exam` (silent until submit).
- **Bring Your Own DSA Sheet:** Import problems from links, CSV/Markdown tables, or `.pdf`/`.txt`/`.md` files with preview, deduplication, and order preservation.
- **On-Screen Code Workspace:** Monaco editor + sandboxed Python code runner with test-case feedback.
- **Session History & Mistake Log:** Records hints used, outcomes, editable takeaways, and categorized mistakes.

---

## Roadmap

- [x] **Phase 1 — Core Tutor (Current):** Accounts, DSA sheet importer, Monaco code editor, sandboxed Python runner, 6-level hint ladder + Hint Guard, 6 tutor modes, session history, and mistake logging.
- [ ] **Phase 2 — Paper Mode:** Live webcam page detection (OpenCV), pause/change watching, Gemini Vision handwriting reading (dry-run tables, flowcharts, pseudocode), and automated dry-run/flowchart checks.
- [ ] **Phase 3 — Personalization & Live Typing:** Mistake-pattern fine-tuning loop, live typing/AST analysis, mastery & spaced-review scheduler, and progress tracker.
- [ ] **Phase 4 — Gestures & Productivity:** MediaPipe hand gestures to summon the tutor, daily study plans, Pomodoro focus timer, goals, streaks, and reminders.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router, TypeScript, Tailwind CSS) + Monaco Editor
- **Backend:** Python 3.12 + FastAPI + SQLAlchemy (SQLite for local dev, PostgreSQL-ready)
- **AI:** Google Gemini API (`google-genai`) with safe template fallback when no API key is configured
- **Code Runner:** Isolated Python subprocess sandbox with timeout and restricted builtins

---

## Local Setup

### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
copy .env.example .env
# Optional: add your GEMINI_API_KEY in .env
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (Next.js)
```powershell
cd frontend
npm.cmd install
copy .env.local.example .env.local
npm.cmd run dev
```

Open `http://localhost:3000`.
