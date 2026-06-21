# Implementation Reference: Timing Instrumentation

## Files Changed

### 1. `backend/main.py`

**Location**: Lines 147-221 (function `stream_response()`)

**Key Changes**:
- Line 148: `import time`
- Line 149: `start_time = time.time()`
- Line 159-165: Retrieval timing
- Line 185-193: Prompt building timing
- Line 196-201: First token latency tracking
- Line 209-217: Metrics printing

**Full Implementation**:

```python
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
```

---

### 2. `lexmind-frontend/src/apiClient.js`

**Location**: Lines 8-80 (function `streamRAG()`)

**Key Changes**:
- Line 24: `const clientStartTime = performance.now();`
- Line 41-42: `let sourceTime = null;` and `let firstTokenTime = null;`
- Line 62-70: Timing tracking for sources and first token

**Full Implementation**:

```javascript
export async function streamRAG({ query, userType, sourceFilter, topK, responseLanguage, chatHistory, onChunk, onError }) {
  const body = {
    query,
    user_type: userType,
    top_k: topK,
    response_language: responseLanguage,
    chat_history: chatHistory || [],
  };

  if (sourceFilter !== null) {
    body.source_filter = sourceFilter;
  }

  const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
  
  try {
    const clientStartTime = performance.now();
    const response = await fetch(`${baseUrl}/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || `Server error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let bufferedText = '';
    let sourceTime = null;
    let firstTokenTime = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      bufferedText += decoder.decode(value, { stream: true });
      const lines = bufferedText.split('\n');
      bufferedText = lines.pop() || '';

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed.error) {
            onError(new Error(parsed.error));
            return;
          }
          
          // Track timing events
          if (parsed.sources) {
            sourceTime = performance.now() - clientStartTime;
            console.log(`[Frontend] Sources received at: ${sourceTime.toFixed(2)}ms`);
          }
          if (parsed.token && !firstTokenTime) {
            firstTokenTime = performance.now() - clientStartTime;
            console.log(`[Frontend] First token received at: ${firstTokenTime.toFixed(2)}ms`);
            console.log(`[Frontend] Delay from sources to first token: ${(firstTokenTime - sourceTime).toFixed(2)}ms`);
          }
          
          onChunk(parsed);
        } catch (e) {
          console.error("Failed to parse chunk:", line);
        }
      }
    }

    const finalText = bufferedText.trim();
    if (finalText) {
      try {
        const parsed = JSON.parse(finalText);
        if (parsed.error) {
          onError(new Error(parsed.error));
          return;
        }
        onChunk(parsed);
      } catch (e) {
        console.error('Failed to parse final chunk:', finalText);
      }
    }
  } catch (err) {
    onError(err);
  }
}
```

---

## Quick Reference: What Each Timing Measures

### Backend Metrics

| Metric | What It Measures | Normal Range | Indicates Bottleneck If |
|--------|-----------------|--------------|------------------------|
| `retrieval_time` | Time to fetch docs from ChromaDB + re-rank | 0.5-2s | > 2s |
| `prompt_time` | Time to build LLM prompt from chunks | 0.1-0.5s | > 1s |
| `first_token_latency` | **Time until first token arrives from LLM** | **7-10s (Groq)** | **> 5s = Groq bottleneck** |
| `total_llm_time` | Total time for all tokens to arrive | 10-20s | Depends on query length |
| `total_time` | End-to-end pipeline time | 13-25s | Depends on query length |

### Frontend Metrics

| Metric | What It Measures | Expected Value |
|--------|-----------------|-----------------|
| `Sources received at` | Time when sources JSON arrives at browser | 1-3 seconds |
| `First token received at` | Time when first token JSON arrives | 8-12 seconds |
| `Delay from sources to first token` | **The 10-second gap** | **Should decrease after optimization** |

---

## Expected Output Examples

### Current State (Slow)

```
============================================================
TIMING METRICS FOR QUERY: What are GST provisions in India?
============================================================
Retrieval time:        0.92s
Prompt building time:  0.18s
First token latency:   8.42s    ← GROQ COLD START
Total LLM time:        13.45s
Total pipeline time:   14.87s
============================================================

[Frontend] Sources received at: 1289.45ms
[Frontend] First token received at: 9876.32ms
[Frontend] Delay from sources to first token: 8586.87ms
```

### After Optimization (Fast)

```
============================================================
TIMING METRICS FOR QUERY: What are GST provisions in India?
============================================================
Retrieval time:        0.92s
Prompt building time:  0.18s
First token latency:   4.23s    ← MODEL SWITCHED TO GEMMA
Total LLM time:        8.56s
Total pipeline time:   9.98s
============================================================

[Frontend] Sources received at: 1289.45ms
[Frontend] First token received at: 5423.21ms
[Frontend] Delay from sources to first token: 4133.76ms    ← 50% improvement!
```

---

## How to Interpret Results

### Step 1: Find the Bottleneck

1. Look at `first_token_latency` in backend output
2. If **> 7 seconds** → **It's Groq API** ✓ (expected for free tier)
3. If **< 2 seconds** → It might be your code or network

### Step 2: Verify with Frontend

1. Check browser console timing
2. `Delay from sources to first token` should roughly equal backend's `first_token_latency`
3. If they don't match, there's network delay

### Step 3: Plan Optimization

**If bottleneck is `first_token_latency` > 7s:**
- Option A: Switch Groq model (5 min)
- Option B: Upgrade Groq tier ($$/month)
- Option C: Use different LLM

**If bottleneck is `retrieval_time` > 2s:**
- Optimize ChromaDB indexes
- Reduce top_k parameter
- Cache frequently asked questions

**If bottleneck is `prompt_time` > 1s:**
- Reduce context window
- Batch chunk processing
- Use async processing

---

## No Changes Needed In

✅ `backend/retriever.py` - Working correctly  
✅ `backend/prompt_templates.py` - Working correctly  
✅ `lexmind-frontend/src/useQuery.js` - Working correctly  
✅ `lexmind-frontend/src/components/ResponsePanel.js` - Working correctly  

**The timing instrumentation is non-intrusive and doesn't change any logic.**

---

## Verification Checklist

- [ ] Backend logs show timing metrics
- [ ] Frontend console shows timing logs
- [ ] `first_token_latency` matches `Delay from sources to first token`
- [ ] Bottleneck is identified as Groq (not your code)
- [ ] Ready to optimize!

---

## Running a Test

1. Start backend: `python -m uvicorn backend.main:app --reload`
2. Start frontend: `npm run dev`
3. Open UI and submit a query
4. Check backend terminal for timing output
5. Open browser F12 → Console tab for frontend timing
6. Note the `first_token_latency` value
7. Decide on optimization strategy

**You're done! The timing data will guide your next steps.**
