import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { addDays, dkey, fromKey } from '@/lib/date';
import { format, startOfWeek } from 'date-fns';
import { MOODS, moodById } from '@/lib/mood';
import { stripHtml, cn } from '@/lib/utils';
import { X, ArrowUpRight, Sparkles } from 'lucide-react';

export function WeeklyReview() {
  const { weeklyReviewOpen, setWeeklyReviewOpen, days, habits, isHabitDone, openWorkspace } = useDayStore();

  const week = useMemo(() => {
    const start = startOfWeek(new Date(), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, []);

  const summary = useMemo(() => {
    let tasksDone = 0, tasksTotal = 0, focusMins = 0, media = 0, words = 0, reflections = 0;
    for (const d of week) {
      const day = days[dkey(d)];
      if (!day) continue;
      tasksDone += day.tasks.filter((t) => t.done).length;
      tasksTotal += day.tasks.length;
      focusMins += day.focusMinutes ?? 0;
      media += day.media.length;
      words += stripHtml(day.notesHtml).split(/\s+/).filter(Boolean).length;
      if (day.reflection && (day.reflection.wins || day.reflection.learned || day.reflection.grateful)) reflections++;
    }
    return { tasksDone, tasksTotal, focusMins, media, words, reflections };
  }, [days, week]);

  return (
    <AnimatePresence>
      {weeklyReviewOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[58] bg-black/65 backdrop-blur-sm"
            onClick={() => setWeeklyReviewOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[59] grid place-items-center p-4 pointer-events-none"
          >
            <div className="card bg-ink-900/95 border-white/10 shadow-panel w-full max-w-[860px] pointer-events-auto overflow-hidden max-h-[88vh] overflow-y-auto">
              <div className="px-6 py-5 border-b border-white/[0.06] flex items-center gap-3">
                <Sparkles size={16} className="text-accent-400" />
                <div>
                  <div className="text-[10px] uppercase tracking-[0.22em] text-accent-300/80">Weekly review</div>
                  <div className="text-xl font-serif">
                    {format(week[0], 'MMM d')} — {format(week[6], 'MMM d, yyyy')}
                  </div>
                </div>
                <button
                  onClick={() => setWeeklyReviewOpen(false)}
                  className="ml-auto p-2 rounded-lg hover:bg-white/10"
                  aria-label="Close"
                ><X size={18} /></button>
              </div>

              <div className="p-6 space-y-6">
                {/* Stats row */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <Stat label="Tasks done" value={`${summary.tasksDone}${summary.tasksTotal ? `/${summary.tasksTotal}` : ''}`} />
                  <Stat label="Focus min" value={String(summary.focusMins)} />
                  <Stat label="Media" value={String(summary.media)} />
                  <Stat label="Words" value={String(summary.words)} />
                  <Stat label="Reflections" value={String(summary.reflections)} />
                </div>

                {/* Mood graph */}
                <section>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-2">Mood across the week</div>
                  <div className="grid grid-cols-7 gap-2">
                    {week.map((d) => {
                      const day = days[dkey(d)];
                      const m = moodById(day?.mood);
                      const idx = MOODS.findIndex((x) => x.id === day?.mood);
                      // 0 = best, MOODS.length-1 = worst → invert for bar height.
                      const heightPct = idx >= 0 ? (1 - idx / (MOODS.length - 1)) * 100 : 0;
                      return (
                        <button
                          key={dkey(d)}
                          onClick={() => { setWeeklyReviewOpen(false); openWorkspace(dkey(d)); }}
                          className="group rounded-xl bg-white/[0.025] border border-white/[0.05] p-2 hover:border-accent-500/40 transition flex flex-col items-center gap-2"
                        >
                          <div className="text-[10px] uppercase text-ink-400">{format(d, 'EEE')}</div>
                          <div className="text-base font-serif">{format(d, 'd')}</div>
                          <div className="h-16 w-full grid items-end">
                            <div
                              className="w-full rounded-md"
                              style={{
                                height: `${heightPct || 6}%`,
                                background: m
                                  ? `linear-gradient(to top, ${m.color}, ${m.color}aa)`
                                  : 'rgba(255,255,255,0.05)',
                              }}
                            />
                          </div>
                          <div className="text-lg leading-none">{m?.emoji ?? '·'}</div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Habit grid */}
                {habits.length > 0 && (
                  <section>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-2">Habit completion</div>
                    <div className="space-y-1">
                      {habits.map((h) => {
                        const cells = week.map((d) => isHabitDone(h.id, dkey(d)));
                        const completed = cells.filter(Boolean).length;
                        return (
                          <div key={h.id} className="flex items-center gap-3">
                            <div className="w-32 flex items-center gap-2 text-sm truncate">
                              <span>{h.emoji}</span>
                              <span className="truncate">{h.name}</span>
                            </div>
                            <div className="flex gap-1 flex-1">
                              {cells.map((on, i) => (
                                <div
                                  key={i}
                                  className="flex-1 h-7 rounded-md transition"
                                  style={{
                                    background: on ? `${h.color}` : 'rgba(255,255,255,0.04)',
                                    opacity: on ? 0.9 : 1,
                                  }}
                                />
                              ))}
                            </div>
                            <div className="w-12 text-right text-xs tabular-nums text-ink-300">{completed}/7</div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Reflections summary */}
                <section>
                  <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-2">Reflections</div>
                  <div className="grid md:grid-cols-2 gap-2">
                    {week.map((d) => {
                      const day = days[dkey(d)];
                      const r = day?.reflection;
                      const hasAny = r && (r.wins || r.learned || r.grateful);
                      if (!hasAny) return null;
                      return (
                        <button
                          key={dkey(d)}
                          onClick={() => { setWeeklyReviewOpen(false); openWorkspace(dkey(d)); }}
                          className={cn(
                            'text-left p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]',
                            'hover:border-accent-500/40 hover:bg-white/[0.04] transition group',
                          )}
                        >
                          <div className="flex items-center justify-between text-[10px] text-ink-400 uppercase tracking-wider">
                            <span>{format(d, 'EEEE · MMM d')}</span>
                            <ArrowUpRight size={11} className="opacity-0 group-hover:opacity-100 transition" />
                          </div>
                          {r.wins && <p className="mt-1.5 text-xs text-ink-200 line-clamp-2"><span className="text-accent-300">✦ </span>{r.wins}</p>}
                          {r.learned && <p className="mt-1 text-xs text-ink-300 line-clamp-2"><span className="text-accent-300">↳ </span>{r.learned}</p>}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
      <div className="text-[10px] uppercase tracking-wider text-ink-400">{label}</div>
      <div className="text-2xl font-serif mt-0.5 tabular-nums">{value}</div>
    </div>
  );
}
