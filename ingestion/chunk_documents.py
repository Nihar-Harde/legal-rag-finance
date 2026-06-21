"""
Phase 2 - Step 2: Chunker (v2 — section-aware)

Strategy:
1. PRIMARY: Split on legal section headers (Section, Regulation, Chapter, Schedule, Rule, Article)
   — keeps penalty clauses, definitions, and obligations intact as semantic units
2. FALLBACK: If a section is too long (>500 words), sub-chunk it with 500-word / 100-overlap
   — handles long clauses without losing section boundaries
3. MINIMUM: Sections under 40 words are merged into the next section
   — avoids tiny meaningless chunks like lone headers

Chunk size increased from 300→500 words, overlap from 50→100.
"""

import re
import json
from pathlib import Path


# ── Config ────────────────────────────────────────────────────────────────────
PROCESSED_DIR  = Path("data/processed")
CHUNKS_DIR     = Path("data/chunks")
CHUNKS_DIR.mkdir(parents=True, exist_ok=True)

CHUNK_SIZE     = 500   # words — fallback fixed-size chunking
CHUNK_OVERLAP  = 100   # words — fallback overlap
MIN_CHUNK_WORDS = 40   # sections smaller than this get merged into next

# Regex: matches lines that look like legal section headers
# Covers: "Section 3", "Regulation 15A", "Chapter IV", "Rule 2", "Schedule I", "Article 5"
SECTION_PATTERN = re.compile(
    r'^(Section|Regulation|Rule|Chapter|Schedule|Article|Part)\s+[\dIVXLCivxlc]+[A-Za-z]?\b',
    re.IGNORECASE
)


# ── Core functions ─────────────────────────────────────────────────────────────

def split_by_sections(text: str) -> list[str]:
    """
    Split text on legal section headers.
    Returns a list of section strings, each starting with its header line.
    """
    lines    = text.splitlines()
    sections = []
    current  = []

    for line in lines:
        if SECTION_PATTERN.match(line.strip()) and current:
            # Save current section, start new one
            joined = "\n".join(current).strip()
            if joined:
                sections.append(joined)
            current = [line]
        else:
            current.append(line)

    # Don't forget the last section
    if current:
        joined = "\n".join(current).strip()
        if joined:
            sections.append(joined)

    return sections


def merge_small_sections(sections: list[str], min_words: int) -> list[str]:
    """Merge sections that are too short into the following section."""
    merged = []
    buffer = ""

    for section in sections:
        if buffer:
            section = buffer + "\n" + section
            buffer  = ""
        if len(section.split()) < min_words:
            buffer = section   # hold and merge into next
        else:
            merged.append(section)

    if buffer:   # leftover tiny tail
        if merged:
            merged[-1] += "\n" + buffer
        else:
            merged.append(buffer)

    return merged


def fixed_size_chunks(text: str, chunk_size: int, overlap: int) -> list[str]:
    """Fallback: split long text into overlapping word-count chunks."""
    words  = text.split()
    chunks = []
    start  = 0

    while start < len(words):
        end   = start + chunk_size
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        start += chunk_size - overlap
        if start < len(words) and len(words) - start < 40:
            break   # tiny tail — stop; it's already in the previous chunk

    return chunks


def chunk_text(text: str) -> list[str]:
    """
    Main chunking logic:
    1. Try section-aware split
    2. Sub-chunk any section that exceeds CHUNK_SIZE words
    3. Fall back to fixed-size if no section headers detected
    """
    sections = split_by_sections(text)

    # If fewer than 3 sections detected, the doc has no standard headers — use fixed-size
    if len(sections) < 3:
        return fixed_size_chunks(text, CHUNK_SIZE, CHUNK_OVERLAP)

    sections = merge_small_sections(sections, MIN_CHUNK_WORDS)

    final_chunks = []
    for section in sections:
        word_count = len(section.split())
        if word_count <= CHUNK_SIZE:
            final_chunks.append(section)
        else:
            # Section too long — sub-chunk it while preserving section header
            sub = fixed_size_chunks(section, CHUNK_SIZE, CHUNK_OVERLAP)
            final_chunks.extend(sub)

    return final_chunks


# ── Main pipeline ──────────────────────────────────────────────────────────────

def chunk_all_documents():
    summary_path = PROCESSED_DIR / "parse_summary.json"

    if not summary_path.exists():
        print("parse_summary.json not found — run parse_pdfs.py first")
        return

    with open(summary_path, "r", encoding="utf-8") as f:
        parsed_files = json.load(f)

    all_chunks = []
    chunk_id   = 0

    for file_info in parsed_files:
        processed_file = PROCESSED_DIR / file_info["processed_file"]

        if not processed_file.exists():
            print(f"  File not found: {processed_file} — skipping")
            continue

        print(f"  Chunking: {file_info['filename']}")

        text   = processed_file.read_text(encoding="utf-8")
        chunks = chunk_text(text)

        for i, chunk_text_item in enumerate(chunks):
            chunk = {
                "chunk_id":      f"chunk_{chunk_id:05d}",
                "text":          chunk_text_item,
                "source":        file_info["source"],
                "source_folder": file_info["source_folder"],
                "original_file": file_info["filename"],
                "chunk_index":   i,
                "total_chunks":  len(chunks),
                "word_count":    len(chunk_text_item.split()),
            }
            all_chunks.append(chunk)
            chunk_id += 1

        print(f"    {len(chunks)} chunks (section-aware)")

    chunks_path = CHUNKS_DIR / "all_chunks.json"
    with open(chunks_path, "w", encoding="utf-8") as f:
        json.dump(all_chunks, f, indent=2, ensure_ascii=False)

    print(f"\n{'='*50}")
    print(f"  Chunking complete — {len(all_chunks)} total chunks")
    print(f"  Saved to: {chunks_path}")

    print("\n  Chunks by source:")
    source_counts = {}
    for chunk in all_chunks:
        src = chunk["source"]
        source_counts[src] = source_counts.get(src, 0) + 1
    for src, count in source_counts.items():
        print(f"    {src}: {count} chunks")

    return all_chunks


if __name__ == "__main__":
    chunk_all_documents()