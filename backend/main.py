"""
Phase 3 - Step 4: FastAPI Application
Main backend API exposing RAG query endpoints.
"""

from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional
import json
import hashlib

from backend.retriever import Retriever
from backend.prompt_templates import build_messages
from backend.llm import generate_stream

try:
    from langdetect import detect as detect_lang
    LANGDETECT_AVAILABLE = True
except ImportError:
    LANGDETECT_AVAILABLE = False


app = FastAPI(
    title="Legal Finance RAG API",
    description="Retrieval-Augmented Generation system for Indian financial legal documents.",
    version="1.0.0",
)

retriever = Retriever()


# ── Simple In-Memory Cache ───────────────────────────────────────────────────

class ResponseCache:
    def __init__(self, maxsize=100):
        self.cache = {}
        self.maxsize = maxsize
        self.keys = []
    
    def get(self, key):
        return self.cache.get(key)
    
    def set(self, key, value, sources):
        if key not in self.cache:
            if len(self.keys) >= self.maxsize:
                k = self.keys.pop(0)
                del self.cache[k]
            self.keys.append(key)
        self.cache[key] = (value, sources)

query_cache = ResponseCache()


# ── Supported languages ───────────────────────────────────────────────────────

SUPPORTED_LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
}

LANGDETECT_MAP = {
    "en": "en",
    "hi": "hi",
    "mr": "mr",
}

def resolve_language(query: str, requested: str | None) -> str:
    if requested:
        requested = requested.lower().strip()
        if requested in SUPPORTED_LANGUAGES:
            return requested
        name_map = {v.lower(): k for k, v in SUPPORTED_LANGUAGES.items()}
        if requested in name_map:
            return name_map[requested]
        raise ValueError(f"Unsupported language '{requested}'. Supported: {list(SUPPORTED_LANGUAGES.keys())}")

    if LANGDETECT_AVAILABLE:
        try:
            detected = detect_lang(query)
            return LANGDETECT_MAP.get(detected, "en")
        except Exception:
            pass
    return "en"


# ── Request / Response Models ─────────────────────────────────────────────────

class Message(BaseModel):
    role: str
    content: str

class QueryRequest(BaseModel):
    query: str
    user_type: str = "general"          
    source_filter: Optional[str] = None           
    top_k: int = 5
    response_language: Optional[str] = None       
    chat_history: List[Message] = []


class SourceChunk(BaseModel):
    source: str
    original_file: str
    similarity_score: float
    text: str


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health_check():
    return {"status": "ok", "langdetect_available": LANGDETECT_AVAILABLE}


@app.post("/query")
def query_rag(request: QueryRequest):
    """
    Main RAG endpoint.
    Streams back a JSON-lines response. First line is {"sources": [...]},
    subsequent lines are {"token": "..."}
    """
    if request.user_type not in ("professional", "general"):
        raise HTTPException(status_code=400, detail="user_type must be 'professional' or 'general'.")

    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty.")

    try:
        lang = resolve_language(request.query, request.response_language)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Construct Hash for Cache
    hist_dicts = [{"role": m.role, "content": m.content} for m in request.chat_history]
    hash_input = json.dumps({
        "q": request.query,
        "hist": hist_dicts,
        "ut": request.user_type,
        "sf": request.source_filter,
        "tk": request.top_k,
        "rl": lang,
    }, sort_keys=True).encode("utf-8")
    cache_key = hashlib.md5(hash_input).hexdigest()

    def stream_response():
        import time
        start_time = time.time()
        
        # Check cache
        cached = query_cache.get(cache_key)
        if cached:
            yield json.dumps({"sources": cached[1]}) + "\n"
            yield json.dumps({"token": cached[0]}) + "\n"
            return
            
        # Step 1: Retrieve relevant chunks
        retrieval_start = time.time()
        chunks = retriever.retrieve(
            query=request.query,
            top_k=request.top_k,
            source_filter=request.source_filter,
        )
        retrieval_time = time.time() - retrieval_start

        if not chunks:
            yield json.dumps({"error": "No relevant documents found for the given query."}) + "\n"
            return

        sources = [
            {
                "source": c["source"],
                "original_file": c["original_file"],
                "similarity_score": c.get("rerank_score", c["similarity_score"]),
                "text": c["text"],
            }
            for c in chunks
        ]
        
        # Yield sources as the first chunk
        yield json.dumps({"sources": sources}) + "\n"

        # Step 2: Build role-based + language-aware prompt
        prompt_start = time.time()
        messages = build_messages(
            query=request.query,
            context_chunks=chunks,
            user_type=request.user_type,
            response_language=lang,
            chat_history=hist_dicts,
        )
        prompt_time = time.time() - prompt_start

        # Step 3: Stream response
        llm_start = time.time()
        full_answer = ""
        first_token_time = None
        for token in generate_stream(messages):
            if first_token_time is None:
                first_token_time = time.time() - llm_start
            full_answer += token
            yield json.dumps({"token": token}) + "\n"
        
        total_llm_time = time.time() - llm_start
        total_time = time.time() - start_time
        
        # Log timing metrics
        print(f"\n{'='*60}")
        print(f"TIMING METRICS FOR QUERY: {request.query[:50]}...")
        print(f"{'='*60}")
        print(f"Retrieval time:        {retrieval_time:.2f}s")
        print(f"Prompt building time:  {prompt_time:.2f}s")
        print(f"First token latency:   {first_token_time:.2f}s")
        print(f"Total LLM time:        {total_llm_time:.2f}s")
        print(f"Total pipeline time:   {total_time:.2f}s")
        print(f"{'='*60}\n")
            
        # Cache Result
        if full_answer.strip():
            query_cache.set(cache_key, full_answer, sources)

    return StreamingResponse(stream_response(), media_type="application/x-ndjson")


@app.get("/sources")
def list_sources():
    return {
        "sources": ["SEBI", "RBI", "Banking Regulation Act", "PMLA"]
    }


@app.get("/languages")
def list_languages():
    """List supported response languages."""
    return {
        "supported_languages": SUPPORTED_LANGUAGES,
        "auto_detect": LANGDETECT_AVAILABLE,
        "default": "en",
    }

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # React dev server
        "http://localhost:5173",  # Vite's default port
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)