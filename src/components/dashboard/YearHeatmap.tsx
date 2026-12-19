import { useEffect, useMemo, useRef, useState } from 'react';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { addDays, format, startOfWeek, subYears } from 'date-fns';
import { stripHtml } from '@/lib/utils';

interface CellInfo {
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  score: number;
}

function levelFor(score: number): CellInfo['level'] {
  if (score === 0) return 0;
  if (score <= 2) return 1;
  if (score <= 5) return 2;
  if (score <= 9) return 3;
  return 4;
}

const LEVEL_BG: Record<number, string> = {
  0: 'rgba(255,255,255,0.04)',
  1: 'rgb(var(--accent-700) / 0.45)',
  2: 'rgb(var(--accent-600) / 0.65)',
  3: 'rgb(var(--accent-500) / 0.85)',
  4: 'rgb(var(--accent-400))',
};

export function YearHeatmap() {
  const { days, openWorkspace, habitLogs } = useDayStore();
  const [hover, setHover] = useState<CellInfo | null>(null);
  // Start scrolled to the newest weeks so the current month is in view.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  // Build a 53-week grid ending today, starting from Monday of a year ago.
  const grid = useMemo(() => {
    const end = new Date();
    const start = startOfWeek(subYears(end, 1), { weekStartsOn: 1 });
    const weeks: CellInfo[][] = [];
    let cursor = start;
    while (cursor <= end) {
      const week: CellInfo[] = [];
      for (let i = 0; i < 7; i++) {
        const key = dkey(cursor);
        const day = days[key];
        let score = 0;
        if (day) {
          score += day.tasks.filter((t) => t.done).length;
          score += Math.min(3, day.media.length);
          score += day.stickerIds.length > 0 ? 1 : 0;
          if (stripHtml(day.notesHtml).length > 50) score += 2;
          if (day.mood) score += 1;
          if (day.reflection?.wins || day.reflection?.learned || day.reflection?.grateful) score += 1;
        }
        // Habits also bump activity.
        const habitDoneCount = Object.keys(habitLogs).filter((k) => k.endsWith(`:${key}`)).length;
        score += habitDoneCount;
        week.push({ date: key, score, level: levelFor(score) });
        cursor = addDays(cursor, 1);
      }
      weeks.push(week);
    }
    return weeks;
  }, [days, habitLogs]);

  // Month labels — show one per month roughly above the first week that contains day 1-7.
  const monthLabels = useMemo(() => {
    const labels: { idx: number; label: string }[] = [];
    let lastMonth = -1;
    grid.forEach((week, i) => {
      const first = new Date(week[0].date);
      if (first.getMonth() !== lastMonth) {
        labels.push({ idx: i, label: format(first, 'MMM') });
        lastMonth = first.getMonth();
      }
    });
    return labels;
  }, [grid]);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400">Activity</div>
          <div className="text-sm font-medium mt-0.5">Last 12 months</div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-ink-400">
          <span>less</span>
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="size-2.5 rounded-[3px]" style={{ background: LEVEL_BG[l] }} />
          ))}
          <span>more</span>
        </div>
      </div>

      <div ref={scrollRef} className="overflow-x-auto">
        <div className="relative min-w-[760px]">
          {/* Month strip */}
          <div className="relative h-4 mb-1">
            {monthLabels.map((m) => (
              <span
                key={m.idx}
                className="absolute text-[10px] text-ink-400"
                style={{ left: m.idx * 14 }}
              >
                {m.label}
              </span>
            ))}
          </div>
          <div className="flex gap-[2px]">
            {grid.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[2px]">
                {week.map((cell) => (
                  <button
                    key={cell.date}
                    onClick={() => openWorkspace(cell.date)}
                    onMouseEnter={() => setHover(cell)}
                    onMouseLeave={() => setHover(null)}
                    className="size-3 rounded-[3px] transition-transform hover:scale-[1.6] hover:ring-1 hover:ring-white/30"
                    style={{ background: LEVEL_BG[cell.level] }}
                    aria-label={cell.date}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="h-5 mt-2 text-[11px] text-ink-300 tabular-nums">
        {hover ? (
          <span>
            <span className="text-ink-100">{format(new Date(hover.date), 'EEEE, MMM d, yyyy')}</span>
            <span className="text-ink-400 ml-2">· {hover.score} activity points</span>
          </span>
        ) : (
          <span className="text-ink-400 italic">Hover a cell — click to open that day.</span>
        )}
      </div>
    </div>
  );
}
