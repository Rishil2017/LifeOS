import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { MOODS } from '@/lib/mood';
import { cn } from '@/lib/utils';

export function MoodPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Mood</div>
        {day.mood && (
          <button
            onClick={() => updateDay(selectedDate, { mood: undefined })}
            className="text-[10px] text-ink-400 hover:text-ink-200"
          >Clear</button>
        )}
      </div>
      <div className="flex items-center justify-between gap-1">
        {MOODS.map((m) => {
          const on = day.mood === m.id;
          return (
            <motion.button
              key={m.id}
              onClick={() => updateDay(selectedDate, { mood: m.id })}
              whileHover={{ y: -3, scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              className={cn(
                'flex flex-col items-center gap-1 px-2 py-2 rounded-xl transition-all flex-1',
                on ? 'shadow-glow' : 'hover:bg-white/5',
              )}
              style={on ? { background: `${m.color}22`, border: `1px solid ${m.color}55` } : undefined}
              title={m.label}
            >
              <span className="text-2xl leading-none">{m.emoji}</span>
              <span className={cn('text-[9px] uppercase tracking-wider', on ? 'text-white' : 'text-ink-400')}>
                {m.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
