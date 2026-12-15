#!/usr/bin/env python3
"""
Decoupled RAGAS Evaluation Runner for Car User Manual Assistant.

Executes a real, reproducible RAGAS evaluation campaign against the live Spring Boot
RAG pipeline (`POST /api/evaluation/rag-probe`) with incremental probe & metric
checkpointing, official RAGAS 0.2.15 scoring, JSON + CSV + Markdown reporting,
and PostgreSQL persistence for the web dashboard.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import requests
from dotenv import load_dotenv
from langchain_ollama import ChatOllama, OllamaEmbeddings
from langchain_openai import ChatOpenAI, OpenAIEmbeddings
from ragas import EvaluationDataset, SingleTurnSample, evaluate
from ragas.embeddings import LangchainEmbeddingsWrapper
from ragas.llms import LangchainLLMWrapper
from ragas.metrics import (
    Faithfulness,
    LLMContextPrecisionWithReference,
    LLMContextRecall,
    ResponseRelevancy,
)
from ragas.run_config import RunConfig

BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
DEFAULT_DATASET_PATH = BASE_DIR / "ragas_benchmark_dataset.json"
REPORTS_DIR = BASE_DIR / "reports"
PROBES_CACHE_PATH = REPORTS_DIR / "probes_cache.json"
SCORES_CHECKPOINT_PATH = REPORTS_DIR / "ragas_checkpoint.json"

# Safety-first automotive RAGAS weighting (sums to 1.00)
METRIC_WEIGHTS: dict[str, float] = {
    "faithfulness": 0.30,
    "context_recall": 0.25,
    "context_precision": 0.25,
    "answer_relevancy": 0.20,
}

GLOBAL_SCORE_FORMULA = (
    "0.30×Faithfulness + 0.25×ContextRecall + 0.25×ContextPrecision + 0.20×AnswerRelevancy"
)


def load_env() -> None:
    root_env = PROJECT_ROOT / ".env"
    if root_env.exists():
        load_dotenv(root_env, override=False)
    local_env = BASE_DIR / ".env"
    if local_env.exists():
        load_dotenv(local_env, override=True)


def safe_float(value: Any) -> float | None:
    if value is None:
        return None
    try:
        f = float(value)
        if math.isnan(f) or math.isinf(f):
            return None
        return round(max(0.0, min(1.0, f)), 4)
    except (TypeError, ValueError):
        return None


def mean_valid(values: list[float | None]) -> float | None:
    valid = [v for v in values if v is not None]
    if not valid:
        return None
    return round(sum(valid) / len(valid), 4)


def compute_weighted_global_score(scores: dict[str, float | None]) -> float | None:
    weighted_sum = 0.0
    total_weight = 0.0
    for key, weight in METRIC_WEIGHTS.items():
        val = scores.get(key)
        if val is not None:
            weighted_sum += val * weight
            total_weight += weight
    if total_weight == 0:
        return None
    return round(weighted_sum / total_weight, 4)


def build_judge_models(
    provider: str,
    judge_model: str | None,
    embedding_model: str | None,
) -> tuple[LangchainLLMWrapper, LangchainEmbeddingsWrapper, str, str]:
    provider_norm = provider.strip().lower()
    ollama_base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

    if provider_norm == "gemini":
        api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if not api_key:
            raise ValueError(
                "GEMINI_API_KEY (or GOOGLE_API_KEY) must be set to use --judge-provider gemini."
            )
        chat_name = judge_model or os.getenv("GEMINI_JUDGE_MODEL", "gemini-3.5-flash-lite")
        embed_name = embedding_model or os.getenv("OLLAMA_EMBEDDING_MODEL", "nomic-embed-text")
        llm = ChatOpenAI(
            model=chat_name,
            api_key=api_key,
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
            temperature=0.0,
        )
        embeddings = OllamaEmbeddings(model=embed_name, base_url=ollama_base_url)
        return (
            LangchainLLMWrapper(llm),
            LangchainEmbeddingsWrapper(embeddings),
            f"gemini/{chat_name}",
            f"ollama/{embed_name}",
        )

    if provider_norm == "openai":
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key or api_key.startswith("sk-replace"):
            raise ValueError("A valid OPENAI_API_KEY must be set to use --judge-provider openai.")
        chat_name = judge_model or os.getenv("OPENAI_CHAT_MODEL", "gpt-4o-mini")
        embed_name = embedding_model or os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small")
        llm = ChatOpenAI(model=chat_name, api_key=api_key, temperature=0.0)
        embeddings = OpenAIEmbeddings(model=embed_name, api_key=api_key)
        return (
            LangchainLLMWrapper(llm),
            LangchainEmbeddingsWrapper(embeddings),
            f"openai/{chat_name}",
            f"openai/{embed_name}",
        )

    # Local Ollama judge: strict JSON grammar + repeat_penalty prevents OutputParserException & loops
    chat_name = (
        judge_model
        or os.getenv("RAGAS_OLLAMA_JUDGE_MODEL")
        or os.getenv("OLLAMA_CHAT_MODEL", "llama3.2:3b")
    )
    embed_name = embedding_model or os.getenv("OLLAMA_EMBEDDING_MODEL", "nomic-embed-text")
    ollama_kwargs: dict[str, Any] = {
        "model": chat_name,
        "base_url": ollama_base_url,
        "format": "json",
        "temperature": 0.0,
        "repeat_penalty": 1.1,
        "num_ctx": 6144,
        "num_predict": 640,
    }
    if "qwen3" in chat_name.lower():
        ollama_kwargs["reasoning"] = False
    llm = ChatOllama(**ollama_kwargs)
    embeddings = OllamaEmbeddings(model=embed_name, base_url=ollama_base_url)
    return (
        LangchainLLMWrapper(llm),
        LangchainEmbeddingsWrapper(embeddings),
        f"ollama/{chat_name}",
        f"ollama/{embed_name}",
    )


def fetch_vehicles(backend_url: str) -> list[dict[str, Any]]:
    resp = requests.get(f"{backend_url}/vehicles", timeout=15)
    resp.raise_for_status()
    return resp.json()


def match_vehicle(vehicles: list[dict[str, Any]], spec: dict[str, Any]) -> dict[str, Any] | None:
    target_brand = str(spec.get("brand", "")).strip().lower()
    target_model = str(spec.get("model", "")).strip().lower()
    target_year = int(spec.get("year", 0))
    for v in vehicles:
        if (
            str(v.get("brand", "")).strip().lower() == target_brand
            and str(v.get("model", "")).strip().lower() == target_model
            and int(v.get("year", 0)) == target_year
        ):
            return v
    return None


def probe_backend_rag(backend_url: str, vehicle_id: int, question: str) -> dict[str, Any]:
    resp = requests.post(
        f"{backend_url}/evaluation/rag-probe",
        json={"vehicleId": vehicle_id, "question": question},
        timeout=300,
    )
    resp.raise_for_status()
    return resp.json()


def extract_row_score(row: dict[str, Any], candidates: list[str]) -> float | None:
    for col in candidates:
        if col in row:
            return safe_float(row[col])
    return None


def compute_difficulty_breakdown(samples_report: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    groups: dict[str, list[dict[str, Any]]] = {}
    for s in samples_report:
        diff = s.get("difficulty", "unknown")
        groups.setdefault(diff, []).append(s)

    breakdown: dict[str, dict[str, Any]] = {}
    for diff, items in groups.items():
        agg = {
            "count": len(items),
            "faithfulness": mean_valid([x["metrics"]["faithfulness"] for x in items]),
            "answer_relevancy": mean_valid([x["metrics"]["answer_relevancy"] for x in items]),
            "context_precision": mean_valid([x["metrics"]["context_precision"] for x in items]),
            "context_recall": mean_valid([x["metrics"]["context_recall"] for x in items]),
        }
        agg["overall_score"] = compute_weighted_global_score(agg)
        breakdown[diff] = agg
    return breakdown


def interpret_metrics(
    scores: dict[str, float | None],
    samples_report: list[dict[str, Any]],
) -> tuple[dict[str, str], list[dict[str, str]], str]:
    interpretations: dict[str, str] = {}
    weak_points: list[dict[str, str]] = []

    def band(val: float | None) -> str:
        if val is None:
            return "Indisponible"
        if val >= 0.80:
            return "Solide"
        if val >= 0.60:
            return "Modéré (à optimiser)"
        return "Faible (prioritaire)"

    f_val = scores.get("faithfulness")
    ar_val = scores.get("answer_relevancy")
    cp_val = scores.get("context_precision")
    cr_val = scores.get("context_recall")

    interpretations["faithfulness"] = (
        f"Niveau {band(f_val)} : mesure si chaque affirmation de la réponse est strictement soutenue par les passages du manuel récupérés."
    )
    interpretations["answer_relevancy"] = (
        f"Niveau {band(ar_val)} : mesure l'adéquation directe entre la question posée et la réponse générée par le LLM."
    )
    interpretations["context_precision"] = (
        f"Niveau {band(cp_val)} : évalue la proportion et le rang des passages véritablement pertinents dans le Top-K ChromaDB."
    )
    interpretations["context_recall"] = (
        f"Niveau {band(cr_val)} : vérifie si l'ensemble des faits clés de la référence ont bien été retrouvés dans ChromaDB."
    )

    if f_val is not None and f_val < 0.80:
        weak_points.append(
            {
                "metric": "Faithfulness",
                "severity": "HIGH" if f_val < 0.60 else "MEDIUM",
                "issue": f"Score de fidélité à {f_val * 100:.1f}% : certaines formulations dépassent ou résument approximativement les extraits récupérés.",
                "recommendation": "Renforcer les contraintes anti-extrapolation dans le prompt système, maintenir une température ≤ 0.1 ou passer à un modèle générateur plus grand.",
            }
        )
    if cr_val is not None and cr_val < 0.80:
        weak_points.append(
            {
                "metric": "Context Recall",
                "severity": "HIGH" if cr_val < 0.60 else "MEDIUM",
                "issue": f"Rappel documentaire à {cr_val * 100:.1f}% : des faits présents dans la vérité terrain manquent dans les extraits Top-K (actuellement Top-K=3).",
                "recommendation": "Augmenter RAG_TOP_K (ex. de 3 à 5 ou 6), utiliser une recherche hybride (BM25 + vectorielle) pour les questions multi-sections et affiner RAG_CHUNK_OVERLAP.",
            }
        )
    if cp_val is not None and cp_val < 0.80:
        weak_points.append(
            {
                "metric": "Context Precision",
                "severity": "HIGH" if cp_val < 0.60 else "MEDIUM",
                "issue": f"Précision documentaire à {cp_val * 100:.1f}% : des passages peu utiles remontent dans les premiers rangs.",
                "recommendation": "Ajouter un reranker cross-encoder après ChromaDB, nettoyer les en-têtes/pieds de page répétitifs lors de l'extraction PDF et ajuster RAG_SIMILARITY_THRESHOLD.",
            }
        )
    if ar_val is not None and ar_val < 0.80:
        weak_points.append(
            {
                "metric": "Answer Relevancy",
                "severity": "HIGH" if ar_val < 0.60 else "MEDIUM",
                "issue": f"Pertinence des réponses à {ar_val * 100:.1f}% : certaines réponses sont trop verbeuses, formatées avec du texte boilerplate ou répondent partiellement aux questions composées.",
                "recommendation": "Alléger le format de sortie de la section **Answer:** pour qu'elle réponde directement à chaque sous-question avant les détails et citations.",
            }
        )

    scored_samples = []
    for s in samples_report:
        m = s.get("metrics", {})
        vals = [v for v in m.values() if isinstance(v, (int, float))]
        if vals:
            scored_samples.append((sum(vals) / len(vals), s))
    if scored_samples:
        scored_samples.sort(key=lambda pair: pair[0])
        for avg, worst in scored_samples[:3]:
            if avg < 0.75:
                weak_points.append(
                    {
                        "metric": f"Question {worst['id']} ({worst.get('difficulty', 'n/a')})",
                        "severity": "HIGH" if avg < 0.55 else "MEDIUM",
                        "issue": f"Moyenne basse ({avg * 100:.1f}%) sur : « {worst['question']} ».",
                        "recommendation": "Vérifier les pages attendues vs les passages réellement récupérés par ChromaDB et inspecter le découpage des tableaux/sections.",
                    }
                )

    overall = compute_weighted_global_score(scores)
    overall_pct = f"{overall * 100:.1f}%" if overall is not None else "N/A"
    summary = (
        f"Campagne RAGAS exécutée sur {len(samples_report)} question(s) métier avec un score global pondéré de {overall_pct}. "
        f"Faithfulness={scores['faithfulness']}, Answer Relevancy={scores['answer_relevancy']}, "
        f"Context Precision={scores['context_precision']}, Context Recall={scores['context_recall']}."
    )
    return interpretations, weak_points, summary


def write_csv_report(csv_path: Path, samples_report: list[dict[str, Any]]) -> None:
    fieldnames = [
        "id",
        "difficulty",
        "category",
        "vehicle",
        "question",
        "grounded",
        "latency_ms",
        "retrieved_context_count",
        "retrieved_pages",
        "expected_pages",
        "faithfulness",
        "answer_relevancy",
        "context_precision",
        "context_recall",
        "sample_weighted_score",
        "answer",
        "reference",
    ]
    with csv_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for s in samples_report:
            m = s["metrics"]
            retrieved_pages = [
                str(src.get("pageNumber"))
                for src in (s.get("sources") or [])
                if src.get("pageNumber") is not None
            ]
            writer.writerow(
                {
                    "id": s["id"],
                    "difficulty": s.get("difficulty", ""),
                    "category": s.get("category", ""),
                    "vehicle": s["vehicle"],
                    "question": s["question"],
                    "grounded": s["grounded"],
                    "latency_ms": s.get("latency_ms", ""),
                    "retrieved_context_count": len(s.get("retrieved_contexts") or []),
                    "retrieved_pages": ",".join(retrieved_pages),
                    "expected_pages": ",".join(str(p) for p in (s.get("expected_pages") or [])),
                    "faithfulness": "" if m["faithfulness"] is None else m["faithfulness"],
                    "answer_relevancy": "" if m["answer_relevancy"] is None else m["answer_relevancy"],
                    "context_precision": "" if m["context_precision"] is None else m["context_precision"],
                    "context_recall": "" if m["context_recall"] is None else m["context_recall"],
                    "sample_weighted_score": (
                        ""
                        if compute_weighted_global_score(m) is None
                        else compute_weighted_global_score(m)
                    ),
                    "answer": s["answer"],
                    "reference": s["reference"],
                }
            )


def build_markdown_report(report: dict[str, Any]) -> str:
    scores = report["aggregate_metrics"]

    def pct(v: float | None) -> str:
        return f"{v * 100:.1f}%" if v is not None else "N/A"

    lines = [
        "# Rapport d'Évaluation RAGAS — Car User Manual Assistant",
        "",
        f"- **Date (UTC)** : {report['generated_at']}",
        f"- **Backend évalué** : `{report['backend_url']}`",
        f"- **Juge RAGAS** : `{report['judge_llm']}` (embeddings : `{report['judge_embeddings']}`)",
        f"- **Questions évaluées** : {report['evaluated_samples']} / {report['total_dataset_samples']}",
        "",
        "## 1. Scores globaux RAGAS",
        "",
        "| Métrique RAGAS | Score obtenu | Interprétation |",
        "| :--- | :---: | :--- |",
        f"| **Faithfulness** | **{pct(scores['faithfulness'])}** | {report['interpretations'].get('faithfulness', '')} |",
        f"| **Answer Relevancy** | **{pct(scores['answer_relevancy'])}** | {report['interpretations'].get('answer_relevancy', '')} |",
        f"| **Context Precision** | **{pct(scores['context_precision'])}** | {report['interpretations'].get('context_precision', '')} |",
        f"| **Context Recall** | **{pct(scores['context_recall'])}** | {report['interpretations'].get('context_recall', '')} |",
        f"| **Score Global Pondéré** | **{pct(report['overall_score'])}** | `{report['global_score_formula']}` |",
        "",
        "## 2. Performance par niveau de complexité",
        "",
        "| Difficulté | Nb Q | Faithfulness | Answer Rel. | Context Prec. | Context Rec. | Score Global |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: |",
    ]
    for diff, stats in (report.get("difficulty_breakdown") or {}).items():
        lines.append(
            f"| {diff} | {stats['count']} | {pct(stats['faithfulness'])} | {pct(stats['answer_relevancy'])} | "
            f"{pct(stats['context_precision'])} | {pct(stats['context_recall'])} | {pct(stats['overall_score'])} |"
        )

    lines.extend(["", "## 3. Points faibles & Recommandations", ""])
    if not report["weak_points"]:
        lines.append("- Aucun point faible majeur détecté sur cet échantillon.")
    else:
        for wp in report["weak_points"]:
            lines.append(
                f"- **[{wp['severity']}] {wp['metric']}** : {wp['issue']} *Recommandation :* {wp['recommendation']}"
            )

    lines.extend(["", "## 4. Résultats détaillés question par question", ""])
    lines.append("| ID | Diff. | Pages (récup./att.) | Faithfulness | Answer Rel. | Context Prec. | Context Rec. | Latence |")
    lines.append("| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |")
    for s in report["samples"]:
        m = s["metrics"]
        ret_p = ",".join(
            str(src.get("pageNumber")) for src in (s.get("sources") or []) if src.get("pageNumber") is not None
        ) or "-"
        exp_p = ",".join(str(p) for p in (s.get("expected_pages") or [])) or "-"
        lines.append(
            f"| {s['id']} | {s.get('difficulty','-')} | {ret_p} / {exp_p} | {pct(m['faithfulness'])} | "
            f"{pct(m['answer_relevancy'])} | {pct(m['context_precision'])} | {pct(m['context_recall'])} | {s['latency_ms']} ms |"
        )
    lines.append("")
    return "\n".join(lines)


def publish_report_to_backend(
    backend_url: str,
    report: dict[str, Any],
    run_id: int | None,
    vehicle_filter_id: int | None,
) -> dict[str, Any]:
    scores = report["aggregate_metrics"]
    payload = {
        "existingRunId": run_id,
        "mode": "BENCHMARK",
        "chatModel": report["judge_llm"],
        "embeddingModel": report["judge_embeddings"],
        "vehicleFilterId": vehicle_filter_id,
        "totalSamples": report["total_dataset_samples"],
        "evaluatedSamples": report["evaluated_samples"],
        "faithfulness": scores["faithfulness"],
        "answerRelevancy": scores["answer_relevancy"],
        "contextPrecision": scores["context_precision"],
        "contextRecall": scores["context_recall"],
        "overallScore": report["overall_score"],
        "resultsJson": json.dumps(report, ensure_ascii=False),
    }
    resp = requests.post(f"{backend_url}/evaluation/runs/import", json=payload, timeout=30)
    resp.raise_for_status()
    return resp.json()


def load_json_dict(path: Path) -> dict[str, Any]:
    if path.exists():
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return data
        except Exception:
            pass
    return {}


def main() -> int:
    load_env()

    parser = argparse.ArgumentParser(description="Run official RAGAS evaluation against Spring Boot RAG backend.")
    parser.add_argument("--backend-url", default=os.getenv("EVAL_BACKEND_URL", "http://localhost:8080/api"))
    parser.add_argument("--dataset", default=str(DEFAULT_DATASET_PATH))
    parser.add_argument("--vehicle-id", type=int, default=None)
    parser.add_argument("--max-samples", type=int, default=None)
    parser.add_argument("--judge-provider", choices=["ollama", "gemini", "openai"], default=os.getenv("RAGAS_JUDGE_PROVIDER", "ollama"))
    parser.add_argument("--judge-model", default=None)
    parser.add_argument("--embedding-model", default=None)
    parser.add_argument("--run-id", type=int, default=None)
    parser.add_argument("--publish-to-backend", action="store_true")
    parser.add_argument("--max-context-chars", type=int, default=900, help="Per-passage char limit for CPU local judges (0 = unlimited).")
    parser.add_argument("--resume", action="store_true", help="Reuse cached probes and per-sample RAGAS checkpoints.")
    parser.add_argument("--probes-only", action="store_true", help="Only execute and cache Spring Boot RAG probes.")
    parser.add_argument(
        "--offline-cache",
        action="store_true",
        help="Score directly from cached probes_cache.json without querying the live backend.",
    )
    args = parser.parse_args()

    backend_url = args.backend_url.rstrip("/")
    dataset_path = Path(args.dataset)
    if not dataset_path.exists():
        print(f"[ERROR] Dataset not found: {dataset_path}", file=sys.stderr)
        return 1

    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    raw_items: list[dict[str, Any]] = json.loads(dataset_path.read_text(encoding="utf-8"))

    probes_cache = load_json_dict(PROBES_CACHE_PATH) if (args.resume or args.offline_cache) else {}
    probed_records: list[dict[str, Any]] = []
    skipped_unindexed: list[dict[str, Any]] = []

    if args.offline_cache:
        print(f"[RAGAS] Phase 1 — Loading cached real RAG probes from {PROBES_CACHE_PATH}...", flush=True)
        for item in raw_items:
            qid = item["id"]
            if qid in probes_cache:
                probed_records.append(probes_cache[qid])
        if args.max_samples is not None and args.max_samples > 0:
            probed_records = probed_records[: args.max_samples]
        if not probed_records:
            print("[ERROR] No cached probes found in probes_cache.json.", file=sys.stderr)
            return 1
        print(f"[RAGAS] Loaded {len(probed_records)} cached real RAG probe(s).", flush=True)
    else:
        vehicles = fetch_vehicles(backend_url)
        selected_items: list[tuple[dict[str, Any], dict[str, Any]]] = []

        for item in raw_items:
            matched = match_vehicle(vehicles, item["vehicle"])
            if not matched:
                skipped_unindexed.append({"id": item["id"], "vehicle": str(item["vehicle"]), "reason": "Vehicle not in catalog"})
                continue
            if args.vehicle_id is not None and int(matched["id"]) != args.vehicle_id:
                continue
            if int(matched.get("indexedManuals", 0)) <= 0:
                skipped_unindexed.append({"id": item["id"], "vehicle": f"{matched['brand']} {matched['model']}", "reason": "Manual PENDING"})
                continue
            selected_items.append((item, matched))

        if args.max_samples is not None and args.max_samples > 0:
            selected_items = selected_items[: args.max_samples]

        if not selected_items:
            print("[ERROR] No benchmark questions matched an indexed vehicle in ChromaDB.", file=sys.stderr)
            return 1

        # PHASE 1: Probe real Spring Boot RAG pipeline (with incremental cache)
        print(f"[RAGAS] Phase 1 — Probing live Spring Boot RAG pipeline on {len(selected_items)} question(s)...", flush=True)
        for idx, (item, vehicle) in enumerate(selected_items, start=1):
            qid = item["id"]
            if qid in probes_cache and probes_cache[qid].get("question") == item["question"]:
                rec = probes_cache[qid]
                print(f"  [{idx}/{len(selected_items)}] {qid} (cached) grounded={rec['grounded']} contexts={len(rec['retrieved_contexts'])}", flush=True)
                probed_records.append(rec)
                continue

            print(f"  [{idx}/{len(selected_items)}] {qid} ({item.get('difficulty','?')}) -> {item['question']}", flush=True)
            probe = probe_backend_rag(backend_url, int(vehicle["id"]), item["question"])
            contexts = probe.get("retrievedContexts") or []
            answer = probe.get("answer") or ""
            rec = {
                "id": qid,
                "difficulty": item.get("difficulty", "general"),
                "category": item.get("category", "general"),
                "vehicle": probe.get("vehicleDisplayName") or f"{vehicle['brand']} {vehicle['model']} ({vehicle['year']})",
                "question": item["question"],
                "reference": item["reference"],
                "expected_pages": item.get("expected_pages", []),
                "answer": answer,
                "grounded": bool(probe.get("grounded")),
                "latency_ms": probe.get("latencyMs"),
                "retrieved_contexts": contexts,
                "sources": probe.get("sources") or [],
            }
            print(f"      grounded={rec['grounded']} | contexts={len(contexts)} | latency={rec['latency_ms']}ms", flush=True)
            probed_records.append(rec)
            probes_cache[qid] = rec
            PROBES_CACHE_PATH.write_text(json.dumps(probes_cache, indent=2, ensure_ascii=False), encoding="utf-8")

    if args.probes_only:
        print(f"[RAGAS] Probes saved to {PROBES_CACHE_PATH}. Exiting (--probes-only).", flush=True)
        return 0

    # PHASE 2: Official RAGAS 0.2.15 scoring (sample-by-sample checkpointing for zero data loss)
    print(f"[RAGAS] Phase 2 — Initializing RAGAS 0.2.15 judge ({args.judge_provider})...", flush=True)
    evaluator_llm, evaluator_embeddings, judge_llm_label, judge_embed_label = build_judge_models(
        args.judge_provider, args.judge_model, args.embedding_model
    )

    strictness = 1 if args.judge_provider == "ollama" else 2
    metric_registry = {
        "faithfulness": (Faithfulness(llm=evaluator_llm), ["faithfulness"]),
        "answer_relevancy": (
            ResponseRelevancy(llm=evaluator_llm, embeddings=evaluator_embeddings, strictness=strictness),
            ["answer_relevancy", "response_relevancy"],
        ),
        "context_precision": (
            LLMContextPrecisionWithReference(llm=evaluator_llm),
            ["llm_context_precision_with_reference", "context_precision"],
        ),
        "context_recall": (LLMContextRecall(llm=evaluator_llm), ["context_recall"]),
    }
    run_config = RunConfig(
        timeout=900 if args.judge_provider == "ollama" else 180,
        max_retries=0 if args.judge_provider == "ollama" else 3,
        max_wait=25,
        max_workers=1 if args.judge_provider == "ollama" else 2,
    )

    scores_checkpoint = load_json_dict(SCORES_CHECKPOINT_PATH) if args.resume else {}
    samples_report: list[dict[str, Any]] = []

    for idx, rec in enumerate(probed_records, start=1):
        qid = rec["id"]
        m_scores: dict[str, float | None] = dict(
            scores_checkpoint.get(qid)
            or {
                "faithfulness": None,
                "answer_relevancy": None,
                "context_precision": None,
                "context_recall": None,
            }
        )
        missing_keys = [k for k in metric_registry if m_scores.get(k) is None]

        if not missing_keys:
            print(f"  [RAGAS {idx}/{len(probed_records)}] {qid} (checkpoint) {m_scores}", flush=True)
            samples_report.append({**rec, "metrics": m_scores})
            continue

        judge_contexts = rec["retrieved_contexts"] if rec["retrieved_contexts"] else ["No relevant context retrieved."]
        if args.judge_provider == "ollama" and args.max_context_chars > 0:
            judge_contexts = [c[: args.max_context_chars] for c in judge_contexts]

        sample = SingleTurnSample(
            user_input=rec["question"],
            response=rec["answer"],
            retrieved_contexts=judge_contexts,
            reference=rec["reference"],
        )
        print(
            f"  [RAGAS {idx}/{len(probed_records)}] Scoring {qid} ({rec['difficulty']}) "
            f"metrics={missing_keys}...",
            flush=True,
        )
        active_metrics = [metric_registry[k][0] for k in missing_keys]
        res = evaluate(
            dataset=EvaluationDataset(samples=[sample]),
            metrics=active_metrics,
            llm=evaluator_llm,
            embeddings=evaluator_embeddings,
            run_config=run_config,
            raise_exceptions=False,
            show_progress=False,
        )
        row = res.to_pandas().to_dict(orient="records")[0]
        for k in missing_keys:
            val = extract_row_score(row, metric_registry[k][1])
            if val is not None:
                m_scores[k] = val

        # Single targeted retry for any metric that returned None due to local LLM parser hiccup
        still_missing = [k for k in metric_registry if m_scores.get(k) is None]
        if still_missing:
            print(f"      Retrying missing metric(s) {still_missing} for {qid}...", flush=True)
            retry_metrics = [metric_registry[k][0] for k in still_missing]
            retry_res = evaluate(
                dataset=EvaluationDataset(samples=[sample]),
                metrics=retry_metrics,
                llm=evaluator_llm,
                embeddings=evaluator_embeddings,
                run_config=run_config,
                raise_exceptions=False,
                show_progress=False,
            )
            retry_row = retry_res.to_pandas().to_dict(orient="records")[0]
            for k in still_missing:
                val = extract_row_score(retry_row, metric_registry[k][1])
                if val is not None:
                    m_scores[k] = val

        print(
            f"      F={m_scores['faithfulness']} | AR={m_scores['answer_relevancy']} | "
            f"CP={m_scores['context_precision']} | CR={m_scores['context_recall']}",
            flush=True,
        )
        scores_checkpoint[qid] = m_scores
        SCORES_CHECKPOINT_PATH.write_text(json.dumps(scores_checkpoint, indent=2, ensure_ascii=False), encoding="utf-8")
        samples_report.append({**rec, "metrics": m_scores})

    aggregate_metrics = {
        "faithfulness": mean_valid([s["metrics"]["faithfulness"] for s in samples_report]),
        "answer_relevancy": mean_valid([s["metrics"]["answer_relevancy"] for s in samples_report]),
        "context_precision": mean_valid([s["metrics"]["context_precision"] for s in samples_report]),
        "context_recall": mean_valid([s["metrics"]["context_recall"] for s in samples_report]),
    }
    overall_score = compute_weighted_global_score(aggregate_metrics)
    difficulty_breakdown = compute_difficulty_breakdown(samples_report)
    interpretations, weak_points, summary = interpret_metrics(aggregate_metrics, samples_report)

    now_iso = datetime.now(timezone.utc).isoformat()
    report: dict[str, Any] = {
        "generated_at": now_iso,
        "backend_url": backend_url,
        "judge_llm": judge_llm_label,
        "judge_embeddings": judge_embed_label,
        "total_dataset_samples": len(raw_items),
        "evaluated_samples": len(samples_report),
        "skipped_unindexed": skipped_unindexed,
        "aggregate_metrics": aggregate_metrics,
        "overall_score": overall_score,
        "global_score_weights": METRIC_WEIGHTS,
        "global_score_formula": GLOBAL_SCORE_FORMULA,
        "difficulty_breakdown": difficulty_breakdown,
        "interpretations": interpretations,
        "weak_points": weak_points,
        "summary": summary,
        "samples": samples_report,
    }

    ts_slug = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    json_ts_path = REPORTS_DIR / f"ragas_report_{ts_slug}.json"
    json_latest_path = REPORTS_DIR / "ragas_report_latest.json"
    csv_ts_path = REPORTS_DIR / f"ragas_report_{ts_slug}.csv"
    csv_latest_path = REPORTS_DIR / "ragas_report_latest.csv"
    md_latest_path = REPORTS_DIR / "ragas_report_latest.md"

    json_text = json.dumps(report, indent=2, ensure_ascii=False)
    json_ts_path.write_text(json_text, encoding="utf-8")
    json_latest_path.write_text(json_text, encoding="utf-8")
    write_csv_report(csv_ts_path, samples_report)
    write_csv_report(csv_latest_path, samples_report)
    md_latest_path.write_text(build_markdown_report(report), encoding="utf-8")

    print("\n" + "=" * 72)
    print(f"RAGAS EVALUATION COMPLETE ({len(samples_report)} questions)")
    print("=" * 72)
    print(f"Faithfulness       : {aggregate_metrics['faithfulness']}")
    print(f"Answer Relevancy   : {aggregate_metrics['answer_relevancy']}")
    print(f"Context Precision  : {aggregate_metrics['context_precision']}")
    print(f"Context Recall     : {aggregate_metrics['context_recall']}")
    print(f"Overall Weighted   : {overall_score}  ({GLOBAL_SCORE_FORMULA})")
    print(f"JSON Report        : {json_latest_path}")
    print(f"CSV Report         : {csv_latest_path}")
    print(f"Markdown Report    : {md_latest_path}")
    print("=" * 72, flush=True)

    if args.publish_to_backend:
        persisted = publish_report_to_backend(backend_url, report, args.run_id, args.vehicle_id)
        print(f"[RAGAS] Published evaluation run #{persisted.get('id')} to Spring Boot PostgreSQL.", flush=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
