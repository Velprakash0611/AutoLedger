import { motion } from 'framer-motion';

export default function EfficiencyGauge({ value = null, unit = 'km/L', max = 70 }) {
  const numeric = value != null ? Number(value) : 0;
  const pct = Math.max(0, Math.min(1, numeric / max));
  const radius = 56;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center justify-center">
      <svg viewBox="0 0 150 92" className="w-44 h-28 overflow-visible">
        <defs>
          <linearGradient id="neonGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--neon-emerald)" />
            <stop offset="55%" stopColor="var(--neon-amber)" />
            <stop offset="100%" stopColor="var(--neon-blue)" />
          </linearGradient>
          <filter id="gaugeGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Track */}
        <path
          d="M 19 76 A 56 56 0 0 1 131 76"
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="12"
          strokeLinecap="round"
        />

        {/* Animated Neon Progress Arc */}
        <motion.path
          d="M 19 76 A 56 56 0 0 1 131 76"
          fill="none"
          stroke="url(#neonGaugeGrad)"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: value != null ? dashOffset : circumference }}
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
          filter="url(#gaugeGlow)"
        />

        {/* Readout */}
        <text
          x="75"
          y="64"
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          fill="var(--text-primary)"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {value != null ? numeric.toFixed(1) : '—'}
        </text>
        <text
          x="75"
          y="80"
          textAnchor="middle"
          fontSize="11"
          fontWeight="600"
          fill="var(--text-muted)"
        >
          {unit}
        </text>
      </svg>
    </div>
  );
}
