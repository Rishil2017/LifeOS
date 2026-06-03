import { motion } from 'framer-motion';

/**
 * Three concentric rings — one per phase of the 369 ritual. Each fills
 * independently as the user completes that section. Designed to feel like
 * an Apple Activity ring: tactile, precise, satisfying to close.
 */
export function ThreeSixNineRing({
  morning, afternoon, night, size = 168, stroke = 10,
}: {
  morning: number;   // 0..1
  afternoon: number; // 0..1
  night: number;     // 0..1
  size?: number;
  stroke?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const rOuter  = (size - stroke) / 2;           // Night
  const rMiddle = rOuter - (stroke + 6);         // Afternoon
  const rInner  = rMiddle - (stroke + 6);        // Morning

  const cOuter  = 2 * Math.PI * rOuter;
  const cMiddle = 2 * Math.PI * rMiddle;
  const cInner  = 2 * Math.PI * rInner;

  const allDone = morning >= 1 && afternoon >= 1 && night >= 1;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90 absolute inset-0">
        <defs>
          <linearGradient id="ring-morning" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#f97316" />
            <stop offset="100%" stopColor="#fb923c" />
          </linearGradient>
          <linearGradient id="ring-afternoon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#facc15" />
          </linearGradient>
          <linearGradient id="ring-night" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="rgb(var(--accent-500))" />
            <stop offset="100%" stopColor="rgb(var(--accent-700))" />
          </linearGradient>
        </defs>

        {/* Tracks */}
        <circle cx={cx} cy={cy} r={rOuter}  fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle cx={cx} cy={cy} r={rMiddle} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
        <circle cx={cx} cy={cy} r={rInner}  fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />

        {/* Night (outer) */}
        <motion.circle
          cx={cx} cy={cy} r={rOuter} fill="none" stroke="url(#ring-night)"
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={cOuter}
          initial={{ strokeDashoffset: cOuter }}
          animate={{ strokeDashoffset: cOuter - Math.max(0, Math.min(1, night)) * cOuter }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        />
        {/* Afternoon (middle) */}
        <motion.circle
          cx={cx} cy={cy} r={rMiddle} fill="none" stroke="url(#ring-afternoon)"
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={cMiddle}
          initial={{ strokeDashoffset: cMiddle }}
          animate={{ strokeDashoffset: cMiddle - Math.max(0, Math.min(1, afternoon)) * cMiddle }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
        />
        {/* Morning (inner) */}
        <motion.circle
          cx={cx} cy={cy} r={rInner} fill="none" stroke="url(#ring-morning)"
          strokeWidth={stroke} strokeLinecap="round" strokeDasharray={cInner}
          initial={{ strokeDashoffset: cInner }}
          animate={{ strokeDashoffset: cInner - Math.max(0, Math.min(1, morning)) * cInner }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
        />
      </svg>

      <div className="relative text-center">
        <div className="font-serif text-[34px] leading-none tracking-tight">3·6·9</div>
        <div className="mt-1.5 text-[9px] uppercase tracking-[0.22em] text-ink-400">
          {allDone ? 'Day closed' : 'Alignment'}
        </div>
      </div>
    </div>
  );
}
