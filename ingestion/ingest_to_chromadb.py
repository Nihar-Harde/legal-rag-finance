"""
Phase 2 - Step 3: Embed + Ingest into ChromaDB
Loads chunks, generates multilingual embeddings, stores in ChromaDB.
"""

import json
from pathlib import Path
from sentence_transformers import SentenceTransformer
import chromadb
from chromadb.config import Settings


# ── Config ────────────────────────────────────────────────────────────────────
CHUNKS_PATH = Path("data/chunks/all_chunks.json")
CHROMA_DIR = "chroma_db"
COLLECTION_NAME = "legal_finance_docs"
EMBEDDING_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"
BATCH_SIZE = 50  # process chunks in batches to avoid memory issues


def load_chunks() -> list[dict]:
    """Load chunks from JSON file."""
    if not CHUNKS_PATH.exists():
        raise FileNotFoundError(
            "all_chunks.json not found — run chunk_documents.py first"
        )
    with open(CHUNKS_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def setup_chromadb() -> chromadb.Collection:
    """Initialize ChromaDB client and create/get collection."""
    client = chromadb.PersistentClient(
        path=CHROMA_DIR,
        settings=Settings(anonymized_telemetry=False),
    )

    # Delete existing collection if it exists (clean re-run)
    existing = [c.name for c in client.list_collections()]
    if COLLECTION_NAME in existing:
        print(f"  Existing collection found — deleting for clean ingest")
        client.delete_collection(COLLECTION_NAME)

    collection = client.create_collection(
        name=COLLECTION_NAME,
        metadata={"hnsw:space": "cosine"},  # cosine similarity
    )
    print(f" ChromaDB collection created: {COLLECTION_NAME}")
    return collection


def ingest_chunks(chunks: list[dict], collection: chromadb.Collection, model: SentenceTransformer):
    """Embed chunks in batches and add to ChromaDB."""
    total = len(chunks)
    print(f"\n Ingesting {total} chunks in batches of {BATCH_SIZE}...")

    for batch_start in range(0, total, BATCH_SIZE):
        batch = chunks[batch_start: batch_start + BATCH_SIZE]
        batch_end = min(batch_start + BATCH_SIZE, total)

        # Extract texts and metadata
        texts = [c["text"] for c in batch]
        ids = [c["chunk_id"] for c in batch]
        metadatas = [
            {
                "source": c["source"],
                "source_folder": c["source_folder"],
                "original_file": c["original_file"],
                "chunk_index": c["chunk_index"],
                "total_chunks": c["total_chunks"],
                "word_count": c["word_count"],
            }
            for c in batch
        ]

        # Generate embeddings
        embeddings = model.encode(texts, show_progress_bar=False).tolist()

        # Add to ChromaDB
        collection.add(
            ids=ids,
            documents=texts,
            embeddings=embeddings,
            metadatas=metadatas,
        )

        print(f"    Batch {batch_start + 1}–{batch_end} / {total} ingested")

    print(f"\n{'='*50}")
    print(f" Ingestion complete — {total} chunks stored in ChromaDB")


def verify_collection(collection: chromadb.Collection):
    """Quick verification — test a sample query."""
    print("\n Running verification query...")

    # Test query
    test_query = "insider trading regulations penalty"
    results = collection.query(
        query_texts=[test_query],
        n_results=3,
    )

    print(f"Query: '{test_query}'")
    print(f"Top 3 results:")
    for i, (doc, meta) in enumerate(zip(
        results["documents"][0],
        results["metadatas"][0]
    )):
        print(f"\n  Result {i+1}:")
        print(f"  Source: {meta['source']} | File: {meta['original_file']}")
        print(f"  Preview: {doc[:150]}...")


def main():
    print(" Phase 2 — Step 3: Embedding + ChromaDB Ingestion")
    print("="*50)

    # Load chunks
    print(" Loading chunks...")
    chunks = load_chunks()
    print(f"   Loaded {len(chunks)} chunks")

    # Load embedding model
    print(f"\n Loading embedding model: {EMBEDDING_MODEL}")
    print("   (First run will download ~120MB — subsequent runs are instant)")
    model = SentenceTransformer(EMBEDDING_MODEL)
    print("    Model loaded")

    # Setup ChromaDB
    print(f"\n  Setting up ChromaDB at ./{CHROMA_DIR}/")
    collection = setup_chromadb()

    # Ingest
    ingest_chunks(chunks, collection, model)

    # Verify
    verify_collection(collection)

    print(f"\n Phase 2 complete! Your vector store is ready.")
    print(f" ChromaDB stored at: ./{CHROMA_DIR}/")
    print(f"  Next: Phase 3 — FastAPI backend + RAG query pipeline")


if __name__ == "__main__":
    main()
