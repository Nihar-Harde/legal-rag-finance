import React from 'react';
import { motion } from 'framer-motion';

export default function DisclaimerCard() {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        border: '1px solid rgba(201, 162, 39, 0.15)',
        borderLeft: '3px solid var(--crimson)',
        borderRadius: '2px',
        padding: '1.75rem',
        marginBottom: '1rem',
      }}
    >
      <p style={{
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: '0.65rem',
        color: 'rgba(213, 205, 192, 0.5)',
        lineHeight: 1.6,
        margin: 0,
      }}>
        This information is for educational purposes only and does not constitute legal advice. Consult a qualified legal professional for your specific situation.
      </p>
    </motion.div>
  );
}
