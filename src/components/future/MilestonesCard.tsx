import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, Target, ChevronDown, Check } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import type { MilestoneCategory } from '@/types';
import { fromKey } from '@/lib/date';
import { format, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

const CATEGORIES: { id: MilestoneCategory; label: string; color: string }[] = [
  { id: 'fitness',   label: 'Fitness',   color: '#f97316' },
  { id: 'financial', label: 'Financial', color: '#22c55e' },
  { id: 'business',  label: 'Business',  color: '#a855f7' },
  { id: 'lifestyle', label: 'Lifestyle', color: '#ec4899' },
  { id: 'skill',     label: 'Skill',     color: '#06b6d4' },
  { id: 'personal',  label: 'Personal',  color: '#eab308' },
  { id: 'other',     label: 'Other',     color: '#64748b' },
];

const catColor = (id: MilestoneCategory) => CATEGORIES.find((c) => c.id === id)?.color ?? '#64748b';
const catLabel = (id: MilestoneCategory) => CATEGORIES.find((c) => c.id === id)?.label ?? 'Other';

function defaultTargetDate() {
  const d = new Date();
  d.setMonth(d.getMonth() + 3);
  return d.toISOString().slice(0, 10);
}

export function MilestonesCard() {
  const { futureSelf, addMilestone, updateMilestone, removeMilestone } = useDayStore();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MilestoneCategory>('business');
  const [date, setDate] = useState(defaultTargetDate());

  const sorted = useMemo(() => {
    return [...futureSelf.milestones].sort((a, b) => {
      // Active/pending by date, done at bottom by completion
      const aDone = a.status === 'done' ? 1 : 0;
      const bDone = b.status === 'done' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return a.targetDate.localeCompare(b.targetDate);
    });
  }, [futureSelf.milestones]);

  function submit() {
    if (!title.trim()) return;
    addMilestone({ title: title.trim(), category, targetDate: date });
    setTitle('');
    setAdding(false);
  }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Manifest Timeline</div>
          <div className="text-lg font-medium mt-0.5">Milestones</div>
        </div>
        <button
          onClick={() => setAdding((v) => !v)}
          className="btn-soft text-xs"
        >
          {adding ? <X size={12} /> : <Plus size={12} />} {adding ? 'Close' : 'Add'}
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
            <div className="p-4 rounded-2xl bg-white/[0.025] border border-white/[0.05] space-y-3">
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder="e.g. Bench 100kg · Ship v1 · Read 24 books"
                className="input"
              />
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-medium transition border',
                      category === c.id ? 'shadow-glow' : 'opacity-70 hover:opacity-100',
                    )}
                    style={{
                      background: category === c.id ? `${c.color}28` : 'rgba(255,255,255,0.03)',
                      color: category === c.id ? c.color : '#c7c7d9',
                      borderColor: category === c.id ? `${c.color}66` : 'rgba(255,255,255,0.06)',
                    }}
                  >{c.label}</button>
                ))}
              </div>
              <div className="flex gap-2 items-center">
                <label className="text-[11px] text-ink-400 shrink-0">Target date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="input max-w-[200px]"
                />
                <button onClick={submit} className="btn-primary text-xs ml-auto"><Check size={12} /> Create</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sorted.length === 0 && !adding ? (
        <div className="py-10 text-center">
          <Target size={22} className="mx-auto text-ink-400 mb-2 opacity-60" />
          <div className="text-sm text-ink-300">No milestones yet</div>
          <div className="text-[11px] text-ink-400 mt-1">
            Define a specific outcome with a target date.
          </div>
        </div>
      ) : (
        <ol className="relative space-y-2.5 pl-6">
          <span className="absolute left-[7px] top-2 bottom-2 w-px bg-gradient-to-b from-accent-500/40 via-white/10 to-transparent" />
          <AnimatePresence initial={false}>
            {sorted.map((m) => {
              const date = fromKey(m.targetDate);
              const daysLeft = differenceInDays(date, new Date());
              const done = m.status === 'done';
              return (
                <motion.li
                  key={m.id}
                  layout
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  className="relative group"
                >
                  <span
                    className={cn(
                      'absolute -left-[18px] top-3 size-3 rounded-full ring-4',
                      done ? 'bg-emerald-400 ring-emerald-400/15' : 'ring-accent-500/15',
                    )}
                    style={!done ? { background: catColor(m.category) } : undefined}
                  />
                  <div className={cn(
                    'p-3.5 rounded-2xl border transition',
                    done
                      ? 'bg-emerald-500/[0.05] border-emerald-500/20'
                      : 'bg-white/[0.025] border-white/[0.05] hover:border-white/[0.10]',
                  )}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-md font-semibold"
                            style={{
                              background: `${catColor(m.category)}24`,
                              color: catColor(m.category),
                            }}
                          >
                            {catLabel(m.category)}
                          </span>
                          <span className="text-[10px] text-ink-400">
                            {format(date, 'MMM d, yyyy')}
                            {!done && (
                              <span className={cn('ml-1.5', daysLeft < 0 ? 'text-rose-400' : daysLeft < 14 ? 'text-amber-300' : 'text-ink-400')}>
                                · {daysLeft < 0 ? `${-daysLeft}d overdue` : daysLeft === 0 ? 'today' : `${daysLeft}d left`}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className={cn('text-sm font-medium', done && 'text-ink-300 line-through')}>{m.title}</div>
                        {!done && (
                          <div className="mt-2.5 flex items-center gap-3">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={m.progress}
                              onChange={(e) => updateMilestone(m.id, { progress: Number(e.target.value) })}
                              className="flex-1 cursor-pointer"
                              style={{ accentColor: catColor(m.category) }}
                            />
                            <span className="text-[11px] text-ink-300 tabular-nums w-10 text-right">{m.progress}%</span>
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => removeMilestone(m.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-white/10 transition"
                        aria-label="Remove milestone"
                      ><X size={12} /></button>
                    </div>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ol>
      )}
    </div>
  );
}
