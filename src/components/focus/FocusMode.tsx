import { AnimatePresence, motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { useFocusTimer, formatTime } from './useFocusTimer';
import { Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react';
import { useEffect } from 'react';

export function FocusMode() {
  const { focusOpen, setFocusOpen, getDay } = useDayStore();
  const { phase, remaining, duration, cyclesDone, running, toggle, reset, skip } = useFocusTimer();
  const todayKey = new Date().toISOString().slice(0, 10);
  const day = getDay(todayKey);
  const todayMinutes = day.focusMinutes ?? 0;

  const progress = duration > 0 ? 1 - remaining / duration : 0;
  const size = 360;
  const stroke = 6;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = progress * circumference;

  useEffect(() => {
    if (!focusOpen) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === ' ') { e.preventDefault(); toggle(); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusOpen, toggle]);

  return (
    <AnimatePresence>
      {focusOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-[70] bg-ink-950/95 backdrop-blur-2xl flex flex-col items-center justify-center"
        >
          {/* Ambient glow */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[640px] rounded-full bg-accent-500/10 blur-3xl animate-breathe" />
          </div>

          <button
            onClick={() => setFocusOpen(false)}
            className="absolute top-6 right-6 p-2.5 rounded-full bg-white/5 hover:bg-white/10 transition"
            aria-label="Close focus mode"
          >
            <X size={18} />
          </button>

          <div className="relative text-center">
            <div className="text-[10px] uppercase tracking-[0.32em] text-accent-300 mb-3">
              {phase === 'idle' ? 'Ready' : phase === 'focus' ? 'Deep focus' : 'Short break'}
            </div>

            <div className="relative grid place-items-center" style={{ width: size, height: size }}>
              <svg width={size} height={size} className="-rotate-90 absolute inset-0">
                <defs>
                  <linearGradient id="focusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="rgb(var(--accent-400))" />
                    <stop offset="100%" stopColor="rgb(var(--accent-700))" />
                  </linearGradient>
                </defs>
                <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={stroke} />
                <motion.circle
                  cx={size/2} cy={size/2} r={radius} fill="none"
                  stroke="url(#focusGrad)" strokeWidth={stroke} strokeLinecap="round"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: circumference - dash }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                />
              </svg>
              <div className="relative">
                <div className="font-serif text-[88px] leading-none tabular-nums tracking-tight">
                  {formatTime(remaining)}
                </div>
                <div className="mt-3 text-xs text-ink-400">
                  {phase === 'idle'
                    ? 'Press play to begin 25 minutes of deep work.'
                    : phase === 'focus'
                    ? `Cycle ${cyclesDone + 1} · stay with one thing`
                    : 'Step back · breathe · reset'}
                </div>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                onClick={reset}
                className="size-12 grid place-items-center rounded-full bg-white/5 hover:bg-white/10 transition"
                aria-label="Reset"
              ><RotateCcw size={16} /></button>

              <button
                onClick={toggle}
                className="size-16 grid place-items-center rounded-full bg-gradient-to-b from-accent-500 to-accent-700 shadow-glow hover:scale-105 transition-transform"
                aria-label={running ? 'Pause' : 'Start'}
              >
                {running ? <Pause size={22} /> : <Play size={22} className="translate-x-0.5" />}
              </button>

              <button
                onClick={skip}
                className="size-12 grid place-items-center rounded-full bg-white/5 hover:bg-white/10 transition"
                aria-label="Skip"
              ><SkipForward size={16} /></button>
            </div>

            <div className="mt-8 flex items-center justify-center gap-6 text-[11px] text-ink-400">
              <span>Cycles today · <span className="text-ink-100 font-medium">{cyclesDone}</span></span>
              <span className="w-px h-3 bg-white/10" />
              <span>Focused minutes · <span className="text-ink-100 font-medium">{todayMinutes}</span></span>
              <span className="w-px h-3 bg-white/10" />
              <span className="hidden md:inline">Spacebar = play/pause</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
