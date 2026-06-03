import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { dkey, fromKey, isSameMonth, isToday, monthMatrix } from '@/lib/date';
import { DayCell } from './DayCell';
import { MonthSketchOverlay } from './MonthSketchOverlay';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function MonthView() {
  const { selectedDate } = useDayStore();
  const anchor = fromKey(selectedDate);
  const grid = useMemo(() => monthMatrix(anchor), [anchor]);

  return (
    <div className="pt-4 relative">
      <div className="grid grid-cols-7 gap-1.5 mb-2 px-1">
        {weekdays.map((w) => (
          <div key={w} className="text-[10px] uppercase tracking-[0.16em] text-ink-400 px-1">
            {w}
          </div>
        ))}
      </div>
      <motion.div
        className="grid grid-cols-7 gap-1.5"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.012 } },
        }}
      >
        {grid.map((d) => {
          const k = dkey(d);
          return (
            <motion.div
              key={k}
              variants={{
                hidden: { opacity: 0, y: 6 },
                show: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <DayCell
                date={d}
                muted={!isSameMonth(d, anchor)}
                today={isToday(d)}
              />
            </motion.div>
          );
        })}
      </motion.div>

      {/* Sketch overlay sits right on top of the calendar grid. */}
      <MonthSketchOverlay />
    </div>
  );
}
