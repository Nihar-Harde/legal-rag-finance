import React from 'react';
import { motion } from 'framer-motion';

export default function ErrorCard({ error }) {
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
        fontSize: '0.72rem',
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.15em',
        color: 'var(--crimson)',
        margin: 0,
        marginBottom: '0.75rem',
      }}>
        Error
      </p>
      <p style={{
        color: 'var(--parchment)',
        lineHeight: 1.6,
        margin: 0,
        fontSize: '0.95rem',
      }}>
        {error.message}
      </p>
    </motion.div>
  );
}
