import React from 'react';
import { motion } from 'framer-motion';

export default function About() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.6 },
    },
  };

  return (
    <motion.section
      id="about-section"
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true }}
      variants={containerVariants}
      className="max-w-6xl mx-auto py-4 sm:py-6 px-3 sm:px-8 pb-20 sm:pb-6"
    >
      <div className="border-t border-[var(--gold)]/20 pt-4 mb-4" />

      <motion.div variants={itemVariants}>
        <h2 className="font-serif text-2xl sm:text-4xl font-bold text-white mb-3 sm:mb-4">
          About <span className="text-[var(--gold)]">LexMind</span>
        </h2>

        <p className="text-sm sm:text-base text-[var(--parchment)] leading-relaxed mb-6 sm:mb-8 max-w-4xl">
          LexMind is a Retrieval-Augmented Generation (RAG) system designed to make Indian financial regulations more accessible. Query our comprehensive database of regulatory documents and receive accurate, contextual responses in multiple languages.
        </p>
      </motion.div>

      <motion.div variants={itemVariants} className="mb-8 sm:mb-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8">
          {[
            { number: '12', label: 'PDFs' },
            { number: '1900+', label: 'Chunks' },
            { number: '4', label: 'Sources' },
            { number: '3', label: 'Languages' },
          ].map((stat, idx) => (
            <div key={idx} className="text-center">
              <div className="font-serif text-2xl sm:text-4xl font-bold text-[var(--gold)] mb-1 sm:mb-2">
                {stat.number}
              </div>
              <div className="font-mono text-[0.6rem] sm:text-[0.65rem] font-semibold uppercase tracking-widest text-[var(--fog)]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div variants={itemVariants}>
        <h3 className="font-serif text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4">
          Technology Stack
        </h3>

        <div className="flex flex-wrap gap-2 sm:gap-3">
          {['FastAPI', 'ChromaDB', 'Groq LLaMA 3.1', 'RAGAS 0.4.3', 'paraphrase-multilingual-MiniLM-L12-v2'].map((tag, index) => (
            <motion.div
              key={index}
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              transition={{ delay: index * 0.05 }}
              className="font-mono text-[0.6rem] sm:text-[0.68rem] font-medium border border-[var(--gold)]/30 text-[var(--gold-light)] bg-[var(--gold)]/5 py-1 sm:py-1.5 px-2 sm:px-3 rounded-sm inline-block"
            >
              {tag}
            </motion.div>
          ))}
        </div>
      </motion.div>
    </motion.section>
  );
}
