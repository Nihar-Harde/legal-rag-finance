import React, { useState, useEffect } from 'react';

export default function LoadingState() {
  const states = [
    'retrieving chunks...',
    'ranking passages...',
    'generating response...',
    'verifying citations...',
  ];
  const [currentState, setCurrentState] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentState((prev) => (prev + 1) % states.length);
    }, 600);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex justify-center items-center py-12 px-8 gap-3">
      <span className="inline-block w-2 h-2 rounded-full bg-[var(--gold)] animate-pulse" />
      <span className="font-mono text-[0.85rem] text-[var(--gold)] lowercase tracking-wide animate-pulse">
        {states[currentState]}
      </span>
    </div>
  );
}
