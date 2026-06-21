import React, { useState } from 'react';

export default function Sidebar({
  clearChat,
  userType, setUserType,
  sourceFilter, setSourceFilter,
  responseLanguage, setResponseLanguage,
  topK, setTopK,
  isLoading
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle button — fixed bottom-left */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed bottom-4 left-4 z-[200] w-11 h-11 rounded-full bg-[var(--gold)] text-[var(--ink)] shadow-lg flex items-center justify-center transition-transform active:scale-90"
        aria-label="Toggle sidebar"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          ) : (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75" />
          )}
        </svg>
      </button>

      {/* Mobile backdrop overlay */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 z-[149] backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar panel */}
      <div className={`
        fixed md:relative z-[150] top-0 left-0 h-full
        w-[280px] md:w-64
        bg-[#0a0a0a] border-r border-[var(--gold)]/20
        flex flex-col pt-6 shrink-0
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
      `}>
        {/* Mobile close button inside sidebar */}
        <button
          onClick={() => setIsOpen(false)}
          className="md:hidden absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 text-[var(--fog)] flex items-center justify-center hover:bg-white/20 transition-colors"
          aria-label="Close sidebar"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="px-4 mb-6">
          <button
            onClick={clearChat}
            disabled={isLoading}
            className="w-full py-2.5 px-4 font-sans text-sm font-semibold border border-[var(--gold)]/40 rounded bg-[var(--gold)]/10 text-[var(--gold)] transition-all hover:bg-[var(--gold)]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
            New Chat
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4">
          <p className="font-mono text-[0.65rem] uppercase tracking-widest text-[var(--fog)] mb-4 pl-1">Configuration</p>
          
          {/* User Type */}
          <div className="mb-5">
            <label className="block font-mono text-[0.6rem] uppercase tracking-widest text-[var(--fog)] mb-2 pl-1">User Type</label>
            <div className="flex bg-black/40 rounded p-1 border border-white/5">
              {['general', 'professional'].map((type) => (
                <button
                  key={type}
                  onClick={() => { setUserType(type); }}
                  disabled={isLoading}
                  className={`flex-1 py-1.5 px-2 text-[0.65rem] font-mono uppercase tracking-wider rounded transition-all ${userType === type ? 'bg-[var(--gold)] text-black font-bold shadow-sm' : 'text-[var(--fog)] hover:text-white'} disabled:opacity-50`}
                >
                  {type === 'general' ? 'General' : 'Pro'}
                </button>
              ))}
            </div>
          </div>

          {/* Source Filter */}
          <div className="mb-5">
            <label className="block font-mono text-[0.6rem] uppercase tracking-widest text-[var(--fog)] mb-2 pl-1">Source Filter</label>
            <select
              value={sourceFilter || ''}
              onChange={(e) => setSourceFilter(e.target.value || null)}
              disabled={isLoading}
              className="w-full bg-black/40 border border-white/10 rounded text-[var(--parchment)] text-xs p-2 focus:outline-none focus:border-[var(--gold)]/50 appearance-none disabled:opacity-50"
            >
              <option value="">All Sources</option>
              <option value="SEBI">SEBI</option>
              <option value="RBI">RBI</option>
              <option value="Banking Regulation Act">Banking Reg Act</option>
              <option value="PMLA">PMLA</option>
            </select>
          </div>

          {/* Language */}
          <div className="mb-5">
            <label className="block font-mono text-[0.6rem] uppercase tracking-widest text-[var(--fog)] mb-2 pl-1">Response Lang</label>
            <div className="grid grid-cols-3 gap-1 bg-black/40 rounded p-1 border border-white/5">
              {['en', 'hi', 'mr'].map((lang) => (
                <button
                  key={lang}
                  onClick={() => { setResponseLanguage(lang); }}
                  disabled={isLoading}
                  className={`py-1.5 px-1 text-[0.65rem] font-mono uppercase tracking-wider rounded transition-all ${responseLanguage === lang ? 'bg-[var(--gold)] text-black font-bold' : 'text-[var(--fog)] hover:text-white'} disabled:opacity-50`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Top K */}
          <div className="mb-5">
            <label className="flex justify-between items-center font-mono text-[0.6rem] uppercase tracking-widest text-[var(--fog)] mb-2 pl-1">
              <span>Passages</span>
              <span className="text-[var(--gold)] font-bold">{topK}</span>
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={topK}
              onChange={(e) => setTopK(parseInt(e.target.value))}
              disabled={isLoading}
              className="w-full h-1 accent-[var(--gold)] bg-white/10 rounded-full appearance-none disabled:opacity-50 cursor-pointer"
            />
          </div>
        </div>

        <div className="p-4 border-t border-[var(--gold)]/10 text-center">
          <p className="font-mono text-[0.6rem] text-[var(--fog)]">LexMind RAG Engine</p>
        </div>
      </div>
    </>
  );
}
