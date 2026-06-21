"""
Phase 4: RAGAS 0.4.x Evaluation — Groq, sequential, source-filtered
Pipeline : llama-3.1-8b-instant (Groq)
Judge    : llama-3.1-8b-instant (Groq)

v4 fix: Replaced AnswerRelevancy (requires embeddings — broken with HF+RAGAS 0.4.x)
        with AnswerCorrectness (LLM-only, more meaningful for legal domain anyway).
"""

import json
import os
import sys
import time
import pandas as pd
from pathlib import Path
from dotenv import load_dotenv

from ragas import evaluate, EvaluationDataset, RunConfig
from ragas.dataset_schema import SingleTurnSample
from ragas.metrics import (
    Faithfulness,
    AnswerCorrectness,
    LLMContextPrecisionWithReference,
    LLMContextRecall,
)
from openai import OpenAI
from ragas.llms import llm_factory
from langchain_community.embeddings import HuggingFaceEmbeddings

load_dotenv()

sys.path.append(str(Path(__file__).parent.parent))

from backend.retriever import Retriever
from backend.prompt_templates import build_prompt
from backend.llm import generate_response


# ── Config ───────────────────────────────────────────────────────────────────
TEST_QUESTIONS_PATH = Path("evaluation/test_questions.json")
RESULTS_PATH        = Path("evaluation/evaluation_results.json")
USER_TYPE           = "professional"
PIPELINE_DELAY_SEC  = 15  # Groq's free tier has rate limits; adjust as needed to avoid hitting them


def load_test_questions() -> list[dict]:
    with open(TEST_QUESTIONS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def run_pipeline(question: str, retriever: Retriever, source_filter: str = None) -> tuple[str, list[str]]:
    chunks   = retriever.retrieve(query=question, top_k=5, source_filter=source_filter)
    prompt   = build_prompt(query=question, context_chunks=chunks, user_type=USER_TYPE)
    answer   = generate_response(prompt)
    contexts = [c["text"] for c in chunks]
    return answer, contexts


def build_ragas_dataset(test_questions: list[dict], retriever: Retriever) -> EvaluationDataset:
    samples = []
    failed  = []
    total   = len(test_questions)

    for i, item in enumerate(test_questions):
        question      = item["question"]
        ground_truth  = item["ground_truth"]
        source_filter = item.get("source_filter")

        print(f"\n[{i+1}/{total}] {question[:70]}...")
        if source_filter:
            print(f"  source_filter: {source_filter}")

        try:
            answer, contexts = run_pipeline(question, retriever, source_filter)
            if not answer or not contexts:
                raise ValueError("Empty answer or contexts")

            samples.append(SingleTurnSample(
                user_input=question,
                response=answer,
                retrieved_contexts=contexts,
                reference=ground_truth,
            ))
            print(f"  OK | {len(contexts)} contexts | {answer[:80].strip()}...")

        except Exception as e:
            print(f"  FAILED: {e}")
            failed.append({"question": question, "error": str(e)})

        if i < total - 1:
            time.sleep(PIPELINE_DELAY_SEC)

    if failed:
        print(f"\n  {len(failed)} skipped:")
        for f in failed:
            print(f"    {f['question'][:60]}: {f['error']}")

    if not samples:
        raise RuntimeError("All pipeline calls failed.")

    return EvaluationDataset(samples=samples)


def setup_ragas_judge(embeddings):
    # Use OpenAI client with Groq's OpenAI-compatible API
    groq_client = OpenAI(
        api_key=os.getenv("GROQ_API_KEY"),
        base_url="https://api.groq.com/openai/v1"
    )
    llm = llm_factory("llama-3.1-8b-instant", client=groq_client)
    return [
        Faithfulness(llm=llm),
        AnswerCorrectness(llm=llm, embeddings=embeddings),
        LLMContextPrecisionWithReference(llm=llm),
        LLMContextRecall(llm=llm),
    ]


def main():
    print("=" * 60)
    print("Phase 4 — RAGAS 0.4.x (Groq, sequential, source-filtered)")
    print("=" * 60)

    # Initialize embeddings early (required for AnswerCorrectness metric)
    embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")

    test_questions = load_test_questions()
    print(f"\n  {len(test_questions)} questions loaded")

    retriever = Retriever()
    print("  ChromaDB connected")

    metrics = setup_ragas_judge(embeddings)
    print(f"  {len(metrics)} metrics ready: Faithfulness, AnswerCorrectness, ContextPrecision, ContextRecall")

    dataset = build_ragas_dataset(test_questions, retriever)
    print(f"\n  Dataset: {len(dataset.samples)} samples")

    run_cfg = RunConfig(max_workers=1, timeout=180)

    print("\nRunning RAGAS evaluation (sequential mode)...")
    print("  ETA: ~10-15 min. Do not interrupt.\n")

    results    = evaluate(dataset=dataset, metrics=metrics, run_config=run_cfg, embeddings=embeddings)
    results_df = results.to_pandas()

    print("\nRaw columns:", list(results_df.columns))

    metric_map = {
        "faithfulness":                             "faithfulness",
        "answer_correctness":                       "answer_correctness",
        "llm_context_precision_with_reference":     "context_precision",
        "llm_context_recall":                       "context_recall",
    }

    print("\n" + "=" * 60)
    print("EVALUATION RESULTS")
    print("=" * 60)

    summary = {}
    for col, label in metric_map.items():
        if col in results_df.columns:
            mean_val  = results_df[col].mean(skipna=True)
            nan_count = results_df[col].isna().sum()
            score     = round(float(mean_val), 4) if not pd.isna(mean_val) else None
            summary[label] = score
            warn = f"  ⚠  {nan_count} NaN(s)" if nan_count > 0 else ""
            print(f"  {label:<30}: {score}{warn}")
        else:
            print(f"  {label:<30}: NOT FOUND — check raw columns above")

    print("\nPer-question breakdown:")
    for i, row in results_df.iterrows():
        q     = dataset.samples[i].user_input[:52]
        parts = []
        for col, label in metric_map.items():
            if col in row:
                v = row[col]
                parts.append(f"{label[:4]}={'NaN' if pd.isna(v) else round(v,2)}")
        print(f"  Q{i+1}: {q}... → {' | '.join(parts)}")

    output = {
        "ragas_version":  "0.4.3",
        "judge_model":    "llama-3.1-8b-instant",
        "pipeline_model": "llama-3.1-8b-instant",
        "user_type":      USER_TYPE,
        "num_questions":  len(dataset.samples),
        "summary":        summary,
        "per_question":   results_df.to_dict(orient="records"),
    }

    with open(RESULTS_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, indent=2)

    print(f"\n  Saved to: {RESULTS_PATH}")
    print("  Done.")


if __name__ == "__main__":
    main()