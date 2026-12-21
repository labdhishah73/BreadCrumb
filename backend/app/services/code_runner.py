import json
import subprocess
import sys
import tempfile
from pathlib import Path

from app.schemas import RunResultOut, TestCaseResult

RUNNER_TEMPLATE = """
import json
import sys

# Restrict obviously dangerous builtins in the sandboxed script
SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bin": bin, "bool": bool,
    "chr": chr, "dict": dict, "divmod": divmod, "enumerate": enumerate,
    "filter": filter, "float": float, "frozenset": frozenset, "hex": hex,
    "int": int, "isinstance": isinstance, "len": len, "list": list,
    "map": map, "max": max, "min": min, "ord": ord, "pow": pow,
    "print": print, "range": range, "reversed": reversed, "round": round,
    "set": set, "slice": slice, "sorted": sorted, "str": str, "sum": sum,
    "tuple": tuple, "zip": zip, "Exception": Exception, "ValueError": ValueError,
    "IndexError": IndexError, "KeyError": KeyError, "TypeError": TypeError,
}

user_code = sys.stdin.read()
namespace = {"__builtins__": SAFE_BUILTINS}
exec(compile(user_code, "<student_code>", "exec"), namespace)

if "solve" not in namespace or not callable(namespace["solve"]):
    print(json.dumps({"error": "crash", "message": "Please define a function named `solve(...)`."}))
    sys.exit(0)

tests = json.loads(TESTS_JSON)
results = []
for idx, tc in enumerate(tests):
    actual = namespace["solve"](*tc["args"])
    passed = actual == tc["expected"]
    results.append({
        "index": idx,
        "input_repr": repr(tc["args"]),
        "expected_repr": repr(tc["expected"]),
        "actual_repr": repr(actual),
        "passed": passed,
    })

print(json.dumps({"error": None, "results": results}))
"""


def run_python_in_sandbox(code: str, test_cases_json: str) -> RunResultOut:
    tests = json.loads(test_cases_json or "[]")
    if not tests:
        try:
            compile(code, "<student_code>", "exec")
        except SyntaxError as exc:
            return RunResultOut(
                status="syntax",
                passed_count=0,
                total_count=0,
                error_message=f"SyntaxError on line {exc.lineno}: {exc.msg}",
                results=[],
            )
        return RunResultOut(
            status="no_tests",
            passed_count=0,
            total_count=0,
            error_message="Syntax OK, but no automated test cases are attached to this problem. Use Review mode for AI feedback.",
            results=[],
        )

    try:
        compile(code, "<student_code>", "exec")
    except SyntaxError as exc:
        return RunResultOut(
            status="syntax",
            passed_count=0,
            total_count=len(tests),
            error_message=f"SyntaxError on line {exc.lineno}: {exc.msg}",
            results=[],
        )

    script = f"TESTS_JSON = {json.dumps(test_cases_json)}\n" + RUNNER_TEMPLATE
    with tempfile.NamedTemporaryFile("w", suffix=".py", delete=False, encoding="utf-8") as tmp:
        tmp.write(script)
        tmp_path = Path(tmp.name)

    try:
        proc = subprocess.run(
            [sys.executable, "-I", str(tmp_path)],
            input=code,
            text=True,
            capture_output=True,
            timeout=2.5,
        )
    except subprocess.TimeoutExpired:
        return RunResultOut(
            status="too_slow",
            passed_count=0,
            total_count=len(tests),
            error_message="Time limit exceeded (> 2.5s). Check for infinite loops or high complexity.",
            results=[],
        )
    finally:
        tmp_path.unlink(missing_ok=True)

    if proc.returncode != 0:
        err = (proc.stderr or "Runtime error").strip().splitlines()[-1]
        return RunResultOut(
            status="crash",
            passed_count=0,
            total_count=len(tests),
            error_message=err,
            results=[],
        )

    try:
        payload = json.loads(proc.stdout.strip().splitlines()[-1])
    except Exception:
        return RunResultOut(
            status="crash",
            passed_count=0,
            total_count=len(tests),
            error_message=proc.stderr.strip() or "Failed to parse runner output.",
            results=[],
        )

    if payload.get("error"):
        return RunResultOut(
            status="crash",
            passed_count=0,
            total_count=len(tests),
            error_message=payload.get("message", "Runtime error"),
            results=[],
        )

    parsed_results = [TestCaseResult(**r) for r in payload["results"]]
    passed_count = sum(1 for r in parsed_results if r.passed)
    status = "passed" if passed_count == len(parsed_results) else "wrong_answer"
    return RunResultOut(
        status=status,
        passed_count=passed_count,
        total_count=len(parsed_results),
        results=parsed_results,
    )
