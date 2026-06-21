import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ChunksCard({ sources }) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="bg-white/5 border border-[var(--gold)]/15 border-l-4 border-l-[var(--gold)] rounded-sm p-4 sm:p-7 mb-3 sm:mb-4 shadow-md w-full"
    >
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`inline-flex items-center gap-2 border border-[var(--gold)]/30 rounded-sm cursor-pointer text-[var(--gold)] font-mono text-[0.6rem] sm:text-[0.7rem] font-semibold uppercase tracking-widest py-1.5 px-3 sm:px-4 transition-all bg-transparent hover:border-[var(--gold)] hover:bg-[var(--gold)]/10 ${isExpanded ? 'mb-3 sm:mb-4' : 'mb-0'}`}
      >
        <span className="w-4 text-center">{isExpanded ? '−' : '+'}</span>
        Show Source Excerpts
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-4 sm:gap-5 pt-2">
              {sources.map((source, index) => (
                <motion.div
                  key={index}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <h3 className="font-mono text-[0.65rem] sm:text-[0.72rem] font-semibold text-[var(--gold)] uppercase tracking-widest m-0 mb-2 sm:mb-3 block">
                    {source.source}
                  </h3>
                  <pre className="bg-black/30 p-3 sm:p-4 font-mono text-[0.65rem] sm:text-[0.72rem] leading-relaxed text-[var(--fog)] border-l-2 border-[var(--gold)]/20 rounded-sm m-0 whitespace-pre-wrap break-words overflow-x-auto">
                    {source.text}
                  </pre>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
