import React, { useState } from 'react';

export default function QueryForm({ onSubmit, isLoading }) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onSubmit(query);
      setQuery('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full relative">
      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message LexMind..."
        disabled={isLoading}
        className="w-full font-sans text-[0.88rem] sm:text-[0.95rem] resize-none bg-white/5 border border-white/10 rounded-xl text-[var(--parchment)] p-3 sm:p-4 pr-12 sm:pr-14 leading-relaxed focus:outline-none focus:border-[var(--gold)]/50 focus:bg-white/10 transition-colors max-h-36 sm:max-h-48 shadow-lg scrollbar-thin"
        rows="2"
      />
      <button
        type="submit"
        disabled={isLoading || !query.trim()}
        className="absolute right-2.5 sm:right-3 bottom-3 sm:bottom-4 p-1.5 sm:p-2 rounded-lg bg-[var(--gold)] text-[var(--ink)] transition-all hover:bg-[#d4b036] disabled:bg-[var(--gold)]/30 disabled:text-white/30 disabled:cursor-not-allowed active:scale-90"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 sm:w-5 sm:h-5">
          <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
        </svg>
      </button>
    </form>
  );
}
