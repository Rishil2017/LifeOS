import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import type { Priority, Task } from '@/types';
import { Plus, Check, Flag, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const PRIO_COLORS: Record<Priority, string> = {
  low: '#64748b',
  med: '#a855f7',
  high: '#ef4444',
};

export function TasksPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const [text, setText] = useState('');
  const [prio, setPrio] = useState<Priority>('med');

  function add() {
    const t = text.trim();
    if (!t) return;
    const task: Task = { id: nanoid(), text: t, done: false, priority: prio, createdAt: Date.now() };
    updateDay(selectedDate, (d) => ({ ...d, tasks: [task, ...d.tasks] }));
    setText('');
  }

  function toggle(id: string) {
    updateDay(selectedDate, (d) => ({
      ...d,
      tasks: d.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }

  function remove(id: string) {
    updateDay(selectedDate, (d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) }));
  }

  function cyclePrio(id: string) {
    updateDay(selectedDate, (d) => ({
      ...d,
      tasks: d.tasks.map((t) => {
        if (t.id !== id) return t;
        const next: Priority = t.priority === 'low' ? 'med' : t.priority === 'med' ? 'high' : 'low';
        return { ...t, priority: next };
      }),
    }));
  }

  const done = day.tasks.filter((t) => t.done).length;
  const total = day.tasks.length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={() => setPrio((p) => (p === 'low' ? 'med' : p === 'med' ? 'high' : 'low'))}
          className="p-2 rounded-lg hover:bg-white/5 transition"
          title={`Priority: ${prio}`}
        >
          <Flag size={15} style={{ color: PRIO_COLORS[prio] }} />
        </button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Add a task and press Enter…"
          className="input"
        />
        <button onClick={add} className="btn-primary text-xs"><Plus size={14} /> Add</button>
      </div>

      {total > 0 && (
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-accent-500 to-accent-400"
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="text-[11px] text-ink-300 tabular-nums">{done}/{total} · {pct}%</div>
        </div>
      )}

      <ul className="space-y-1">
        <AnimatePresence initial={false}>
          {day.tasks.map((t) => (
            <motion.li
              key={t.id}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2 }}
              className="group flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-white/[0.03]"
            >
              <button
                onClick={() => toggle(t.id)}
                className={cn(
                  'shrink-0 size-5 rounded-md border-[1.5px] grid place-items-center transition',
                  t.done
                    ? 'bg-gradient-to-b from-accent-500 to-accent-700 border-accent-500'
                    : 'border-white/15 hover:border-accent-500/60',
                )}
                aria-label="Toggle task"
              >
                {t.done && <Check size={12} className="text-white" />}
              </button>

              <button
                onClick={() => cyclePrio(t.id)}
                className="shrink-0"
                title={`Priority: ${t.priority}`}
              >
                <Flag size={12} style={{ color: PRIO_COLORS[t.priority] }} />
              </button>

              <span className={cn('flex-1 text-sm', t.done && 'line-through text-ink-400')}>
                {t.text}
              </span>

              <button
                onClick={() => remove(t.id)}
                className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition"
                aria-label="Delete task"
              >
                <X size={13} />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        {total === 0 && (
          <li className="text-xs text-ink-400 py-2 italic">No tasks yet. Type above to add the first one.</li>
        )}
      </ul>
    </div>
  );
}
