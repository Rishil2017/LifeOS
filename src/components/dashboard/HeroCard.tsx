import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { StreakRing } from './StreakRing';
import { MOODS } from '@/lib/mood';
import { cn } from '@/lib/utils';
import { ArrowUpRight, Clock, Flame } from 'lucide-react';

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Late night';
}

export function HeroCard() {
  const { getDay, updateDay, openWorkspace, habits, streakFor } = useDayStore();
  const today = dkey(new Date());
  const day = getDay(today);

  const total = day.tasks.length;
  const done = day.tasks.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  // Aggregate streak = highest single-habit streak today (the "headline" number).
  const topStreak = habits.reduce((m, h) => Math.max(m, streakFor(h.id, today)), 0);

  const focusMins = day.focusMinutes ?? 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="card p-6 md:p-8 relative overflow-hidden"
    >
      {/* Glow */}
      <div className="absolute -top-20 -right-20 size-[280px] rounded-full bg-accent-500/15 blur-3xl pointer-events-none" />

      <div className="grid lg:grid-cols-[1fr_auto] gap-8 items-center relative">
        <div>
          <div className="text-[11px] uppercase tracking-[0.22em] text-accent-300/90 font-medium">
            {greeting()}
          </div>
          <h1 className="mt-2 text-4xl md:text-5xl font-serif tracking-tight">
            {format(new Date(), 'EEEE')}
            <span className="text-ink-400 font-serif"> · {format(new Date(), 'MMM d')}</span>
          </h1>

          <p className="mt-3 text-sm text-ink-300 max-w-lg">
            {pct === 100 && total > 0
              ? `All ${total} tasks done — beautifully executed.`
              : total === 0
              ? 'A blank page. What does today look like?'
              : `${done} of ${total} tasks complete · keep going.`}
          </p>

          {/* Mood quick row */}
          <div className="mt-5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] uppercase tracking-wider text-ink-400 mr-1">Mood</span>
            {MOODS.map((m) => {
              const on = day.mood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => updateDay(today, { mood: on ? undefined : m.id })}
                  className={cn(
                    'size-9 grid place-items-center rounded-xl transition-all text-lg',
                    on ? 'shadow-glow scale-110' : 'opacity-65 hover:opacity-100 hover:bg-white/5',
                  )}
                  style={on ? { background: `${m.color}28`, border: `1px solid ${m.color}66` } : undefined}
                  title={m.label}
                >
                  {m.emoji}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => openWorkspace(today)}
              className="btn-primary text-xs"
            >
              Open today's workspace <ArrowUpRight size={13} />
            </button>
            <div className="flex items-center gap-1 chip">
              <Flame size={11} className="text-accent-400" />
              {topStreak} day streak
            </div>
            <div className="flex items-center gap-1 chip">
              <Clock size={11} className="text-accent-400" />
              {focusMins}m focused
            </div>
          </div>
        </div>

        <div className="justify-self-center lg:justify-self-end">
          <StreakRing
            value={pct}
            size={172}
            stroke={12}
            label={`${pct}%`}
            sublabel={total === 0 ? 'No tasks yet' : `${done}/${total} done`}
          />
        </div>
      </div>
    </motion.div>
  );
}
