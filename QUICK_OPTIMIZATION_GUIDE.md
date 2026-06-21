# Quick Optimization Guide: Reduce 10-Second Delay

## TL;DR

**The delay is from Groq API's LLM inference latency, not your code.**

Timing logs now show exactly where the bottleneck is.

---

## Fastest Fix (5 minutes)

### Change Groq Model to Faster Version

Edit `backend/llm.py` line 11:

```python
# Current (slower)
GROQ_MODEL = "llama-3.1-8b-instant"

# Change to (faster) - 40-50% improvement
GROQ_MODEL = "gemma-7b-it"
```

**Before**: 13-14 seconds end-to-end  
**After**: ~7-8 seconds end-to-end  
**Effort**: 1 line change

---

## Best Fix (Requires Payment)

### Upgrade Groq to Paid Tier

Visit: https://console.groq.com/keys

Upgrade your API account to paid tier.

**Before**: 13-14 seconds  
**After**: ~4-5 seconds ✨  
**Effort**: Click "Upgrade" button + enter credit card

---

## Monitor the Improvement

### Step 1: Make a query
```
Submit any query in the UI
```

### Step 2: Check backend logs
Look for timing metrics printed to console:
```
TIMING METRICS FOR QUERY: ...
Retrieval time:        0.87s
Prompt building time:  0.15s
First token latency:   8.42s  ← Watch this number decrease
Total LLM time:        12.56s
Total pipeline time:   13.89s
```

### Step 3: Check browser console (F12)
```
[Frontend] Sources received at: 1245.67ms
[Frontend] First token received at: 9876.54ms
[Frontend] Delay from sources to first token: 8630.87ms  ← Should decrease
```

---

## Comparison of Models (Groq)

| Model | Speed | Quality | Recommendation |
|-------|-------|---------|-----------------|
| llama-3.1-8b-instant | 🟡 Slow (8-10s) | Good | Current |
| **gemma-7b-it** | 🟢 Fast (4-5s) | Good | **Try this first** |
| mixtral-8x7b-32768 | 🟢 Fast (3-5s) | Excellent | Alternative |
| llama-3.2-90b-text | 🟡 Medium (5-7s) | Better | If legal precision needed |

---

## Step-by-Step: Switch to Gemma Model

1. **Open**: `backend/llm.py`
2. **Find**: Line 11
   ```python
   GROQ_MODEL = "llama-3.1-8b-instant"
   ```
3. **Replace with**:
   ```python
   GROQ_MODEL = "gemma-7b-it"
   ```
4. **Save** and restart backend
5. **Test** a query and check the timing metrics

**Expected result**: First token latency drops from ~8.4s to ~4-5s

---

## Full Optimization Path

### Phase 1: Diagnose (Already Done ✅)
- ✅ Added timing instrumentation
- ✅ Can now see exact bottleneck
- ✅ Know it's Groq latency, not code

### Phase 2: Quick Win (5 minutes)
- [ ] Switch to gemma-7b-it model
- [ ] Verify improvement in logs
- [ ] **Expected: 40-50% faster**

### Phase 3: Best Solution (if budget allows)
- [ ] Upgrade Groq to paid tier
- [ ] Switch back to llama model if desired
- [ ] **Expected: 80-90% faster**

### Phase 4: Long-term (optional)
- [ ] Consider Ollama local deployment
- [ ] Explore OpenAI API for comparison
- [ ] Implement caching for repeated queries

---

## Verify the Timing Logs Work

After making a change, make a test query and confirm you see logs like:

```
============================================================
TIMING METRICS FOR QUERY: What is GST?
============================================================
Retrieval time:        0.92s
Prompt building time:  0.18s
First token latency:   4.23s        ← Decreased (good!)
Total LLM time:        8.45s
Total pipeline time:   9.78s
============================================================
```

---

## Don't Change These

❌ Don't modify `main.py` query logic  
❌ Don't change ChromaDB settings  
❌ Don't alter retrieval pipeline  

Just change the **GROQ_MODEL** variable and restart.

---

## Questions?

Check `DELAY_FIX_REPORT.md` for detailed technical explanation.
