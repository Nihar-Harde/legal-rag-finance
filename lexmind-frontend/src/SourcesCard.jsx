import React from 'react';
import { motion } from 'framer-motion';

export default function SourcesCard({ sources, topK }) {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="bg-white/5 border border-[var(--gold)]/15 border-l-4 border-l-[#6a9fc0] rounded-sm p-4 sm:p-7 mb-3 sm:mb-4 shadow-md w-full"
    >
      <p className="font-mono text-[0.65rem] sm:text-xs font-semibold uppercase tracking-widest text-[var(--gold)] mb-3 sm:mb-5">
        Retrieved Passages · {sources.length} Sources · Top-K={topK}
      </p>

      <div className="flex flex-col gap-3 sm:gap-5">
        {sources.map((source, index) => (
          <motion.div
            key={index}
            initial={{ x: -10, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: index * 0.1, duration: 0.4 }}
          >
            <p className="font-mono text-[0.65rem] sm:text-xs text-[var(--fog)] mb-2 break-words">
              → <span className="text-[var(--parchment)] font-medium">{source.source}</span> | {source.original_file}
            </p>

            <div className="h-1 bg-white/10 rounded-sm overflow-hidden mb-1.5 w-full">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${source.similarity_score * 100}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full bg-[var(--gold)] rounded-sm"
              />
            </div>

            <p className="font-mono text-[0.6rem] sm:text-[0.65rem] text-[var(--gold)] font-semibold text-right m-0">
              Relevance {(source.similarity_score * 100).toFixed(1)}%
            </p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
