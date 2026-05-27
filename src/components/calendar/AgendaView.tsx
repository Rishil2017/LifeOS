import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { fromKey } from '@/lib/date';
import { format } from 'date-fns';
import { stickerById } from '@/lib/stickers';
import { moodById } from '@/lib/mood';
import { stripHtml } from '@/lib/utils';
import { CalendarDays } from 'lucide-react';

export function AgendaView() {
  const { days, openWorkspace } = useDayStore();
  const items = useMemo(() => {
    return Object.values(days)
      .filter((d) => {
        return (
          d.tasks.length ||
          d.targets.length ||
          d.media.length ||
          d.links.length ||
          d.stickerIds.length ||
          d.timeline.length ||
          stripHtml(d.notesHtml)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [days]);

  if (items.length === 0) {
    return (
      <div className="pt-20 text-center">
        <div className="inline-flex flex-col items-center gap-4 text-ink-300">
          <div className="size-14 rounded-2xl glass grid place-items-center">
            <CalendarDays size={22} />
          </div>
          <div>
            <div className="text-base font-medium">No entries yet</div>
            <div className="text-xs text-ink-400 mt-1">Open any day from the calendar to start your Life OS.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-4 max-w-3xl mx-auto space-y-2.5">
      {items.map((d, i) => {
        const date = fromKey(d.date);
        const stickers = d.stickerIds.map(stickerById).filter(Boolean);
        const mood = moodById(d.mood);
        const done = d.tasks.filter((t) => t.done).length;
        return (
          <motion.button
            key={d.date}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: i * 0.02 }}
            onClick={() => openWorkspace(d.date)}
            className="w-full text-left card p-4 flex gap-4 hover:border-white/15 transition"
          >
            <div className="flex flex-col items-center min-w-[58px]">
              <div className="text-[10px] uppercase text-ink-400 tracking-wider">{format(date, 'EEE')}</div>
              <div className="text-3xl font-serif tracking-tight">{format(date, 'd')}</div>
              <div className="text-[10px] text-ink-400">{format(date, 'MMM yyyy')}</div>
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                {mood && <span className="text-base">{mood.emoji}</span>}
                {stickers.slice(0, 5).map((s) => (
                  <span
                    key={s!.id}
                    className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold"
                    style={{ background: `${s!.color}22`, color: s!.color, border: `1px solid ${s!.color}40` }}
                  >
                    {s!.emoji} {s!.label}
                  </span>
                ))}
              </div>
              {stripHtml(d.notesHtml) && (
                <p className="text-sm text-ink-200 line-clamp-2">{stripHtml(d.notesHtml)}</p>
              )}
              <div className="flex items-center gap-3 mt-2 text-[11px] text-ink-400">
                {d.tasks.length > 0 && <span>{done}/{d.tasks.length} tasks</span>}
                {d.media.length > 0 && <span>{d.media.length} media</span>}
                {d.links.length > 0 && <span>{d.links.length} links</span>}
                {d.timeline.length > 0 && <span>{d.timeline.length} events</span>}
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
