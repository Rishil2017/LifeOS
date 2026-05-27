import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import type { TimelineEvent } from '@/types';
import { Plus, X, Clock } from 'lucide-react';

export function TimelinePanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const [time, setTime] = useState('');
  const [title, setTitle] = useState('');

  function add() {
    if (!title.trim()) return;
    const ev: TimelineEvent = {
      id: nanoid(),
      time: time || '12:00',
      title: title.trim(),
    };
    updateDay(selectedDate, (d) => ({
      ...d,
      timeline: [...d.timeline, ev].sort((a, b) => a.time.localeCompare(b.time)),
    }));
    setTitle('');
    setTime('');
  }
  function remove(id: string) {
    updateDay(selectedDate, (d) => ({ ...d, timeline: d.timeline.filter((e) => e.id !== id) }));
  }

  return (
    <div className="card p-4">
      <div className="flex gap-2 mb-3">
        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="input max-w-[120px]"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add an event…"
          className="input"
        />
        <button onClick={add} className="btn-primary text-xs"><Plus size={14} /> Add</button>
      </div>

      {day.timeline.length === 0 ? (
        <div className="text-xs text-ink-400 italic">No timeline events yet.</div>
      ) : (
        <ol className="relative pl-6">
          <span className="absolute left-2 top-1 bottom-1 w-px bg-gradient-to-b from-accent-500/40 via-white/10 to-transparent" />
          <AnimatePresence initial={false}>
            {day.timeline.map((e) => (
              <motion.li
                key={e.id}
                layout
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -6 }}
                className="group relative py-2 pl-2 flex items-start gap-3"
              >
                <span className="absolute -left-[18px] top-3 size-2.5 rounded-full bg-accent-500 ring-4 ring-accent-500/15" />
                <div className="flex items-center gap-1 text-[11px] text-ink-300 tabular-nums shrink-0 w-14">
                  <Clock size={11} /> {e.time}
                </div>
                <div className="flex-1 text-sm">{e.title}</div>
                <button
                  onClick={() => remove(e.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10"
                  aria-label="Remove event"
                ><X size={12} /></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}
