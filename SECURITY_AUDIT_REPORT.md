# 🔐 Security & Logic Audit Report
**Project:** legal-rag-finance  
**Date:** 2026-06-21  
**Status:** ⚠️ **23 Issues Found** (2 Critical, 10 High, 11 Medium)

---

## 📋 Executive Summary

This project has **critical security vulnerabilities** that require immediate attention:
1. **Exposed API keys** in `.env` file committed to repository
2. **Overly permissive CORS configuration** allowing any HTTP method
3. **Missing authentication** on public `/query` endpoint
4. **No rate limiting** exposing API to DoS attacks
5. **Broken evaluation script** with missing function imports

**Estimated Time to Fix:** 2-3 days (if prioritized)

---

## 🔴 CRITICAL ISSUES (Fix Immediately)

### 1. Exposed API Keys in Repository
**File:** `.env` (Lines 1-7)  
**Severity:** 🔴 CRITICAL | **Priority:** P0 - TODAY

```
GROQ_API_KEY=gsk_REDACTED_FOR_SECURITY
GOOGLE_API_KEY=AIzaSyBDbDGp3d740Gc-7XwAOrg_O0eMF2Pf2eM
```

**Impact:** Anyone with repository access can:
- Consume API quotas
- Incur costs on your accounts
- Make requests impersonating your application

**Fix Steps:**
```bash
# 1. Immediately revoke these keys in their respective dashboards:
#    - https://console.groq.com/keys
#    - https://console.cloud.google.com/apis/credentials

# 2. Remove from git history (use BFG Repo-Cleaner)
java -jar bfg.jar --delete-files .env .
git reflog expire --expire=now --all
git gc --aggressive --prune=now

# 3. Create .env.example without secrets
# 4. Ensure .env is in .gitignore (already is, but file was committed)

# 5. Regenerate new API keys with rotation policy
```

---

### 2. Overly Permissive CORS Configuration
**File:** `backend/main.py` (Lines 244-252)  
**Severity:** 🔴 CRITICAL | **Priority:** P0 - THIS SPRINT

**Current Code:**
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_methods=["*"],        # ❌ ALLOWS ALL METHODS
    allow_headers=["*"],        # ❌ ALLOWS ALL HEADERS
)
```

**Issues:**
- `allow_methods=["*"]` allows DELETE, PATCH, HEAD, PUT without restriction
- `allow_headers=["*"]` allows custom auth headers to be used cross-origin
- Exposes API to CSRF attacks

**Fix:**
```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],  # ✅ Only safe methods
    allow_headers=["content-type", "authorization"],  # ✅ Explicit headers
)
```

---

### 3. Broken Evaluation Script - Missing Function
**File:** `evaluation/evaluate.py` (Lines 35, 53)  
**Severity:** 🔴 CRITICAL | **Priority:** P0 - TODAY

**Current Code:**
```python
from backend.prompt_templates import build_prompt  # ❌ Function doesn't exist!

# Later...
prompt = build_prompt(query=question, context_chunks=chunks, user_type=USER_TYPE)
```

**Error:** The only function exported from `prompt_templates.py` is `build_messages()`, not `build_prompt()`

**Fix:**
```python
# Change import
from backend.prompt_templates import build_messages

# Change usage (around line 53)
messages = build_messages(query=question, context_chunks=chunks, user_type=USER_TYPE)
answer = generate_response(messages)  # Then pass messages to response generator
```

---

## 🟡 HIGH SEVERITY ISSUES (Fix This Sprint)

### 4. Missing Authentication on Public `/query` Endpoint
**File:** `backend/main.py` (Lines 112-140)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:** All endpoints are publicly accessible:
```python
@app.post("/query")
def query_documents(request: QueryRequest):
    # ❌ NO AUTHENTICATION REQUIRED
    chunks = retriever.retrieve(...)
```

**Impact:**
- Anyone can query your RAG system
- Can abuse for data extraction
- No way to track users or limit access
- Unmetered resource consumption

**Fix - Add API Key Validation:**
```python
from fastapi import Depends, HTTPException, Header
from typing import Optional

# Add configuration
API_KEY = os.getenv("API_KEY", "your-secret-key-here")  # Add to .env

async def verify_api_key(x_token: str = Header(...)):
    if x_token != API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")
    return x_token

@app.post("/query")
def query_documents(request: QueryRequest, api_key: str = Depends(verify_api_key)):
    # ✅ Now only authorized requests can query
    ...
```

---

### 5. No Rate Limiting - DoS Vulnerability
**File:** `backend/main.py` (Lines 35-52)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
- In-memory cache limited to 100 items (too small)
- No per-IP request rate limiting
- Attacker can flood API with requests

**Fix - Install slowapi:**
```bash
pip install slowapi
```

**Implement:**
```python
from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Apply to endpoints
@app.post("/query")
@limiter.limit("10/minute")  # 10 requests per minute per IP
def query_documents(request: Request, query_req: QueryRequest):
    ...

@app.get("/sources")
@limiter.limit("30/minute")
def get_sources(request: Request):
    ...
```

---

### 6. Path Traversal Risk in File Operations
**File:** `ingestion/chunk_documents.py` (Lines 150-159)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
```python
for file_info in parsed_files:
    processed_file = PROCESSED_DIR / file_info["processed_file"]
    # ❌ No validation - could be "../../sensitive_file.txt"
```

**Fix:**
```python
from pathlib import Path

for file_info in parsed_files:
    processed_file = (PROCESSED_DIR / file_info["processed_file"]).resolve()
    
    # Validate it's within PROCESSED_DIR
    if not str(processed_file).startswith(str(PROCESSED_DIR.resolve())):
        logger.error(f"Path traversal attempt detected: {file_info['processed_file']}")
        raise ValueError("Invalid file path")
    
    # Now safe to use processed_file
```

---

### 7. Resource Leak in PDF Processing
**File:** `ingestion/parse_pdfs.py` (Lines 27-38)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
```python
def extract_text_from_pdf(pdf_path: Path) -> str:
    doc = fitz.open(pdf_path)
    full_text = []
    for page_num, page in enumerate(doc):
        text = page.get_text()
        if text.strip():
            full_text.append(text)
    doc.close()  # ❌ If exception above, doc never closes!
    return "\n".join(full_text)
```

**Impact:** File handle leaks after processing many PDFs → Memory exhaustion → Process crash

**Fix:**
```python
def extract_text_from_pdf(pdf_path: Path) -> str:
    """Extract all text from a PDF file using PyMuPDF."""
    with fitz.open(pdf_path) as doc:  # ✅ Context manager ensures cleanup
        full_text = []
        for page_num, page in enumerate(doc):
            text = page.get_text()
            if text.strip():
                full_text.append(text)
    return "\n".join(full_text)
```

---

### 8. Missing Input Validation - `top_k` Parameter
**File:** `backend/main.py` (Lines 94-100)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
```python
class QueryRequest(BaseModel):
    top_k: int = 5  # ❌ No validation!

# Client sends top_k=999999
# Retriever tries to fetch 999999 results → Memory exhaustion
```

**Fix:**
```python
from pydantic import BaseModel, Field

class QueryRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=100)  # ✅ Now validated
    source_filter: Optional[str] = None
    chat_history: List[Message] = Field(default=[], max_items=20)  # ✅ Also add this
```

---

### 9. Unvalidated Source Filter Parameter
**File:** `backend/main.py` (Lines 163)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
```python
chunks = retriever.retrieve(
    source_filter=request.source_filter,  # ❌ No validation
)
# In retriever:
where_filter = {"source": source_filter}  # Could cause ChromaDB query issues
```

**Fix:**
```python
ALLOWED_SOURCES = {
    "SEBI", "RBI", "Banking Regulation Act", "PMLA", 
    "Insurance Act", "Securities Act"
}

@app.post("/query")
def query_documents(request: QueryRequest):
    # Validate source_filter
    if request.source_filter and request.source_filter not in ALLOWED_SOURCES:
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid source. Allowed: {ALLOWED_SOURCES}"
        )
    
    chunks = retriever.retrieve(
        source_filter=request.source_filter,  # ✅ Now validated
    )
```

---

### 10. Race Condition in ResponseCache
**File:** `backend/main.py` (Lines 44-50)  
**Severity:** 🟡 HIGH | **Priority:** P1

**Issue:**
```python
def set(self, key, value, sources):
    if key not in self.cache:
        if len(self.keys) >= self.maxsize:
            k = self.keys.pop(0)
            del self.cache[k]  # ❌ NOT THREAD-SAFE!
        self.keys.append(key)
    self.cache[key] = (value, sources)
```

**Fix:**
```python
from threading import Lock

class ResponseCache:
    def __init__(self, maxsize=512):  # Increase from 100
        self.cache = {}
        self.keys = []
        self.maxsize = maxsize
        self._lock = Lock()  # ✅ Add lock
    
    def set(self, key, value, sources):
        with self._lock:  # ✅ Protect critical section
            if key not in self.cache:
                if len(self.keys) >= self.maxsize:
                    k = self.keys.pop(0)
                    del self.cache[k]
                self.keys.append(key)
            self.cache[key] = (value, sources)
    
    def get(self, key):
        with self._lock:  # ✅ Also protect reads
            return self.cache.get(key)
```

---

## 🟡 MEDIUM SEVERITY ISSUES (Next Sprint)

### 11. Verbose Error Messages Leak Information
**File:** `backend/main.py` (Line 133)  
**Issue:** Language detection errors returned directly to clients
**Fix:** Log errors internally, return generic message to client

### 12. User Queries Exposed in Logs
**File:** `backend/main.py` (Lines 208-217)  
**Issue:** User queries logged to stdout
**Fix:** Only log in debug mode or use query hashes instead

### 13. Silent Exception Swallowing
**File:** `backend/main.py` (Lines 79-85)  
**Issue:** All exceptions in language detection caught silently
**Fix:** Log exceptions with logger.debug()

### 14. Unhandled Stream Error Conditions
**File:** `backend/main.py` (Lines 147-222)  
**Issue:** Exception mid-stream crashes response
**Fix:** Add try-except that yields error JSON

### 15. Missing Chat History Length Validation
**File:** `backend/main.py` (Line 100)  
**Issue:** Client could send 10,000+ messages
**Fix:** Add max_items=20 validation

### 16. XSS Risk in Frontend
**File:** `lexmind-frontend/src/apiClient.js` (Lines 33-36)  
**Issue:** Error messages not escaped before display
**Fix:** Sanitize with `textContent` instead of `innerHTML`

### 17. No Timeout on Stream Reader
**File:** `lexmind-frontend/src/apiClient.js` (Lines 44-76)  
**Issue:** UI hangs if server stops sending data
**Fix:** Add timeout wrapper

### 18. Potential KeyError in Chunk Processing
**File:** `ingestion/chunk_documents.py` (Lines 166-169)  
**Issue:** Missing fields crash script
**Fix:** Use `.get()` with defaults

### 19. Silent Exception in PDF Parser
**File:** `ingestion/parse_pdfs.py` (Line 102)  
**Issue:** Failed PDFs skipped without notification
**Fix:** Log and collect failed files

### 20. Empty Query Not Validated Early
**File:** `backend/retriever.py` (Line 45)  
**Issue:** Empty queries waste resources encoding
**Fix:** Validate early: `if not query.strip(): return []`

### 21. In-Memory Cache Lost on Restart
**File:** `backend/main.py` (Line 52)  
**Issue:** Cache lost when server restarts
**Fix:** Use Redis or persistent storage in production

### 22. Hardcoded Delay Not Enforced Server-Side
**File:** `evaluation/evaluate.py` (Line 43)  
**Issue:** Client-side rate limiting not enforced
**Fix:** Implement server-side rate limiting

### 23. Outdated Dependencies with CVEs
**File:** `requirements.txt`  
**Issue:** Multiple packages have known vulnerabilities
**Fix:** Run `pip install --upgrade` and `safety check`

---

## 📊 Issues by Category

| Category | Count | Severity |
|----------|-------|----------|
| Security - Credentials | 1 | 🔴 Critical |
| Security - CORS | 1 | 🔴 Critical |
| Logical - Missing Function | 1 | 🔴 Critical |
| Security - Authentication | 1 | 🟡 High |
| Security - Rate Limiting | 1 | 🟡 High |
| Security - Path Traversal | 1 | 🟡 High |
| Security - Resource Leak | 1 | 🟡 High |
| Security - Input Validation | 2 | 🟡 High |
| Logical - Error Handling | 4 | 🟡 High |
| Logical - Thread Safety | 1 | 🟡 High |
| Security - Information Disclosure | 3 | 🟡 Medium |
| Logical - Resource Management | 2 | 🟡 Medium |
| Logical - Input Limits | 1 | 🟡 Medium |
| **TOTAL** | **23** | — |

---

## ⚡ Quick Fix Checklist

### TODAY (Critical - 2 hours)
- [ ] Revoke exposed API keys (GROQ, Google)
- [ ] Remove .env from git history using BFG
- [ ] Fix evaluation script (`build_prompt` → `build_messages`)
- [ ] Fix CORS configuration (restrict methods/headers)

### THIS WEEK (High Priority - 1 day)
- [ ] Add API key authentication to `/query` endpoint
- [ ] Implement rate limiting with slowapi
- [ ] Fix PDF resource leak with context manager
- [ ] Add input validation (top_k, source_filter, chat_history)
- [ ] Add path traversal validation

### NEXT WEEK (Medium Priority - 1 day)
- [ ] Add thread safety to ResponseCache
- [ ] Improve error handling and logging
- [ ] Update dependencies
- [ ] Add timeout to frontend stream reader

---

## 🛠️ Recommended Tools

**Security Scanning:**
```bash
# Check for vulnerabilities
pip install safety
safety check

# Scan for hardcoded secrets
pip install bandit
bandit -r backend/ ingestion/ evaluation/

# OWASP dependency check
pip install pip-audit
pip-audit
```

**Code Quality:**
```bash
# Type checking
pip install mypy
mypy backend/ ingestion/ evaluation/

# Format checking
pip install black flake8 isort
black --check backend/
isort --check-only backend/
```

---

## 📞 Next Steps

1. **Week 1:** Fix all critical issues (items 1-3)
2. **Week 2:** Fix all high-severity issues (items 4-10)
3. **Week 3:** Address medium-severity issues and tech debt
4. **Week 4:** Add security tests and monitoring

For questions or clarifications, refer to the specific issue sections above.
