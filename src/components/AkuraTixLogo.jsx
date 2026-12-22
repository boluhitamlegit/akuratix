import React from 'react';
import { motion } from 'framer-motion';

export default function AkuraTixLogo({ running = false, online = false }) {
  const dotColor = !online ? '#f43f5e' : running ? '#22c55e' : '#FFC700';

  return (
    <motion.div
      whileHover={{ rotate: -4, scale: 1.04 }}
      transition={{ type: 'spring', stiffness: 400, damping: 18 }}
      className="relative w-11 h-11 shrink-0 select-none"
    >
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[2px_2px_0px_#111111]">
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="13"
          fill="#111111"
          stroke="#111111"
          strokeWidth="3"
        />
        {/* Crosshair presisi */}
        <path
          d="M11 32 H18 M46 32 H53 M32 9 V15 M32 49 V55"
          stroke="#FFC700"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.55"
        />
        <text
          x="32"
          y="40"
          textAnchor="middle"
          className="font-pixel"
          fontWeight="700"
          fontSize="21"
          fill="#FFC700"
        >
          AX
        </text>
        <circle
          cx="51"
          cy="13"
          r="6"
          fill={dotColor}
          stroke="#111111"
          strokeWidth="2.5"
        />
      </svg>
    </motion.div>
  );
}