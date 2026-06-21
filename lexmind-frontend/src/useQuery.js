import { useState } from 'react';
import { streamRAG } from './apiClient';

export function useQuery() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const executeQuery = async ({ query, userType, sourceFilter, topK, responseLanguage }) => {
    setLoading(true);
    setError(null);

    const userMessage = { id: Date.now(), role: 'user', content: query };
    const assistantMessageId = Date.now() + 1;
    const initialAssistantMessage = { 
      id: assistantMessageId, 
      role: 'assistant', 
      content: '', 
      sources: null,
      topK,
      userType,
      responseLanguage
    };

    setMessages(prev => [...prev, userMessage, initialAssistantMessage]);

    // Format history for backend
    const chatHistory = messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    await streamRAG({
      query,
      userType,
      sourceFilter,
      topK,
      responseLanguage,
      chatHistory,
      onChunk: (chunk) => {
        setMessages(prev => prev.map(msg => {
          if (msg.id === assistantMessageId) {
            if (chunk.sources) {
              return { ...msg, sources: chunk.sources };
            } else if (chunk.token) {
              return { ...msg, content: msg.content + chunk.token };
            }
          }
          return msg;
        }));
      },
      onError: (err) => {
        setError({
          message: err.message || 'An unexpected error occurred.',
          status: 'ERROR',
        });
        // Remove empty assistant message on error
        setMessages(prev => prev.filter(msg => !(msg.id === assistantMessageId && !msg.content && !msg.sources)));
      }
    });

    setLoading(false);
  };

  const clearChat = () => {
    setMessages([]);
    setError(null);
  };

  return {
    messages,
    loading,
    error,
    executeQuery,
    clearChat
  };
}
