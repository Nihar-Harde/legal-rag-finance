"""
Phase 3 - Step 1: Retriever
Queries ChromaDB to retrieve relevant chunks for a given user query.
"""

from sentence_transformers import SentenceTransformer, util
import chromadb
from chromadb.config import Settings
import re


CHROMA_DIR = "chroma_db"
COLLECTION_NAME = "legal_finance_docs"
EMBEDDING_MODEL = "paraphrase-multilingual-MiniLM-L12-v2"
DEFAULT_TOP_K = 5


class Retriever:
    def __init__(self):
        self.model = SentenceTransformer(EMBEDDING_MODEL)
        self.client = chromadb.PersistentClient(
            path=CHROMA_DIR,
            settings=Settings(anonymized_telemetry=False),
        )
        self.collection = self.client.get_collection(COLLECTION_NAME)

    @staticmethod
    def _is_low_signal_query(query: str) -> bool:
        """
        Detect obvious gibberish-like Latin text inputs such as "kfvbv;kz".
        Keeps the check conservative to avoid penalizing normal non-Latin queries.
        """
        cleaned = query.strip()
        if not cleaned:
            return True

        latin_words = re.findall(r"[A-Za-z]+", cleaned)
        if not latin_words:
            return False

        # If every latin token is long enough and has no vowels, it is likely gibberish.
        no_vowel_tokens = [w for w in latin_words if len(w) >= 2 and not re.search(r"[aeiouAEIOU]", w)]
        return len(no_vowel_tokens) == len(latin_words)

    def retrieve(self, query: str, top_k: int = DEFAULT_TOP_K, source_filter: str = None) -> list[dict]:
        """
        Retrieve top_k relevant chunks for a query using two-stage retrieval
        (Vector Search + multilingual embedding re-ranking).
        """
        query_embedding = self.model.encode(query).tolist()
        where_filter = {"source": source_filter} if source_filter else None

        # Stage 1: Broad fetch
        fetch_k = top_k * 3
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=fetch_k,
            where=where_filter,
            include=["documents", "metadatas", "distances"],
        )

        if not results["documents"] or not results["documents"][0]:
            return []

        chunks = []
        for doc, meta, distance in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            chunks.append({
                "text": doc,
                "source": meta.get("source"),
                "original_file": meta.get("original_file"),
                "chunk_index": meta.get("chunk_index"),
                "similarity_score": round(1 - distance, 4), # original score
            })

        # Stage 2: Re-rank using multilingual embedding similarity.
        # This is more stable for Marathi/Hindi queries than an English-only reranker.
        query_embedding = self.model.encode(query, normalize_embeddings=True)
        chunk_embeddings = self.model.encode(
            [chunk["text"] for chunk in chunks],
            normalize_embeddings=True,
        )
        cosine_scores = util.cos_sim(query_embedding, chunk_embeddings)[0].tolist()

        low_signal_query = self._is_low_signal_query(query)

        for chunk, score in zip(chunks, cosine_scores):
            # Use positive cosine directly to avoid inflated relevance for weak matches.
            semantic_score = max(0.0, float(score))
            chunk["rerank_score"] = 0.0 if low_signal_query else round(semantic_score, 4)

        # Sort chunks by the newly computed rerank_score (descending)
        chunks.sort(key=lambda x: x["rerank_score"], reverse=True)

        return chunks[:top_k]


if __name__ == "__main__":
    retriever = Retriever()
    query = "What are the penalties for insider trading?"
    results = retriever.retrieve(query, top_k=3)

    print(f"Query: {query}\n")
    for i, r in enumerate(results):
        print(f"Result {i + 1}")
        print(f"Source: {r['source']} | File: {r['original_file']}")
        print(f"Score: {r['similarity_score']}")
        print(f"Text: {r['text'][:200]}")
        print("-" * 50)
