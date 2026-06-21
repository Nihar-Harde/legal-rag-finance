import React from 'react';
import { motion } from 'framer-motion';
import SourcesCard from './SourcesCard';
import AnswerCard from './AnswerCard';
import ChunksCard from './ChunksCard';
import DisclaimerCard from './DisclaimerCard';

export default function ResponsePanel({ content, sources, topK, userType, responseLanguage }) {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      },
    },
  };

  return (
    <motion.section
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="w-full flex flex-col gap-4 py-4"
    >
      {sources && <SourcesCard sources={sources} topK={topK} />}
      <AnswerCard answer={content} userType={userType} responseLanguage={responseLanguage} />
      {sources && <ChunksCard sources={sources} />}
      <DisclaimerCard />
    </motion.section>
  );
}
