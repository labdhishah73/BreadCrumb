import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import cv2
import numpy as np

from app.services.gemini_client import generate_from_image

BLUR_THRESHOLD = 45.0


def _order_points(pts: np.ndarray) -> np.ndarray:
    """Orders 4 corner points as: top-left, top-right, bottom-right, bottom-left."""
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]
    rect[2] = pts[np.argmax(s)]
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]
    rect[3] = pts[np.argmax(diff)]
    return rect


def _four_point_transform(image: np.ndarray, pts: np.ndarray) -> np.ndarray:
    rect = _order_points(pts)
    (tl, tr, br, bl) = rect

    width_a = np.linalg.norm(br - bl)
    width_b = np.linalg.norm(tr - tl)
    max_width = max(int(width_a), int(width_b), 200)

    height_a = np.linalg.norm(tr - br)
    height_b = np.linalg.norm(tl - bl)
    max_height = max(int(height_a), int(height_b), 200)

    dst = np.array(
        [[0, 0], [max_width - 1, 0], [max_width - 1, max_height - 1], [0, max_height - 1]],
        dtype="float32",
    )
    matrix = cv2.getPerspectiveTransform(rect, dst)
    return cv2.warpPerspective(image, matrix, (max_width, max_height))


def _estimate_sharpness(gray: np.ndarray) -> float:
    return float(cv2.Laplacian(gray, cv2.CV_64F).var())


def detect_and_flatten_page(image_bytes: bytes) -> dict[str, Any]:
    """
    Processes a camera frame entirely in memory:
    - Finds the largest 4-sided page contour
    - Computes sharpness score (Laplacian variance)
    - Returns normalized corners (0..1) and flattened JPEG bytes (if found)
    """
    arr = np.frombuffer(image_bytes, dtype=np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame is None:
        return {
            "page_found": False,
            "corners": [],
            "sharpness": 0.0,
            "is_blurry": True,
            "tip": "Could not decode image frame. Try retaking the photo.",
            "flat_bytes": None,
        }

    h, w = frame.shape[:2]
    scale = min(1.0, 900.0 / max(h, w))
    resized = cv2.resize(frame, (int(w * scale), int(h * scale))) if scale < 1.0 else frame
    rh, rw = resized.shape[:2]

    gray = cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    edges = cv2.Canny(blurred, 50, 150)
    kernel = np.ones((3, 3), np.uint8)
    edges = cv2.dilate(edges, kernel, iterations=1)

    contours, _ = cv2.findContours(edges, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)[:8]

    page_contour = None
    min_area = 0.12 * rw * rh
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area:
            continue
        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.02 * peri, True)
        if len(approx) == 4:
            page_contour = approx.reshape(4, 2).astype("float32")
            break

    if page_contour is None:
        sharpness = _estimate_sharpness(gray)
        return {
            "page_found": False,
            "corners": [],
            "sharpness": round(sharpness, 1),
            "is_blurry": sharpness < BLUR_THRESHOLD,
            "tip": "No clear page outline found. Place the notebook flat in good light so all 4 edges are visible.",
            "flat_bytes": image_bytes,  # Still allow manual reading of the full frame
        }

    ordered = _order_points(page_contour)
    orig_pts = ordered / scale
    warped = _four_point_transform(frame, orig_pts)
    warped_gray = cv2.cvtColor(warped, cv2.COLOR_BGR2GRAY)
    sharpness = _estimate_sharpness(warped_gray)
    is_blurry = sharpness < BLUR_THRESHOLD

    ok, encoded = cv2.imencode(".jpg", warped, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
    flat_bytes = encoded.tobytes() if ok else image_bytes

    norm_corners = [[round(float(x) / rw, 4), round(float(y) / rh, 4)] for x, y in ordered]
    tip = (
        "Page looks blurry—hold steady or improve lighting."
        if is_blurry
        else "Page detected and flattened. Ready to read."
    )
    return {
        "page_found": True,
        "corners": norm_corners,
        "sharpness": round(sharpness, 1),
        "is_blurry": is_blurry,
        "tip": tip,
        "flat_bytes": flat_bytes,
    }


def read_paper_with_vision(flat_bytes: bytes, problem_name: str, problem_desc: str) -> dict[str, Any]:
    """Sends flattened page bytes to Gemini Vision and extracts structured blocks."""
    prompt = (
        f"You are reading a student's handwritten notebook page for the DSA problem '{problem_name}'.\n"
        f"Problem context:\n{problem_desc[:600]}\n\n"
        "Transcribe and structure what is written on the page into ONLY valid JSON with this schema:\n"
        "{\n"
        '  "summary": "1-2 sentence plain summary of what the student wrote",\n'
        '  "blocks": [\n'
        "    {\n"
        '      "type": "dry_run_table" | "flowchart" | "code" | "notes",\n'
        '      "confidence": "high" | "low",\n'
        '      "unclear": true | false,\n'
        '      "text": "readable transcription of this block",\n'
        '      "table_rows": [{"var": "val"}],   // only if type == dry_run_table\n'
        '      "flowchart": {                    // only if type == flowchart\n'
        '        "nodes": [{"id": "n1", "type": "start|process|decision|end", "label": "..."}],\n'
        '        "edges": [{"from": "n1", "to": "n2", "label": "yes|no|"}]\n'
        "      }\n"
        "    }\n"
        "  ]\n"
        "}\n"
        "Be honest about uncertainty: if handwriting is hard to read, set confidence='low' and unclear=true instead of guessing."
    )

    raw = generate_from_image(
        image_bytes=flat_bytes,
        mime_type="image/jpeg",
        prompt=prompt,
        system_instruction="Return strictly valid JSON. Never fabricate unreadable handwriting.",
    )
    if not raw:
        return {
            "summary": "Could not reach Gemini Vision right now (or API key is missing). You can retry or enter your dry-run table manually.",
            "blocks": [],
            "has_unclear": True,
        }

    match = re.search(r"\{.*\}", raw, re.DOTALL)
    if not match:
        return {
            "summary": raw[:400],
            "blocks": [{"type": "notes", "confidence": "low", "unclear": True, "text": raw[:800]}],
            "has_unclear": True,
        }

    try:
        data = json.loads(match.group(0))
        blocks = data.get("blocks", [])
        if not isinstance(blocks, list):
            blocks = []
        has_unclear = any(bool(b.get("unclear")) or b.get("confidence") == "low" for b in blocks)
        return {
            "summary": str(data.get("summary") or "Page read successfully."),
            "blocks": blocks,
            "has_unclear": has_unclear,
        }
    except Exception:
        return {
            "summary": "Handwriting response could not be parsed cleanly. Please retake with clearer lighting.",
            "blocks": [{"type": "notes", "confidence": "low", "unclear": True, "text": raw[:600]}],
            "has_unclear": True,
        }


TRACE_RUNNER = """
import json, sys

SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bool": bool, "dict": dict,
    "enumerate": enumerate, "float": float, "int": int, "len": len,
    "list": list, "max": max, "min": min, "range": range, "reversed": reversed,
    "set": set, "sorted": sorted, "str": str, "sum": sum, "tuple": tuple, "zip": zip,
}

code = sys.stdin.read()
trace_rows = []
tracked_vars = set(TRACKED_VARS)

def tracer(frame, event, arg):
    if event == "line" and frame.f_code.co_filename == "<student_code>":
        snap = {}
        for k, v in frame.f_locals.items():
            if not tracked_vars or k in tracked_vars:
                if isinstance(v, (int, float, str, bool, list, dict, tuple, type(None))):
                    snap[k] = repr(v)
        if snap:
            trace_rows.append({"line": frame.f_lineno, "vars": snap})
    return tracer

ns = {"__builtins__": SAFE_BUILTINS}
exec(compile(code, "<student_code>", "exec"), ns)
if "solve" not in ns:
    print(json.dumps({"error": "No solve(...) function found."}))
    sys.exit(0)

args = json.loads(ARGS_JSON)
sys.settrace(tracer)
try:
    ns["solve"](*args)
finally:
    sys.settrace(None)

print(json.dumps({"error": None, "trace": trace_rows[:50]}))
"""


def check_dry_run_table(
    student_table: list[dict[str, Any]],
    student_code: str,
    input_args: list[Any],
) -> dict[str, Any]:
    """Compares a student's paper dry-run rows against a real Python execution trace."""
    if not student_table:
        return {"ok": True, "kind": "dry_run", "message": "No dry-run rows to check yet."}
    if not student_code.strip():
        return {"ok": False, "kind": "dry_run", "message": "Add code or pseudocode in the editor so Breadcrumb can verify your dry-run trace."}

    tracked = sorted({str(k) for row in student_table for k in row.keys()})
    script = (
        f"TRACKED_VARS = {json.dumps(tracked)}\n"
        f"ARGS_JSON = {json.dumps(json.dumps(input_args))}\n"
        + TRACE_RUNNER
    )
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tmp:
        tmp.write(script)
        tmp_path = Path(tmp.name)

    try:
        proc = subprocess.run(
            [sys.executable, "-I", str(tmp_path)],
            input=student_code,
            text=True,
            capture_output=True,
            timeout=2.5,
        )
    except subprocess.TimeoutExpired:
        return {"ok": False, "kind": "dry_run", "message": "Tracing timed out. Check for an infinite loop."}
    finally:
        tmp_path.unlink(missing_ok=True)

    if proc.returncode != 0 or not proc.stdout.strip():
        return {"ok": False, "kind": "dry_run", "message": "Could not trace your code yet (check for syntax or runtime errors)."}

    try:
        payload = json.loads(proc.stdout.strip().splitlines()[-1])
    except Exception:
        return {"ok": False, "kind": "dry_run", "message": "Could not parse execution trace."}

    if payload.get("error"):
        return {"ok": False, "kind": "dry_run", "message": payload["error"]}

    trace = payload.get("trace", [])
    if not trace:
        return {"ok": False, "kind": "dry_run", "message": "No matching variable snapshots were captured during trace."}

    def _norm(val: Any) -> str:
        return re.sub(r"\s+", "", str(val).strip("'\""))

    for i, row in enumerate(student_table):
        if i >= len(trace):
            return {
                "ok": False,
                "kind": "dry_run",
                "message": f"Your table has more rows than the execution trace ({len(trace)} steps). Check your loop stop condition.",
            }
        real_vars = trace[i]["vars"]
        for var, student_val in row.items():
            if var in real_vars and _norm(student_val) != _norm(real_vars[var]):
                return {
                    "ok": False,
                    "kind": "dry_run",
                    "step": i + 1,
                    "variable": var,
                    "message": f"Look again at row {i + 1}. Check the value of `{var}` after line {trace[i]['line']} runs.",
                }

    return {"ok": True, "kind": "dry_run", "message": "Your dry-run table matches the execution trace! Want to try the next input?"}


def check_flowchart(flowchart: dict[str, Any]) -> dict[str, Any]:
    """Validates basic flowchart rules: start/end, decision yes/no exits, reachability."""
    nodes = flowchart.get("nodes", [])
    edges = flowchart.get("edges", [])
    if not nodes:
        return {"ok": False, "kind": "flowchart", "issues": ["No flowchart boxes detected yet."]}

    issues: list[str] = []
    node_map = {str(n.get("id")): n for n in nodes}
    starts = [nid for nid, n in node_map.items() if str(n.get("type", "")).lower() == "start"]
    ends = [nid for nid, n in node_map.items() if str(n.get("type", "")).lower() == "end"]

    if len(starts) != 1:
        issues.append(f"Expected 1 start box, found {len(starts)}.")
    if len(ends) < 1:
        issues.append("Every flowchart needs at least one end box.")

    outgoing: dict[str, list[dict[str, Any]]] = {nid: [] for nid in node_map}
    for e in edges:
        src = str(e.get("from", ""))
        if src in outgoing:
            outgoing[src].append(e)

    for nid, n in node_map.items():
        if str(n.get("type", "")).lower() == "decision":
            outs = outgoing.get(nid, [])
            labels = {str(e.get("label", "")).strip().lower() for e in outs}
            if len(outs) < 2 or not ({"yes", "no"}.issubset(labels) or {"true", "false"}.issubset(labels)):
                label = n.get("label") or nid
                issues.append(f"Decision box '{label}' should have two labelled exits (yes and no).")

    # Reachability from start to end
    if starts and ends:
        visited = set()
        stack = [starts[0]]
        while stack:
            curr = stack.pop()
            if curr in visited:
                continue
            visited.add(curr)
            for e in outgoing.get(curr, []):
                nxt = str(e.get("to", ""))
                if nxt in node_map:
                    stack.append(nxt)
        if not any(eid in visited for eid in ends):
            issues.append("No path from Start reaches an End box.")

    if not issues:
        return {"ok": True, "kind": "flowchart", "issues": [], "message": "Flowchart structure looks complete!"}
    return {
        "ok": False,
        "kind": "flowchart",
        "issues": issues,
        "message": issues[0],
    }
