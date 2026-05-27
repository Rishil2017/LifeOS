import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import {
  addMonths,
  dkey,
  fmtMonth,
  fromKey,
  isSameMonth,
  isToday,
  monthMatrix,
  subMonths,
} from '@/lib/date';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export function MiniCalendar({ onSelect }: { onSelect?: () => void }) {
  const { selectedDate, openWorkspace, days } = useDayStore();
  const [anchor, setAnchor] = useState<Date>(fromKey(selectedDate));
  const grid = useMemo(() => monthMatrix(anchor), [anchor]);
  const weekdays = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <button
          onClick={() => setAnchor(subMonths(anchor, 1))}
          className="p-1 rounded-md hover:bg-white/5"
          aria-label="Previous month"
        ><ChevronLeft size={14} /></button>
        <div className="text-xs font-medium tracking-tight">{fmtMonth(anchor)}</div>
        <button
          onClick={() => setAnchor(addMonths(anchor, 1))}
          className="p-1 rounded-md hover:bg-white/5"
          aria-label="Next month"
        ><ChevronRight size={14} /></button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-[9px] text-ink-400 mb-1">
        {weekdays.map((w, i) => (
          <div key={i} className="text-center">{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-0.5">
        {grid.map((d) => {
          const key = dkey(d);
          const inMonth = isSameMonth(d, anchor);
          const today = isToday(d);
          const sel = key === selectedDate;
          const has = days[key];
          return (
            <button
              key={key}
              onClick={() => { openWorkspace(key); onSelect?.(); }}
              className={cn(
                'relative aspect-square text-[10px] rounded-md grid place-items-center transition-all',
                !inMonth && 'text-ink-500/60',
                inMonth && !sel && !today && 'text-ink-200 hover:bg-white/5',
                today && !sel && 'text-accent-300 font-semibold',
                sel && 'bg-gradient-to-b from-accent-500 to-accent-700 text-white shadow-glow',
              )}
            >
              {format(d, 'd')}
              {has && !sel && (
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-accent-400" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
