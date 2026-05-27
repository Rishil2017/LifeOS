import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import type { Target } from '@/types';
import { Plus, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const QUICK_TARGETS = ['Gym', 'Read 30m', 'Deep work 4h', 'Walk', 'Sleep 8h', 'Meditate', 'Study', 'No phone AM'];

export function TargetsPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const [text, setText] = useState('');

  function add(label: string) {
    const l = label.trim();
    if (!l) return;
    const t: Target = { id: nanoid(), label: l, progress: 0, done: false };
    updateDay(selectedDate, (d) => ({ ...d, targets: [...d.targets, t] }));
    setText('');
  }
  function update(id: string, patch: Partial<Target>) {
    updateDay(selectedDate, (d) => ({
      ...d,
      targets: d.targets.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }
  function remove(id: string) {
    updateDay(selectedDate, (d) => ({ ...d, targets: d.targets.filter((t) => t.id !== id) }));
  }

  return (
    <div className="card p-4">
      <div className="flex gap-2 mb-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add(text)}
          placeholder="Add a target (e.g., Gym, Read 30m)…"
          className="input"
        />
        <button onClick={() => add(text)} className="btn-primary text-xs"><Plus size={14} /> Add</button>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-4">
        {QUICK_TARGETS.map((q) => (
          <button
            key={q}
            onClick={() => add(q)}
            className="chip hover:bg-white/10 hover:border-white/10 transition"
          >
            + {q}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-2">
        <AnimatePresence initial={false}>
          {day.targets.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className={cn(
                'group p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]',
                t.done && 'bg-accent-500/10 border-accent-500/30',
              )}
            >
              <div className="flex items-center gap-2 mb-2">
                <button
                  onClick={() => update(t.id, { done: !t.done, progress: !t.done ? 100 : t.progress })}
                  className={cn(
                    'size-5 rounded-md border-[1.5px] grid place-items-center transition',
                    t.done
                      ? 'bg-gradient-to-b from-accent-500 to-accent-700 border-accent-500'
                      : 'border-white/15 hover:border-accent-500/60',
                  )}
                >
                  {t.done && <Check size={12} className="text-white" />}
                </button>
                <span className={cn('flex-1 text-sm font-medium', t.done && 'line-through text-ink-300')}>
                  {t.label}
                </span>
                <span className="text-[11px] text-ink-300 tabular-nums">{t.progress}%</span>
                <button
                  onClick={() => remove(t.id)}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10"
                  aria-label="Remove target"
                ><X size={12} /></button>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={t.progress}
                onChange={(e) => update(t.id, { progress: Number(e.target.value), done: Number(e.target.value) === 100 })}
                className="w-full accent-accent-500 cursor-pointer"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {day.targets.length === 0 && (
        <div className="text-xs text-ink-400 italic mt-1">No targets yet. Tap a quick suggestion above.</div>
      )}
    </div>
  );
}
