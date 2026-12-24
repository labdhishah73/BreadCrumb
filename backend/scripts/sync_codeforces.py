"""
Syncs official public problem metadata from the Codeforces API
(https://codeforces.com/api/problemset.problems).

Stores ONLY metadata (id, name, rating, tags, official URL) — never copyrighted
problem statements or hidden test suites.
"""

import json
from pathlib import Path

import httpx

OUT_PATH = Path(__file__).resolve().parent.parent / "app" / "dataset" / "codeforces_catalog.json"


def _rating_to_difficulty(rating: int | None) -> str:
    if rating is None:
        return "Unrated"
    if rating <= 1100:
        return f"Easy ({rating})"
    if rating <= 1600:
        return f"Medium ({rating})"
    return f"Hard ({rating})"


def main() -> None:
    print("Fetching official Codeforces problemset metadata...")
    resp = httpx.get("https://codeforces.com/api/problemset.problems", timeout=30.0)
    resp.raise_for_status()
    payload = resp.json()
    if payload.get("status") != "OK":
        raise RuntimeError(f"Codeforces API returned non-OK status: {payload.get('comment')}")

    problems = payload["result"]["problems"]
    catalog = []
    for p in problems:
        cid = p.get("contestId")
        idx = p.get("index")
        name = (p.get("name") or "").strip()
        if not cid or not idx or not name:
            continue
        rating = p.get("rating")
        tags = p.get("tags") or []
        catalog.append(
            {
                "id": f"cf-{cid}-{idx}",
                "name": name,
                "topic": tags[0].title() if tags else "General",
                "tags": tags,
                "rating": rating,
                "difficulty": _rating_to_difficulty(rating),
                "source": "Codeforces",
                "sheet_tag": "Codeforces Problemset",
                "link": f"https://codeforces.com/problemset/problem/{cid}/{idx}",
            }
        )

    # Sort easiest rated problems first, then newest contestId
    catalog.sort(key=lambda x: (x["rating"] is None, x["rating"] or 9999, x["name"]))
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
    print(f"Saved {len(catalog)} Codeforces problems to {OUT_PATH}")


if __name__ == "__main__":
    main()
