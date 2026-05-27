import { useMemo } from 'react';
import { useDayStore } from '@/store/DayStore';
import { format, subMonths, subYears } from 'date-fns';
import { dkey, fromKey } from '@/lib/date';
import { stripHtml } from '@/lib/utils';
import { moodById } from '@/lib/mood';
import { Clock3 } from 'lucide-react';

interface Memory {
  date: string;
  label: string;
  snippet: string;
  mood?: string;
}

function snippetFor(html: string, fallback: string) {
  const text = stripHtml(html);
  if (text) return text.slice(0, 110);
  return fallback;
}

export function MemoryCard() {
  const { days, openWorkspace } = useDayStore();

  const memories = useMemo<Memory[]>(() => {
    const today = new Date();
    const checks: { date: Date; label: string }[] = [
      { date: subMonths(today, 1), label: '1 month ago' },
      { date: subMonths(today, 3), label: '3 months ago' },
      { date: subMonths(today, 6), label: '6 months ago' },
      { date: subYears(today, 1),  label: '1 year ago' },
    ];
    const out: Memory[] = [];
    for (const c of checks) {
      const key = dkey(c.date);
      const day = days[key];
      if (!day) continue;
      const hasContent =
        stripHtml(day.notesHtml) || day.tasks.length || day.media.length || day.stickerIds.length;
      if (!hasContent) continue;
      out.push({
        date: key,
        label: c.label,
        snippet: snippetFor(
          day.notesHtml,
          `${day.tasks.length} tasks · ${day.media.length} media · ${day.stickerIds.length} stickers`,
        ),
        mood: moodById(day.mood)?.emoji,
      });
    }
    return out;
  }, [days]);

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Clock3 size={14} className="text-accent-400" />
        <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400">On this day</div>
      </div>

      {memories.length === 0 ? (
        <div className="py-6 text-center text-xs text-ink-400 italic">
          No memories yet — your past will surface here as you journal daily.
        </div>
      ) : (
        <ul className="space-y-1.5">
          {memories.map((m) => (
            <li key={m.date}>
              <button
                onClick={() => openWorkspace(m.date)}
                className="w-full text-left p-3 rounded-xl bg-white/[0.025] border border-white/[0.05] hover:border-accent-500/40 hover:bg-white/[0.04] transition"
              >
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-ink-400 mb-1">
                  <span>{m.label}</span>
                  <span className="opacity-60">·</span>
                  <span>{format(fromKey(m.date), 'MMM d, yyyy')}</span>
                  {m.mood && <span className="ml-auto text-sm not-italic">{m.mood}</span>}
                </div>
                <p className="text-sm text-ink-200 line-clamp-2">{m.snippet}</p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
