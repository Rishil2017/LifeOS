import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { cn, stripHtml } from '@/lib/utils';
import { stickerById } from '@/lib/stickers';
import { moodById } from '@/lib/mood';
import { format } from 'date-fns';
import { CheckCircle2, FileText, Image as ImageIcon, Link2, Pencil } from 'lucide-react';

interface Props {
  date: Date;
  muted?: boolean;
  today?: boolean;
}

export function DayCell({ date, muted, today }: Props) {
  const { days, openWorkspace, selectedDate } = useDayStore();
  const key = dkey(date);
  const day = days[key];
  const selected = selectedDate === key;

  const taskCount = day?.tasks.length ?? 0;
  const doneCount = day?.tasks.filter((t) => t.done).length ?? 0;
  const completion = taskCount ? Math.round((doneCount / taskCount) * 100) : 0;
  const stickers = day?.stickerIds.slice(0, 3).map(stickerById).filter(Boolean) ?? [];
  const mood = moodById(day?.mood);
  const firstImage = day?.media.find((m) => m.kind === 'image');

  const hasNotes = !!day && stripHtml(day.notesHtml).length > 0;

  return (
    <motion.button
      onClick={() => openWorkspace(key)}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.985 }}
      className={cn(
        'group relative w-full aspect-[1/1.05] sm:aspect-[1/1] rounded-2xl border text-left',
        'transition-all duration-200 overflow-hidden',
        'bg-gradient-to-br from-white/[0.025] to-white/[0.01]',
        'border-white/[0.05] hover:border-white/[0.12]',
        muted && 'opacity-40',
        today && 'border-accent-500/50 shadow-[0_0_30px_-12px_rgba(146,52,234,0.65)]',
        selected && 'border-accent-500/80 ring-1 ring-accent-500/40',
      )}
    >
      {/* Background image preview */}
      {firstImage && (
        <div className="absolute inset-0 opacity-30 group-hover:opacity-50 transition">
          <img
            src={firstImage.dataUrl || firstImage.url}
            alt=""
            className="object-cover w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/60 to-ink-950/40" />
        </div>
      )}

      {/* Top row */}
      <div className="relative p-2.5 flex items-start justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className={cn(
              'text-[13px] font-medium tabular-nums',
              today ? 'text-accent-300' : 'text-ink-100',
            )}
          >
            {format(date, 'd')}
          </span>
          {today && (
            <span className="text-[9px] uppercase tracking-wider text-accent-300/80">today</span>
          )}
        </div>

        {mood && (
          <span title={mood.label} className="text-sm leading-none">{mood.emoji}</span>
        )}
      </div>

      {/* Stickers */}
      {stickers.length > 0 && (
        <div className="relative px-2.5 flex flex-wrap gap-1">
          {stickers.map((s) => (
            <span
              key={s!.id}
              className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold tracking-wide"
              style={{
                background: `${s!.color}24`,
                color: s!.color,
                border: `1px solid ${s!.color}40`,
              }}
            >
              {s!.emoji} {s!.label}
            </span>
          ))}
        </div>
      )}

      {/* Bottom indicators */}
      <div className="absolute left-2.5 right-2.5 bottom-2 flex items-center justify-between text-[10px] text-ink-300">
        <div className="flex items-center gap-2">
          {hasNotes && <FileText size={11} className="opacity-80" />}
          {day && day.media.length > 0 && (
            <span className="flex items-center gap-0.5 opacity-80">
              <ImageIcon size={11} /> {day.media.length}
            </span>
          )}
          {day && day.links.length > 0 && (
            <span className="flex items-center gap-0.5 opacity-80">
              <Link2 size={11} /> {day.links.length}
            </span>
          )}
          {day && day.drawing && (
            <Pencil size={11} className="text-accent-400 opacity-90" />
          )}
        </div>
        {taskCount > 0 && (
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={11} className={completion === 100 ? 'text-emerald-400' : 'text-ink-300'} />
            <span className="tabular-nums">{doneCount}/{taskCount}</span>
          </div>
        )}
      </div>

      {/* Completion bar */}
      {taskCount > 0 && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/5">
          <motion.div
            className="h-full bg-gradient-to-r from-accent-500 to-accent-400"
            initial={{ width: 0 }}
            animate={{ width: `${completion}%` }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>
      )}
    </motion.button>
  );
}
