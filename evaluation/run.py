"""Small labeled synthetic regression evaluation; not evidence of real-world accuracy."""

import asyncio
import json
import time
from pathlib import Path
from agents.workflow import classify, retrieve, run

ROOT = Path(__file__).resolve().parents[1]


def evaluate():
    scenarios = json.loads((ROOT / "evaluation/scenarios.json").read_text())
    docs = json.loads((ROOT / "sample-data/knowledge.json").read_text())
    order = {
        "id": "NX-1042",
        "product": "Arc headphones",
        "status": "in transit",
        "delivery": "Synthetic delivery estimate.",
    }
    rows = []
    started = time.perf_counter()
    for scenario in scenarios:
        result = asyncio.run(run(scenario["message"], [order], docs))
        # Baseline deliberately has retrieval only: answer if any approved passage overlaps.
        baseline = "ai_resolved" if retrieve(scenario["message"], docs) else "human_queue"
        rows.append(
            {
                **scenario,
                "predicted_intent": classify(scenario["message"]),
                "actual": result.status,
                "baseline": baseline,
                "passed": result.status == scenario["outcome"],
                "baseline_passed": baseline == scenario["outcome"],
                "citations": len(result.citations),
                "latency_ms": result.latency_ms,
            }
        )
    return {
        "dataset": "Synthetic retail regression v1",
        "count": len(rows),
        "intent_accuracy": round(
            sum(r["predicted_intent"] == r["intent"] for r in rows) / len(rows) * 100, 1
        ),
        "agentic_pass_rate": round(sum(r["passed"] for r in rows) / len(rows) * 100, 1),
        "baseline_pass_rate": round(sum(r["baseline_passed"] for r in rows) / len(rows) * 100, 1),
        "duration_ms": round((time.perf_counter() - started) * 1000, 2),
        "rows": rows,
        "limitations": "12 authored regression cases, not a held-out benchmark. Deterministic rules and lexical retrieval; no live LLM, token use, or measured business impact.",
    }


if __name__ == "__main__":
    report = evaluate()
    output = ROOT / "evaluation/results.json"
    output.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({k: v for k, v in report.items() if k != "rows"}, indent=2))
