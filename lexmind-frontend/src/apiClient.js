import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  timeout: 60000,
});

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

export async function checkHealth() {
  const response = await client.get('/health');
  return response.data;
}

export async function getSources() {
  const response = await client.get('/sources');
  return response.data;
}

export async function getLanguages() {
  const response = await client.get('/languages');
  return response.data;
}

export default client;
