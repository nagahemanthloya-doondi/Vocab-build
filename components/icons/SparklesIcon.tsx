
import React from 'react';

export const SparklesIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.293 2.293a1 1 0 010 1.414L10 12l-2.293-2.293a1 1 0 010-1.414L11 5z"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19 19l-2.293-2.293a1 1 0 00-1.414 0L14 18l2.293 2.293a1 1 0 001.414 0L19 19z"
    />
  </svg>
);
