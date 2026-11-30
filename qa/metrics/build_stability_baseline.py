#!/usr/bin/env python3
"""Build a controlled flaky-rate baseline from repeated Playwright result files."""
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
FINGERPRINT_PATHS = (
    "backend/src",
    "frontend/src",
    "qa/tests/non-functional/accessibility/pending_playwright_cases.py",
)


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("runs", nargs="+", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--environment", required=True)
    args = parser.parse_args()
    if len(args.runs) < 2:
        parser.error("Se requieren al menos dos corridas controladas.")

    commit = git("rev-parse", "HEAD")
    baseline_runs = []
    expected_ids: set[str] | None = None
    expected_urls: tuple[str, str] | None = None
    observed: dict[str, set[str]] = {}
    run_ids: set[str] = set()
    for path in args.runs:
        source = path.resolve()
        data = json.loads(source.read_text(encoding="utf-8-sig"))
        run_id = str(data["run_id"])
        if run_id in run_ids:
            raise ValueError(f"run_id repetido: {run_id}")
        run_ids.add(run_id)
        urls = (data["web_url"], data["api_url"])
        if expected_urls is None:
            expected_urls = urls
        elif urls != expected_urls:
            raise ValueError(f"Entorno diferente en {path}")
        cases = data["cases"]
        statuses = {str(case["case_id"]): str(case["status"]) for case in cases}
        if len(statuses) != len(cases) or not statuses or set(statuses.values()) - {"p", "f"}:
            raise ValueError(f"IDs duplicados, vacíos o estados inválidos en {path}")
        if expected_ids is None:
            expected_ids = set(statuses)
        elif set(statuses) != expected_ids:
            raise ValueError(f"Los IDs no coinciden en {path}")
        for case_id, status in statuses.items():
            observed.setdefault(case_id, set()).add(status)
        baseline_runs.append({
            "run_id": run_id,
            "results_path": source.relative_to(ROOT).as_posix(),
            "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "statuses": dict(sorted(statuses.items())),
            "commit": commit,
            "environment": args.environment,
            "retry_count": 0,
            "retry_policy": "El runner ejecuta cada ID una vez, sin reintentos.",
        })

    flaky = sum(len(states) > 1 for states in observed.values())
    total = len(observed)
    payload = {
        "schema_version": "1.1",
        "measured_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "provider": "QA local",
        "environment": args.environment,
        "application_and_test_fingerprint": {path: git("rev-parse", f"HEAD:{path}") for path in FINGERPRINT_PATHS},
        "note": "Solo estos IDs y corridas con la misma versión y entorno forman el denominador; no representa todas las suites.",
        "runs": baseline_runs,
        "control": {
            "commit": commit,
            "environment": args.environment,
            "repeat_count": len(baseline_runs),
            "case_count_per_run": total,
            "retry_policy": "Sin reintentos configurados; retries por corrida: 0.",
            "comparison_rule": "Comparar solo estas corridas con el mismo fingerprint y entorno. Cambios posteriores invalidan el estimado.",
        },
        "result": {
            "cases_repeated": total,
            "cases_flaky": flaky,
            "flaky_rate_pct": round(100 * flaky / total, 2),
            "interpretation": f"{flaky}/{total} en {len(baseline_runs)} repeticiones controladas; no extrapolar a otras suites o versiones.",
        },
    }
    output = args.output.resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{flaky}/{total} casos con cambio de estado en {len(baseline_runs)} corridas: {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
