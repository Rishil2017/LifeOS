import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { dkey, fromKey, isToday, weekMatrix } from '@/lib/date';
import { format } from 'date-fns';
import { cn, stripHtml } from '@/lib/utils';
import { stickerById } from '@/lib/stickers';
import { moodById } from '@/lib/mood';
import { CheckCircle2 } from 'lucide-react';

export function WeekView() {
  const { selectedDate, days, openWorkspace } = useDayStore();
  const week = weekMatrix(fromKey(selectedDate));

  return (
    <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
      {week.map((d) => {
        const key = dkey(d);
        const day = days[key];
        const today = isToday(d);
        const taskCount = day?.tasks.length ?? 0;
        const doneCount = day?.tasks.filter((t) => t.done).length ?? 0;
        const completion = taskCount ? Math.round((doneCount / taskCount) * 100) : 0;
        const mood = moodById(day?.mood);
        const stickers = day?.stickerIds.slice(0, 4).map(stickerById).filter(Boolean) ?? [];

        return (
          <motion.button
            key={key}
            onClick={() => openWorkspace(key)}
            whileHover={{ y: -3 }}
            className={cn(
              'card text-left p-4 min-h-[220px] flex flex-col gap-3 hover:border-white/[0.14] transition',
              today && 'border-accent-500/40 shadow-glow',
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-ink-400">{format(d, 'EEE')}</div>
                <div className={cn('text-2xl font-serif', today && 'text-accent-300')}>{format(d, 'd')}</div>
              </div>
              {mood && <span className="text-2xl leading-none">{mood.emoji}</span>}
            </div>

            <div className="flex flex-wrap gap-1">
              {stickers.map((s) => (
                <span
                  key={s!.id}
                  className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold"
                  style={{ background: `${s!.color}22`, color: s!.color, border: `1px solid ${s!.color}40` }}
                >
                  {s!.emoji} {s!.label}
                </span>
              ))}
            </div>

            {day && stripHtml(day.notesHtml) && (
              <p className="text-xs text-ink-300 line-clamp-3">
                {stripHtml(day.notesHtml)}
              </p>
            )}

            <div className="mt-auto">
              {taskCount > 0 ? (
                <>
                  <div className="flex items-center justify-between text-[11px] text-ink-300 mb-1">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 size={12} className={completion === 100 ? 'text-emerald-400' : ''} />
                      {doneCount}/{taskCount} tasks
                    </span>
                    <span>{completion}%</span>
                  </div>
                  <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-accent-500 to-accent-400" style={{ width: `${completion}%` }} />
                  </div>
                </>
              ) : (
                <div className="text-[11px] text-ink-400">No tasks yet · click to plan</div>
              )}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
