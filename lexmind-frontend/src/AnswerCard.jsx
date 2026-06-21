import React from 'react';
import { motion } from 'framer-motion';
import MarkdownContent from './MarkdownContent';

export default function AnswerCard({ answer, userType, responseLanguage }) {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      className="bg-white/5 border border-[var(--gold)]/15 border-l-4 border-l-[var(--gold)] rounded-sm p-4 sm:p-7 mb-3 sm:mb-4 shadow-md w-full"
    >
      <p className="font-mono text-[0.65rem] sm:text-xs font-semibold uppercase tracking-widest text-[var(--gold)] mb-3 sm:mb-5">
        Legal Analysis · {responseLanguage?.toUpperCase() || 'EN'}
      </p>

      {userType === 'professional' && (
        <div className="inline-block font-mono text-[0.55rem] sm:text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-[var(--crimson)] border border-[var(--crimson)] px-2 py-1 rounded-[1px] mb-3 sm:mb-4">
          Professional Mode
        </div>
      )}
      {userType === 'general' && (
        <div className="inline-block font-mono text-[0.55rem] sm:text-[0.6rem] font-semibold uppercase tracking-[0.1em] text-[var(--gold)] border border-[var(--gold)] px-2 py-1 rounded-[1px] mb-3 sm:mb-4">
          Simplified
        </div>
      )}

      {answer ? (
        <MarkdownContent content={answer} />
      ) : (
        <div className="flex gap-2 items-center text-[var(--gold)]/60">
          <motion.div 
            animate={{ opacity: [0.3, 1, 0.3] }} 
            transition={{ repeat: Infinity, duration: 1.5 }}
            className="w-2 h-2 rounded-full bg-[var(--gold)]/60" 
          />
          <motion.div 
            animate={{ opacity: [0.3, 1, 0.3] }} 
            transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
            className="w-2 h-2 rounded-full bg-[var(--gold)]/60" 
          />
          <motion.div 
            animate={{ opacity: [0.3, 1, 0.3] }} 
            transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }}
            className="w-2 h-2 rounded-full bg-[var(--gold)]/60" 
          />
        </div>
      )}
    </motion.div>
  );
}
