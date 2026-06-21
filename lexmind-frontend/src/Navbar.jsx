import React from 'react';

export default function Navbar() {
  const docsUrl = new URL('/docs', import.meta.env.VITE_API_URL || 'http://localhost:8000').href;

  const handleAbout = () => {
    const aboutSection = document.getElementById('about-section');
    if (aboutSection) {
      aboutSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="sticky top-0 z-[100] bg-[var(--ink)] border-b border-[var(--gold)]/20 py-3 px-4 sm:py-5 sm:px-8 flex justify-between items-center">
      <button 
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="flex items-baseline bg-transparent border-none p-0 cursor-pointer"
      >
        <span className="font-serif text-2xl sm:text-3xl font-black text-[var(--gold)] tracking-tight">
          Lex
        </span>
        <span className="font-serif text-2xl sm:text-3xl text-[var(--parchment)] tracking-tight">
          Mind
        </span>
      </button>

      <div className="flex gap-2 sm:gap-3 items-center">
        <button
          onClick={handleAbout}
          className="font-mono text-[0.6rem] sm:text-[0.7rem] font-medium uppercase tracking-widest py-1 px-2.5 sm:px-3.5 border border-[var(--gold)]/30 rounded-sm text-[var(--fog)] bg-transparent cursor-pointer transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] hover:bg-[var(--gold)]/10"
        >
          About
        </button>
        <a
          href={docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[0.6rem] sm:text-[0.7rem] font-medium uppercase tracking-widest py-1 px-2.5 sm:px-3.5 border border-[var(--gold)]/30 rounded-sm text-[var(--fog)] inline-block transition-all hover:border-[var(--gold)] hover:text-[var(--gold)] hover:bg-[var(--gold)]/10"
        >
          API Docs
        </a>
      </div>
    </nav>
  );
}
