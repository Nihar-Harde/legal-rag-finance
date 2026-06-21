"""
Phase 2 - Step 1: PDF Parser
Extracts clean text from all PDFs in data/raw/ and saves to data/processed/
"""

import fitz  # PyMuPDF
import os
import json
from pathlib import Path


# ── Config ────────────────────────────────────────────────────────────────────
RAW_DIR = Path("data/raw")
PROCESSED_DIR = Path("data/processed")
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)


# Source metadata — maps folder name to source label
SOURCE_METADATA = {
    "sebi": "SEBI",
    "rbi": "RBI",
    "banking": "Banking Regulation Act",
    "pmla": "PMLA",
}


def extract_text_from_pdf(pdf_path: Path) -> str:
    """Extract all text from a PDF file using PyMuPDF."""
    doc = fitz.open(pdf_path)
    full_text = []

    for page_num, page in enumerate(doc):
        text = page.get_text()
        if text.strip():  # skip empty pages
            full_text.append(text)

    doc.close()
    return "\n".join(full_text)


def clean_text(text: str) -> str:
    """Basic text cleaning — remove excessive whitespace and junk characters."""
    lines = text.splitlines()
    cleaned = []

    for line in lines:
        line = line.strip()
        # Skip very short lines (page numbers, headers, etc.)
        if len(line) < 3:
            continue
        cleaned.append(line)

    return "\n".join(cleaned)


def parse_all_pdfs():
    """Walk through all source folders, extract and save text."""
    results = []

    for source_folder, source_label in SOURCE_METADATA.items():
        folder_path = RAW_DIR / source_folder

        if not folder_path.exists():
            print(f"  Folder not found: {folder_path} — skipping")
            continue

        pdf_files = list(folder_path.glob("*.pdf"))

        if not pdf_files:
            print(f"No PDFs found in {folder_path} — skipping")
            continue

        for pdf_path in pdf_files:
            print(f" Parsing: {pdf_path.name}")

            try:
                raw_text = extract_text_from_pdf(pdf_path)
                clean = clean_text(raw_text)

                if len(clean) < 100:
                    print(f"     Very little text extracted — may be scanned: {pdf_path.name}")
                    continue

                # Save processed text
                output_filename = pdf_path.stem + ".txt"
                output_path = PROCESSED_DIR / output_filename
                output_path.write_text(clean, encoding="utf-8")

                # Record metadata
                result = {
                    "filename": pdf_path.name,
                    "source": source_label,
                    "source_folder": source_folder,
                    "processed_file": output_filename,
                    "char_count": len(clean),
                    "word_count": len(clean.split()),
                }
                results.append(result)

                print(f"    Done — {result['word_count']:,} words extracted")

            except Exception as e:
                print(f"    Error parsing {pdf_path.name}: {e}")

    # Save metadata summary
    summary_path = PROCESSED_DIR / "parse_summary.json"
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print(f"\n{'='*50}")
    print(f" Parsing complete — {len(results)} files processed")
    print(f" Processed text saved to: {PROCESSED_DIR}")
    print(f" Summary saved to: {summary_path}")
    return results


if __name__ == "__main__":
    parse_all_pdfs()