import { motion } from 'motion/react';
import { useState } from 'react';

export function BisEmblem() {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="relative flex items-center justify-center w-full h-full min-h-[360px] lg:min-h-[460px]">
      <motion.div
        key={replayKey}
        initial={{ y: -140, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-[440px] aspect-square flex items-center justify-center"
      >
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          aria-label="Bureau of Indian Standards and ISI Standard Mark architectural emblem"
          title="Bureau of Indian Standards · ISI Standard Mark"
          className="group relative w-full h-full flex items-center justify-center rounded-2xl border border-white/15 bg-[#0F0F0F] p-8 transition-colors duration-200 hover:border-white/30 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
        >
          {/* Architectural drafting frame ticks */}
          <span className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-white/40" />
          <span className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r border-white/40" />
          <span className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-white/40" />
          <span className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-white/40" />

          <svg
            viewBox="0 0 360 360"
            className="w-full h-full text-white transition-transform duration-300 group-hover:scale-[1.02]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Official Monochrome White BIS and ISI Emblem"
          >
            {/* Outer Precision Calibration Ring */}
            <circle cx="180" cy="170" r="136" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
            <circle cx="180" cy="170" r="122" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.25" strokeDasharray="4 6" />
            <circle cx="180" cy="170" r="108" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.75" />

            {/* Crosshair Axes */}
            <line x1="180" y1="22" x2="180" y2="54" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
            <line x1="180" y1="286" x2="180" y2="318" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
            <line x1="32" y1="170" x2="64" y2="170" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
            <line x1="296" y1="170" x2="328" y2="170" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />

            {/* Bureau of Indian Standards Architectural Triangle & Balance Geometry */}
            <path
              d="M180 76 L262 218 H98 Z"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M180 96 L242 206 H118 Z"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeLinejoin="round"
            />

            {/* Precision Caliper & ISI Standard Mark Core */}
            <rect
              x="128"
              y="142"
              width="104"
              height="54"
              rx="4"
              fill="#0B0B0B"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            {/* Top and Bottom ISI Structural Bars */}
            <line x1="138" y1="150" x2="222" y2="150" stroke="currentColor" strokeWidth="2.4" />
            <line x1="138" y1="188" x2="222" y2="188" stroke="currentColor" strokeWidth="2.4" />

            {/* Geometric ISI Monogram */}
            <text
              x="180"
              y="177"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="800"
              fontSize="26"
              letterSpacing="6"
            >
              ISI
            </text>

            {/* Institutional Monospace Legend */}
            <text
              x="180"
              y="248"
              textAnchor="middle"
              fill="currentColor"
              fillOpacity="0.88"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="500"
              fontSize="9.5"
              letterSpacing="2.2"
            >
              BUREAU OF INDIAN STANDARDS
            </text>

            <text
              x="180"
              y="338"
              textAnchor="middle"
              fill="currentColor"
              fillOpacity="0.55"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="400"
              fontSize="9"
              letterSpacing="1.8"
            >
              MANAK BHAVAN · CRS &amp; ISI MARK
            </text>
          </svg>
        </button>
      </motion.div>
    </div>
  );
}
