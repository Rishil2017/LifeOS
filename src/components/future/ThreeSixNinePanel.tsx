import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sunrise, Sun, Moon, ChevronLeft, ChevronRight, Sparkles, Flame, Activity, Check,
} from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { addDays, dkey, fmtFullDate, fromKey } from '@/lib/date';
import { cn } from '@/lib/utils';
import {
  AFTERNOON_PROMPTS, NIGHT_PROMPTS, normalizeEntry,
  morningProgress, afternoonProgress, nightProgress, totalProgress,
  streak, consistency, alignmentScore,
} from '@/lib/threeSixNine';
import { ThreeSixNineRing } from './ThreeSixNineRing';

/**
 * The full 369 Alignment ritual.
 *
 *   Morning (3)   — three concrete intentions, completable checkboxes
 *   Afternoon (6) — six alignment-check sliders (0-100)
 *   Night (9)     — nine guided reflection prompts
 *
 * Renders as a single dramatic card with three atmospheric sub-sections
 * (sunrise / sun / moon) and a 3-ring concentric progress visual at the top.
 * Date navigation lets the user complete any day, not just today.
 */
export function ThreeSixNinePanel() {
  const { days, getDay, update369 } = useDayStore();
  const today = dkey(new Date());
  const [date, setDate] = useState(today);

  const day = getDay(date);
  const entry = useMemo(() => normalizeEntry(day.threeSixNine), [day]);

  // Section progress
  const m = morningProgress(entry);
  const a = afternoonProgress(entry);
  const n = nightProgress(entry);
  const totalPct = Math.round(totalProgress(entry) * 100);

  // Long-range metrics
  const streakDays = useMemo(() => streak(days), [days]);
  const consistencyPct = useMemo(() => Math.round(consistency(days) * 100), [days]);
  const alignPct = useMemo(() => Math.round(alignmentScore(days)), [days]);

  return (
    <div className="card p-6 md:p-7 relative overflow-hidden">
      {/* Ambient blob (subtle, not loud) */}
      <div className="pointer-events-none absolute -top-20 -right-20 size-[320px] rounded-full bg-accent-500/10 blur-3xl" />

      {/* Header row */}
      <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-5 mb-6">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-accent-300/90 flex items-center gap-1.5">
            <Sparkles size={11} /> 369 Future Self Alignment
          </div>
          <h2 className="font-serif text-3xl tracking-tight mt-1">Today, codified.</h2>
          <p className="text-sm text-ink-300 mt-1.5 max-w-md">
            Three intentions. Six alignment checks. Nine reflections. Twelve minutes that anchor a day to the person you're becoming.
          </p>

          <div className="mt-3 flex items-center gap-1.5">
            <button
              onClick={() => setDate(dkey(addDays(fromKey(date), -1)))}
              className="p-1.5 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
              aria-label="Previous day"
            ><ChevronLeft size={14} /></button>
            <div className="text-[12px] font-medium tracking-tight px-2">
              {date === today ? 'Today · ' : ''}{fmtFullDate(fromKey(date))}
            </div>
            <button
              onClick={() => setDate(dkey(addDays(fromKey(date), 1)))}
              className="p-1.5 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
              aria-label="Next day"
            ><ChevronRight size={14} /></button>
            {date !== today && (
              <button
                onClick={() => setDate(today)}
                className="ml-1 text-[10px] text-accent-300 hover:text-accent-200"
              >Today</button>
            )}
          </div>
        </div>

        <div className="self-center md:self-auto">
          <ThreeSixNineRing morning={m} afternoon={a} night={n} />
        </div>
      </div>

      {/* Long-range metrics row */}
      <div className="grid grid-cols-3 gap-2 mb-6">
        <Metric icon={<Flame size={12} />}    label="Streak"      value={`${streakDays}d`}     hint="consecutive days fully closed" />
        <Metric icon={<Activity size={12} />} label="Consistency" value={`${consistencyPct}%`} hint="last 30 days" />
        <Metric icon={<Sparkles size={12} />} label="Alignment"   value={`${alignPct}%`}       hint="avg of afternoon checks" />
      </div>

      {/* Morning */}
      <PhaseBlock
        kind="morning"
        title="Morning · 3 intentions"
        sub="Three specific things you will complete today."
        icon={<Sunrise size={14} />}
        progress={m}
      >
        <div className="space-y-2">
          {entry.intentions.map((it, idx) => (
            <div
              key={it.id}
              className="flex items-center gap-2.5 group p-2 rounded-xl bg-white/[0.025] border border-white/[0.05] focus-within:border-orange-500/40 transition"
            >
              <button
                onClick={() => update369(date, (e) => ({
                  ...e,
                  intentions: e.intentions.map((x) => x.id === it.id ? { ...x, done: !x.done } : x),
                }))}
                className={cn(
                  'shrink-0 size-5 rounded-md border-[1.5px] grid place-items-center transition',
                  it.done
                    ? 'bg-gradient-to-b from-orange-400 to-orange-600 border-orange-400'
                    : 'border-white/15 hover:border-orange-400/60',
                )}
              >
                {it.done && <Check size={12} className="text-white" />}
              </button>
              <span className="text-[10px] tabular-nums text-ink-400 w-5 text-center">{idx + 1}</span>
              <input
                value={it.text}
                onChange={(e) => update369(date, (entry) => ({
                  ...entry,
                  intentions: entry.intentions.map((x) => x.id === it.id ? { ...x, text: e.target.value } : x),
                }))}
                placeholder={
                  idx === 0 ? 'The single most important thing.'
                  : idx === 1 ? 'A habit that compounds.'
                  : 'A small promise to yourself.'
                }
                className={cn(
                  'flex-1 bg-transparent outline-none text-sm placeholder:text-ink-500/70 leading-relaxed',
                  it.done && 'line-through text-ink-400',
                )}
              />
            </div>
          ))}
        </div>
      </PhaseBlock>

      {/* Afternoon */}
      <PhaseBlock
        kind="afternoon"
        title="Afternoon · 6 alignment checks"
        sub="Pause. Slide each one to where you actually are."
        icon={<Sun size={14} />}
        progress={a}
      >
        <div className="space-y-3">
          {AFTERNOON_PROMPTS.map((p, idx) => {
            const check = entry.alignment.find((x) => x.id === p.id)!;
            const tone = check.value >= 75 ? '#facc15' : check.value >= 45 ? '#f59e0b' : '#f43f5e';
            return (
              <div key={p.id} className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <span className="text-[10px] tabular-nums text-ink-400 mt-0.5">{idx + 1}</span>
                    <p className="text-sm text-ink-100 leading-snug">{p.text}</p>
                  </div>
                  <div
                    className="text-[11px] tabular-nums shrink-0 font-semibold"
                    style={{ color: check.answered ? tone : 'rgb(var(--ink-400))' }}
                  >
                    {check.answered ? `${check.value}%` : '—'}
                  </div>
                </div>
                <input
                  type="range"
                  min={0} max={100}
                  value={check.value}
                  onChange={(e) => update369(date, (entry) => ({
                    ...entry,
                    alignment: entry.alignment.map((x) =>
                      x.id === p.id ? { ...x, value: Number(e.target.value), answered: true } : x,
                    ),
                  }))}
                  className="w-full cursor-pointer"
                  style={{ accentColor: tone }}
                />
              </div>
            );
          })}
        </div>
      </PhaseBlock>

      {/* Night */}
      <PhaseBlock
        kind="night"
        title="Night · 9 reflection prompts"
        sub="Don't write to sound good. Write what's true."
        icon={<Moon size={14} />}
        progress={n}
        last
      >
        <div className="space-y-2.5">
          {NIGHT_PROMPTS.map((p, idx) => {
            const r = entry.reflections.find((x) => x.id === p.id)!;
            return (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05] focus-within:border-accent-500/40 transition"
              >
                <div className="flex items-start gap-2 mb-1">
                  <span className="text-[10px] tabular-nums text-ink-400 mt-0.5 w-4">{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-ink-100 leading-snug">{p.text}</div>
                    <div className="text-[10px] text-ink-400 mt-0.5">{p.sub}</div>
                  </div>
                </div>
                <textarea
                  value={r.response}
                  onChange={(e) => update369(date, (entry) => ({
                    ...entry,
                    reflections: entry.reflections.map((x) =>
                      x.id === p.id ? { ...x, response: e.target.value } : x,
                    ),
                  }))}
                  rows={2}
                  placeholder="Your honest answer…"
                  className="mt-1 ml-6 w-[calc(100%-1.5rem)] bg-transparent outline-none text-sm leading-relaxed resize-none placeholder:text-ink-500/70"
                />
              </div>
            );
          })}
        </div>
      </PhaseBlock>

      {/* Closed-day celebration */}
      <AnimatePresence>
        {totalPct === 100 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="mt-5 p-3 rounded-xl border border-accent-500/30 bg-gradient-to-r from-accent-500/10 via-accent-600/10 to-accent-700/10 flex items-center gap-2.5"
          >
            <Sparkles size={14} className="text-accent-300" />
            <div className="text-sm text-ink-100">
              Day closed. The streak grows by one — that's how identities are built.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- bits -----------------------------------------------------------------

function Metric({
  icon, label, value, hint,
}: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-400">
        {icon} {label}
      </div>
      <div className="mt-1 text-xl font-serif tracking-tight">{value}</div>
      <div className="text-[10px] text-ink-400 mt-0.5 truncate">{hint}</div>
    </div>
  );
}

const PHASE_THEME: Record<'morning' | 'afternoon' | 'night', { accent: string; from: string; to: string }> = {
  morning:   { accent: '#fb923c', from: '#f97316', to: '#fb923c' },
  afternoon: { accent: '#facc15', from: '#f59e0b', to: '#facc15' },
  night:     { accent: 'rgb(var(--accent-400))', from: 'rgb(var(--accent-500))', to: 'rgb(var(--accent-700))' },
};

function PhaseBlock({
  kind, title, sub, icon, progress, children, last,
}: {
  kind: 'morning' | 'afternoon' | 'night';
  title: string;
  sub: string;
  icon: React.ReactNode;
  progress: number;
  children: React.ReactNode;
  last?: boolean;
}) {
  const t = PHASE_THEME[kind];
  return (
    <section className={cn('relative', last ? '' : 'mb-5')}>
      <div className="flex items-center gap-2.5 mb-3">
        <div
          className="size-7 rounded-lg grid place-items-center text-white shadow-soft"
          style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{title}</div>
          <div className="text-[11px] text-ink-400">{sub}</div>
        </div>
        <div
          className="text-[11px] tabular-nums font-semibold shrink-0"
          style={{ color: progress > 0 ? t.accent : 'rgb(var(--ink-400))' }}
        >
          {Math.round(progress * 100)}%
        </div>
      </div>
      {/* Phase progress bar */}
      <div className="h-0.5 rounded-full bg-white/5 overflow-hidden mb-3">
        <motion.div
          className="h-full"
          style={{ background: `linear-gradient(90deg, ${t.from}, ${t.to})` }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      {children}
    </section>
  );
}
