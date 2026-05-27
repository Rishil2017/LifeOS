import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check, Play, Pause } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { format } from 'date-fns';
import { useFocusTimer, formatTime } from '@/components/focus/useFocusTimer';
import { cn } from '@/lib/utils';

/**
 * Distraction-free execution mode. Shows today's *most important* signals:
 * the identity you're holding, today's top 3 open tasks, your habits, and a
 * focus timer — nothing else. Built for hour-long deep sessions.
 */
export function LockInMode() {
  const {
    lockInOpen, setLockInOpen,
    futureSelf,
    getDay, updateDay,
    habits, isHabitDone, toggleHabit, streakFor,
  } = useDayStore();

  const todayKey = dkey(new Date());
  const day = getDay(todayKey);

  // Pick one identity statement to anchor. Cycles slowly so it doesn't feel static.
  const pinned = futureSelf.identityStatements.filter((s) => s.pinned);
  const pool = pinned.length ? pinned : futureSelf.identityStatements;
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!lockInOpen || pool.length <= 1) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % pool.length), 12000);
    return () => window.clearInterval(t);
  }, [lockInOpen, pool.length]);
  const anchor = pool[idx % Math.max(1, pool.length)];

  const focus = useFocusTimer();

  // Top 3 open tasks
  const topTasks = useMemo(() => day.tasks.filter((t) => !t.done).slice(0, 3), [day.tasks]);

  function toggleTask(id: string) {
    updateDay(todayKey, (d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }

  const now = new Date();
  const time = format(now, 'HH:mm');
  const date = format(now, 'EEEE · MMM d');

  return (
    <AnimatePresence>
      {lockInOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="fixed inset-0 z-[75] overflow-hidden bg-ink-950"
        >
          {/* Sharper, more focused ambient than visualization */}
          <div className="absolute inset-0 bg-gradient-to-br from-ink-900/40 via-ink-950 to-ink-950" />
          <motion.div
            animate={{ opacity: [0.3, 0.55, 0.3] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-40 right-1/4 size-[480px] rounded-full bg-accent-600/15 blur-[120px]"
          />

          <button
            onClick={() => setLockInOpen(false)}
            className="absolute top-6 right-6 z-10 p-2.5 rounded-full bg-white/5 hover:bg-white/10 transition"
            aria-label="Close"
          ><X size={18} /></button>

          <div className="absolute top-6 left-6 z-10 text-[10px] uppercase tracking-[0.32em] text-accent-300/80">
            Lock-In
          </div>

          {/* Main grid */}
          <div className="relative h-full w-full grid place-items-center px-6 md:px-10">
            <div className="w-full max-w-[1100px] grid lg:grid-cols-[1fr_360px] gap-8 lg:gap-12 items-center">

              {/* Left: Identity + time + tasks */}
              <div>
                <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400 mb-2">{date}</div>
                <div className="font-serif text-7xl md:text-8xl leading-none tracking-tight tabular-nums">
                  {time}
                </div>

                {anchor && (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={anchor.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                      className="mt-8 max-w-2xl"
                    >
                      <div className="text-[10px] uppercase tracking-[0.18em] text-accent-300/80 mb-2">
                        Hold the identity
                      </div>
                      <p className="font-serif text-2xl md:text-3xl leading-snug text-ink-100">
                        “{anchor.text}”
                      </p>
                    </motion.div>
                  </AnimatePresence>
                )}

                {topTasks.length > 0 && (
                  <div className="mt-8 max-w-2xl">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-3">
                      Today's priorities
                    </div>
                    <ul className="space-y-2">
                      {topTasks.map((t) => (
                        <li key={t.id}>
                          <button
                            onClick={() => toggleTask(t.id)}
                            className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/[0.05] hover:border-white/[0.10] transition text-left"
                          >
                            <span className="size-5 rounded-md border-[1.5px] border-white/15 grid place-items-center shrink-0">
                              <Check size={11} className="opacity-0" />
                            </span>
                            <span className="text-sm">{t.text}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {habits.length > 0 && (
                  <div className="mt-8 flex flex-wrap gap-2 max-w-2xl">
                    {habits.slice(0, 5).map((h) => {
                      const done = isHabitDone(h.id, todayKey);
                      const s = streakFor(h.id);
                      return (
                        <button
                          key={h.id}
                          onClick={() => toggleHabit(h.id, todayKey)}
                          className={cn(
                            'flex items-center gap-2 px-3 py-1.5 rounded-xl border transition',
                          )}
                          style={{
                            background: done ? `${h.color}24` : 'rgba(255,255,255,0.03)',
                            borderColor: done ? `${h.color}66` : 'rgba(255,255,255,0.06)',
                          }}
                        >
                          <span>{done ? '✓' : h.emoji}</span>
                          <span className="text-xs">{h.name}</span>
                          {s > 0 && <span className="text-[10px] text-accent-300 tabular-nums">{s}d</span>}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Focus timer */}
              <div className="text-center">
                <div className="text-[10px] uppercase tracking-[0.22em] text-accent-300/80 mb-3">
                  Deep focus
                </div>
                <div className="font-serif text-[88px] md:text-[110px] leading-none tabular-nums tracking-tight">
                  {formatTime(focus.remaining)}
                </div>
                <div className="mt-2 text-[11px] text-ink-400 uppercase tracking-wider">
                  {focus.phase === 'idle' ? 'Press play to begin'
                    : focus.phase === 'focus' ? `Cycle ${focus.cyclesDone + 1}`
                    : 'Break'}
                </div>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <button
                    onClick={focus.toggle}
                    className="size-16 grid place-items-center rounded-full bg-gradient-to-b from-accent-500 to-accent-700 shadow-glow hover:scale-105 transition-transform"
                    aria-label={focus.running ? 'Pause' : 'Start'}
                  >
                    {focus.running ? <Pause size={22} /> : <Play size={22} className="translate-x-0.5" />}
                  </button>
                </div>
                <div className="mt-6 text-[11px] text-ink-400 space-y-1">
                  <div>Cycles today · <span className="text-ink-100 font-medium">{focus.cyclesDone}</span></div>
                  <div>Focused minutes · <span className="text-ink-100 font-medium">{day.focusMinutes ?? 0}</span></div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-ink-400 uppercase tracking-[0.18em]">
            Esc to exit
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
