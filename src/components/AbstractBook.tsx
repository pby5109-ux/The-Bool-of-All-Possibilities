/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { motion } from "motion/react";

interface AbstractBookProps {
  glowColor?: string;
  isGenerating?: boolean;
  onClick?: () => void;
}

export default function AbstractBook({
  glowColor = "#B45309",
  isGenerating = false,
  onClick
}: AbstractBookProps) {
  return (
    <div
      onClick={onClick}
      className="relative flex items-center justify-center cursor-pointer group"
      style={{ width: "260px", height: "260px" }}
      id="abstract-book-container"
    >
      {/* Background Breathing Portal Halo */}
      <motion.div
        className="absolute inset-0 rounded-full blur-3xl opacity-35 transition-all duration-1000"
        style={{
          background: `radial-gradient(circle, ${glowColor} 0%, rgba(0,0,0,0) 70%)`,
        }}
        animate={{
          scale: isGenerating ? [1, 1.25, 0.95, 1.1, 1] : [1, 1.08, 1],
          opacity: isGenerating ? [0.35, 0.7, 0.25, 0.5, 0.35] : [0.3, 0.45, 0.3],
        }}
        transition={{
          duration: isGenerating ? 3.5 : 6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />

      {/* Orbiting Celestial Dot */}
      <div className="absolute inset-0 animate-orbit pointer-events-none">
        <div
          className="w-1.5 h-1.5 rounded-full transition-colors duration-1000"
          style={{
            backgroundColor: glowColor,
            boxShadow: `0 0 10px ${glowColor}, 0 0 20px ${glowColor}`,
          }}
        />
      </div>

      {/* Inner sacred SVG lines */}
      <motion.svg
        viewBox="0 0 200 200"
        className="w-48 h-48 relative z-10 transition-transform duration-500 group-hover:scale-105"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        animate={{
          y: [0, -4, 0],
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        id="book_svg_canvas"
      >
        {/* Outer Sacred Geometry Circles */}
        <circle
          cx="100"
          cy="100"
          r="84"
          className="stroke-neutral-800"
          strokeWidth="0.5"
          strokeDasharray="4 6"
        />
        <circle
          cx="100"
          cy="100"
          r="76"
          className="stroke-neutral-700/60"
          strokeWidth="0.5"
        />

        {/* Dynamic Glowing Oracle Core */}
        <motion.circle
          cx="100"
          cy="100"
          r="6"
          fill={glowColor}
          animate={{
            r: isGenerating ? [6, 12, 4, 8, 6] : [5, 7.5, 5],
            opacity: isGenerating ? [1, 0.4, 0.9, 0.6, 1] : [0.7, 1, 0.7],
          }}
          transition={{
            duration: isGenerating ? 2.5 : 4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            filter: `drop-shadow(0 0 6px ${glowColor})`,
          }}
        />

        {/* Abstract Floating Book Wings - Left Page */}
        <motion.path
          d="M100 135 C75 130, 48 138, 40 115 C34 94, 52 75, 76 75 C88 75, 96 82, 100 88"
          className="stroke-neutral-400 group-hover:stroke-neutral-200 transition-colors duration-500"
          strokeWidth="1.2"
          animate={{
            d: isGenerating
              ? [
                  "M100 135 C75 130, 48 138, 40 115 C34 94, 52 75, 76 75 C88 75, 96 82, 100 88",
                  "M100 133 C70 126, 43 133, 38 110 C32 89, 50 71, 74 71 C86 71, 95 78, 100 84",
                  "M100 135 C75 130, 48 138, 40 115 C34 94, 52 75, 76 75 C88 75, 96 82, 100 88"
                ]
              : undefined,
          }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Abstract Floating Book Wings - Right Page */}
        <motion.path
          d="M100 135 C125 130, 152 138, 160 115 C166 94, 148 75, 124 75 C112 75, 104 82, 100 88"
          className="stroke-neutral-400 group-hover:stroke-neutral-200 transition-colors duration-500"
          strokeWidth="1.2"
          animate={{
            d: isGenerating
              ? [
                  "M100 135 C125 130, 152 138, 160 115 C166 94, 148 75, 124 75 C112 75, 104 82, 100 88",
                  "M100 133 C130 126, 157 133, 162 110 C168 89, 150 71, 126 71 C114 71, 105 78, 100 84",
                  "M100 135 C125 130, 152 138, 160 115 C166 94, 148 75, 124 75 C112 75, 104 82, 100 88"
                ]
              : undefined,
          }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
        />

        {/* Central Spines / Floating Stars */}
        <line x1="100" y1="88" x2="100" y2="155" className="stroke-neutral-600" strokeWidth="0.75" />
        
        {/* Subtle Constellation Nodes */}
        <circle cx="45" cy="85" r="1.5" className="fill-neutral-600 opacity-60" />
        <circle cx="155" cy="85" r="1.5" className="fill-neutral-600 opacity-60" />
        <circle cx="165" cy="140" r="1" className="fill-neutral-600 opacity-40" />
        <circle cx="35" cy="140" r="1" className="fill-neutral-600 opacity-40" />
      </motion.svg>

      {/* Touch to Consult / Action guide label underneath */}
      <div className="absolute bottom-4 text-neutral-500 text-xs tracking-wider opacity-60 group-hover:opacity-90 transition-opacity uppercase font-sans font-medium">
        {isGenerating ? "正在翻开..." : "轻触翻开"}
      </div>
    </div>
  );
}
