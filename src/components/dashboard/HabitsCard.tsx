import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { Plus, X, Flame, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { askConfirm } from '@/lib/confirm';

const EMOJIS = ['🎯', '🏋️', '📚', '🧘', '💧', '🧠', '🍎', '🏃', '🎨', '✍️', '☀️', '🌙'];
const COLORS = ['#a855f7', '#10b981', '#f97316', '#3b82f6', '#f43f5e', '#06b6d4', '#eab308', '#8b5cf6'];

export function HabitsCard() {
  const { habits, toggleHabit, isHabitDone, streakFor, addHabit, removeHabit } = useDayStore();
  const today = dkey(new Date());
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState(EMOJIS[0]);
  const [color, setColor] = useState(COLORS[0]);

  function submit() {
    if (!name.trim()) return;
    addHabit({ name: name.trim(), emoji, color });
    setName(''); setAdding(false);
  }

  const completedToday = habits.filter((h) => isHabitDone(h.id, today)).length;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400">Habits</div>
          <div className="text-lg font-medium mt-0.5">
            {habits.length === 0 ? 'Build a habit' : `${completedToday} of ${habits.length} today`}
          </div>
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="btn-soft text-xs"
        >
          {adding ? <X size={13} /> : <Plus size={13} />} {adding ? 'Close' : 'Add'}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {adding && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-4"
          >
            <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05] space-y-2.5">
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder="Habit name (e.g. Meditate)"
                className="input"
              />
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider text-ink-400 mr-1">Icon</span>
                {EMOJIS.map((e) => (
                  <button
                    key={e}
                    onClick={() => setEmoji(e)}
                    className={cn(
                      'size-7 rounded-md grid place-items-center text-sm transition',
                      emoji === e ? 'bg-white/10 ring-1 ring-accent-500/40' : 'hover:bg-white/5',
                    )}
                  >{e}</button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10px] uppercase tracking-wider text-ink-400 mr-1">Color</span>
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={cn(
                      'size-6 rounded-full transition border-2',
                      color === c ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100',
                    )}
                    style={{ background: c }}
                  />
                ))}
              </div>
              <div className="flex justify-end">
                <button onClick={submit} className="btn-primary text-xs">Create habit</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {habits.length === 0 && !adding ? (
        <div className="py-8 text-center">
          <div className="text-3xl mb-2 opacity-60">✦</div>
          <div className="text-sm text-ink-300">No habits yet</div>
          <div className="text-[11px] text-ink-400 mt-1">Add one to start building streaks.</div>
        </div>
      ) : (
        <div className="space-y-1">
          <AnimatePresence initial={false}>
            {habits.map((h) => {
              const done = isHabitDone(h.id, today);
              const streak = streakFor(h.id, today);
              return (
                <motion.div
                  key={h.id}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className={cn(
                    'group flex items-center gap-3 px-2.5 py-2 rounded-xl transition-all',
                    'hover:bg-white/[0.04]',
                  )}
                >
                  <button
                    onClick={() => toggleHabit(h.id, today)}
                    className={cn(
                      'shrink-0 size-9 rounded-xl grid place-items-center text-base transition-all relative',
                      done ? 'shadow-glow scale-105' : 'opacity-80 hover:opacity-100',
                    )}
                    style={{
                      background: done ? `${h.color}30` : 'rgba(255,255,255,0.04)',
                      border: `1px solid ${done ? h.color : 'rgba(255,255,255,0.06)'}`,
                    }}
                    title={done ? 'Done today' : 'Mark done'}
                  >
                    {done ? <Check size={14} style={{ color: h.color }} /> : <span>{h.emoji}</span>}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className={cn('text-sm font-medium truncate', done && 'text-ink-200')}>{h.name}</div>
                    <div className="text-[11px] text-ink-400">
                      {streak === 0 ? 'Start a streak today' : `${streak} day${streak === 1 ? '' : 's'} in a row`}
                    </div>
                  </div>
                  <div className={cn('flex items-center gap-1 text-xs tabular-nums', streak > 0 ? 'text-accent-300' : 'text-ink-400')}>
                    <Flame size={12} />
                    {streak}
                  </div>
                  <button
                    onClick={async () => {
                      if (await askConfirm(`Delete habit "${h.name}"?`, 'Delete')) removeHabit(h.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition"
                    aria-label="Delete habit"
                  ><X size={12} /></button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
