import { AnimatePresence, motion } from 'framer-motion';
import { Pause, Play } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { formatTime, useFocusTimer } from './useFocusTimer';
import { cn } from '@/lib/utils';

export function FocusPill() {
  const { phase, remaining, running, toggle } = useFocusTimer();
  const { focusOpen, setFocusOpen } = useDayStore();

  const visible = phase !== 'idle' && !focusOpen;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.95 }}
          transition={{ type: 'spring', damping: 28, stiffness: 280 }}
          className="fixed left-1/2 -translate-x-1/2 bottom-5 z-40 hidden md:block"
        >
          <button
            onClick={() => setFocusOpen(true)}
            className={cn(
              'flex items-center gap-3 px-4 py-2.5 rounded-full glass-strong shadow-panel',
              'border border-white/10 hover:border-accent-500/40 transition',
            )}
          >
            <span
              className={cn(
                'size-2 rounded-full',
                phase === 'focus' ? 'bg-accent-400 animate-pulse' : 'bg-emerald-400',
              )}
            />
            <span className="text-[11px] uppercase tracking-wider text-ink-300">
              {phase === 'focus' ? 'Focus' : 'Break'}
            </span>
            <span className="font-mono text-sm tabular-nums">{formatTime(remaining)}</span>
            <button
              onClick={(e) => { e.stopPropagation(); toggle(); }}
              className="size-7 grid place-items-center rounded-full bg-white/5 hover:bg-white/10"
              aria-label={running ? 'Pause' : 'Resume'}
            >
              {running ? <Pause size={12} /> : <Play size={12} />}
            </button>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
