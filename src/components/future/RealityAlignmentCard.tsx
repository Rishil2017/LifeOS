import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Scale, TrendingUp, AlertTriangle } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { addDays, dkey } from '@/lib/date';
import { stripHtml } from '@/lib/utils';

/**
 * Reality Alignment = how closely your last 7 days of action match the
 * person you say you're becoming. Not preachy — just a mirror.
 *
 * Score components (each 0–100, averaged with weights):
 *   - Habit completion rate     (40%)  · do you do what you said you'd do?
 *   - Task completion rate      (25%)  · do you finish what you start?
 *   - Days with reflection      (15%)  · do you check in with yourself?
 *   - Days with any activity    (20%)  · do you show up?
 */
export function RealityAlignmentCard() {
  const { days, habits, isHabitDone, futureSelf } = useDayStore();

  const { score, breakdown } = useMemo(() => {
    const today = new Date();
    const last7 = Array.from({ length: 7 }, (_, i) => dkey(addDays(today, -i)));

    // Habit completion across all habits × 7 days
    let habitDone = 0, habitTotal = 0;
    for (const h of habits) {
      for (const k of last7) {
        habitTotal++;
        if (isHabitDone(h.id, k)) habitDone++;
      }
    }
    const habitRate = habitTotal ? (habitDone / habitTotal) * 100 : 50;

    // Task completion
    let tasksDone = 0, tasksTotal = 0;
    let reflectionDays = 0, activeDays = 0;
    for (const k of last7) {
      const d = days[k];
      if (!d) continue;
      tasksDone += d.tasks.filter((t) => t.done).length;
      tasksTotal += d.tasks.length;
      const r = d.reflection;
      if (r && (r.wins || r.learned || r.grateful || r.movedCloser || r.proud)) reflectionDays++;
      const hasAny = d.tasks.length || d.media.length || d.links.length || d.stickerIds.length || stripHtml(d.notesHtml) || d.mood;
      if (hasAny) activeDays++;
    }
    const taskRate = tasksTotal ? (tasksDone / tasksTotal) * 100 : 50;
    const reflectionRate = (reflectionDays / 7) * 100;
    const activeRate = (activeDays / 7) * 100;

    const score = Math.round(
      habitRate * 0.40 +
      taskRate * 0.25 +
      reflectionRate * 0.15 +
      activeRate * 0.20,
    );

    return {
      score,
      breakdown: {
        habits: Math.round(habitRate),
        tasks: Math.round(taskRate),
        reflection: Math.round(reflectionRate),
        active: Math.round(activeRate),
      },
    };
  }, [days, habits, isHabitDone]);

  const insight = useMemo(() => {
    if (futureSelf.identityStatements.length === 0) {
      return 'Add identity statements above to start measuring alignment.';
    }
    if (score >= 85) return 'Your actions are matching your stated identity. Keep the rhythm.';
    if (score >= 70) return 'Mostly aligned. One or two small leaks worth tightening.';
    if (score >= 50) return 'Half-aligned. The gap between what you say and what you do is widening.';
    if (score >= 30) return 'Misaligned. Your stated identity and your daily actions are not the same person.';
    return 'Almost no alignment this week. Start tiny — one habit, one task, one reflection.';
  }, [score, futureSelf.identityStatements.length]);

  const tone = score >= 70 ? 'good' : score >= 50 ? 'mid' : 'low';
  const toneColor = tone === 'good' ? '#22c55e' : tone === 'mid' ? '#eab308' : '#f43f5e';

  const size = 132;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (score / 100) * circumference;

  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-4">
        <Scale size={14} className="text-accent-400" />
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Reality alignment</div>
          <div className="text-lg font-medium mt-0.5">Goals vs actions · last 7 days</div>
        </div>
      </div>

      <div className="grid md:grid-cols-[auto_1fr] gap-5 items-center">
        <div className="relative grid place-items-center mx-auto" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90 absolute inset-0">
            <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
            <motion.circle
              cx={size/2} cy={size/2} r={radius}
              fill="none" stroke={toneColor} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: circumference - dash }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
          </svg>
          <div className="relative text-center">
            <div className="font-serif text-3xl leading-none tabular-nums" style={{ color: toneColor }}>
              {score}
            </div>
            <div className="text-[9px] uppercase tracking-[0.18em] text-ink-400 mt-1">aligned</div>
          </div>
        </div>

        <div>
          <p className="text-sm text-ink-200 leading-relaxed flex items-start gap-2">
            {tone === 'good' ? <TrendingUp size={14} className="mt-0.5 shrink-0 text-emerald-400" />
              : <AlertTriangle size={14} className="mt-0.5 shrink-0" style={{ color: toneColor }} />}
            <span>{insight}</span>
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <Bar label="Habits"     value={breakdown.habits}     color="#a855f7" />
            <Bar label="Tasks"      value={breakdown.tasks}      color="#06b6d4" />
            <Bar label="Reflection" value={breakdown.reflection} color="#22c55e" />
            <Bar label="Showed up"  value={breakdown.active}     color="#f97316" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-ink-400 mb-1">
        <span>{label}</span>
        <span className="tabular-nums" style={{ color }}>{value}%</span>
      </div>
      <div className="h-1 bg-white/5 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}
