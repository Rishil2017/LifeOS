import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { cn } from '@/lib/utils';
import { Check, Flame } from 'lucide-react';

export function HabitsRow() {
  const { selectedDate, habits, toggleHabit, isHabitDone, streakFor } = useDayStore();

  if (habits.length === 0) return null;

  const doneCount = habits.filter((h) => isHabitDone(h.id, selectedDate)).length;

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Habits</div>
        <div className="text-[11px] text-ink-300">{doneCount}/{habits.length} done</div>
      </div>
      <div className="flex flex-wrap gap-2">
        {habits.map((h) => {
          const done = isHabitDone(h.id, selectedDate);
          const streak = streakFor(h.id);
          return (
            <motion.button
              key={h.id}
              whileTap={{ scale: 0.92 }}
              onClick={() => toggleHabit(h.id, selectedDate)}
              className={cn(
                'group flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border transition-all',
              )}
              style={{
                background: done ? `${h.color}24` : 'rgba(255,255,255,0.03)',
                borderColor: done ? `${h.color}66` : 'rgba(255,255,255,0.06)',
                boxShadow: done ? `0 0 24px -10px ${h.color}` : undefined,
              }}
              title={done ? 'Done' : 'Mark done'}
            >
              <span
                className="size-6 rounded-lg grid place-items-center text-xs"
                style={{
                  background: done ? h.color : 'rgba(255,255,255,0.04)',
                  color: done ? '#fff' : '#c7c7d9',
                }}
              >
                {done ? <Check size={12} /> : h.emoji}
              </span>
              <span className={cn('text-xs font-medium', done ? 'text-white' : 'text-ink-100')}>
                {h.name}
              </span>
              {streak > 0 && (
                <span className="flex items-center gap-0.5 text-[10px] text-accent-300 tabular-nums">
                  <Flame size={10} /> {streak}
                </span>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
