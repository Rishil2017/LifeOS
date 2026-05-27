import { useMemo } from 'react';
import { useDayStore } from '@/store/DayStore';
import { addDays, dkey, fromKey } from '@/lib/date';
import { format, isToday } from 'date-fns';
import { Clock } from 'lucide-react';

export function UpcomingCard() {
  const { days, openWorkspace } = useDayStore();

  const upcoming = useMemo(() => {
    const today = new Date();
    const out: { date: string; time: string; title: string }[] = [];
    for (let i = 0; i < 7; i++) {
      const k = dkey(addDays(today, i));
      const day = days[k];
      if (!day) continue;
      for (const ev of day.timeline) {
        out.push({ date: k, time: ev.time, title: ev.title });
      }
    }
    return out
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 6);
  }, [days]);

  return (
    <div className="card p-5">
      <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-3">Next 7 days</div>
      {upcoming.length === 0 ? (
        <div className="py-4 text-xs text-ink-400 italic">No upcoming events.</div>
      ) : (
        <ul className="space-y-1">
          {upcoming.map((u, i) => {
            const d = fromKey(u.date);
            return (
              <li key={i}>
                <button
                  onClick={() => openWorkspace(u.date)}
                  className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/[0.04] transition text-left"
                >
                  <div className="flex flex-col items-center min-w-[44px]">
                    <div className="text-[9px] uppercase text-ink-400 tracking-wider">{format(d, 'EEE')}</div>
                    <div className="text-base font-serif leading-none">{format(d, 'd')}</div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate">{u.title}</div>
                    <div className="text-[11px] text-ink-400 flex items-center gap-1">
                      <Clock size={10} /> {u.time} {isToday(d) && <span className="text-accent-300 ml-1">today</span>}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
