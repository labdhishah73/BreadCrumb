"""
Syncs official public AtCoder problem metadata from the community Kenkoooo API
(https://kenkoooo.com/atcoder/resources/problems.json).

Stores ONLY metadata (id, name, contest_id, official URL) — never copyrighted
problem statements or hidden test suites.
"""

import json
from pathlib import Path

import httpx

OUT_PATH = Path(__file__).resolve().parent.parent / "app" / "dataset" / "atcoder_catalog.json"


def _difficulty_from_index(problem_index: str) -> str:
    idx = (problem_index or "").upper()
    if idx in ("A", "B"):
        return "Easy"
    if idx in ("C", "D"):
        return "Medium"
    return "Hard"


def main() -> None:
    print("Fetching AtCoder problem metadata...")
    resp = httpx.get("https://kenkoooo.com/atcoder/resources/problems.json", timeout=30.0)
    resp.raise_for_status()
    rows = resp.json()

    catalog = []
    for p in rows:
        pid = p.get("id")
        cid = p.get("contest_id")
        name = (p.get("name") or "").strip()
        pidx = (p.get("problem_index") or "").strip()
        if not pid or not cid or not name:
            continue
        # Focus on Beginner/Regular/Grand contests for clean DSA relevance
        if not (cid.startswith("abc") or cid.startswith("arc") or cid.startswith("agc")):
            continue
        contest_type = "Beginner" if cid.startswith("abc") else ("Regular" if cid.startswith("arc") else "Grand")
        catalog.append(
            {
                "id": f"ac-{pid}",
                "name": name,
                "topic": f"AtCoder {contest_type}",
                "tags": [cid[:3], f"task-{pidx.lower()}" if pidx else "general"],
                "rating": None,
                "difficulty": f"{_difficulty_from_index(pidx)} ({pidx})" if pidx else _difficulty_from_index(pidx),
                "source": "AtCoder",
                "sheet_tag": f"AtCoder {contest_type}",
                "link": f"https://atcoder.jp/contests/{cid}/tasks/{pid}",
            }
        )

    # Sort ABC first, then A->B->C
    order = {"AtCoder Beginner": 0, "AtCoder Regular": 1, "AtCoder Grand": 2}
    catalog.sort(key=lambda x: (order.get(x["topic"], 9), x["difficulty"], x["name"]))
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {len(catalog)} AtCoder problems to {OUT_PATH}")


if __name__ == "__main__":
    main()
