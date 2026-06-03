import type {
  DateKey, DayData, ThreeSixNineCheck, ThreeSixNineEntry, ThreeSixNineIntention, ThreeSixNineReflection,
} from '@/types';
import { addDays, dkey } from './date';

// ---- Curated prompts (deliberately identity-focused, no clichés) -----------

export const AFTERNOON_PROMPTS: { id: string; text: string }[] = [
  { id: 'a-0', text: 'My actions today reflect the person I am becoming.' },
  { id: 'a-1', text: 'I protected my focus from low-value distractions.' },
  { id: 'a-2', text: 'I did the hardest important thing before the easy ones.' },
  { id: 'a-3', text: 'I kept the small promises I made to myself.' },
  { id: 'a-4', text: 'Today\'s choices serve my long-term vision, not just this hour.' },
  { id: 'a-5', text: 'I was in command of the day — not reacting to it.' },
];

export const NIGHT_PROMPTS: { id: string; text: string; sub: string }[] = [
  { id: 'n-0', text: 'What moved me closer to who I am becoming?',                      sub: 'Specific actions, not generalities.' },
  { id: 'n-1', text: 'Where did I trade short-term comfort for long-term progress?',    sub: 'Name the moment of the choice.' },
  { id: 'n-2', text: 'What pulled me off-course — and why did I let it?',               sub: 'Identifying it defuses it.' },
  { id: 'n-3', text: 'What did I learn about myself today?',                            sub: 'A pattern, a tendency, a strength.' },
  { id: 'n-4', text: 'What did I do that future me will thank me for?',                 sub: 'Even something small counts.' },
  { id: 'n-5', text: 'Where did I act — and where did I avoid?',                        sub: 'Honesty without judgment.' },
  { id: 'n-6', text: 'What single moment am I most proud of?',                          sub: 'Effort, restraint, follow-through.' },
  { id: 'n-7', text: 'What am I grateful for right now?',                               sub: 'Concrete, present-tense.' },
  { id: 'n-8', text: 'What is the one thing tomorrow demands of me?',                   sub: 'Pick the keystone, not the to-do list.' },
];

// ---- Empty / factory ------------------------------------------------------

export function emptyThreeSixNine(): ThreeSixNineEntry {
  return {
    intentions: [
      { id: 'm-0', text: '', done: false },
      { id: 'm-1', text: '', done: false },
      { id: 'm-2', text: '', done: false },
    ],
    alignment: AFTERNOON_PROMPTS.map((p) => ({ id: p.id, value: 50, answered: false })),
    reflections: NIGHT_PROMPTS.map((p) => ({ id: p.id, response: '' })),
  };
}

/** Ensures an entry has all 18 slots, repairing legacy / partial data. */
export function normalizeEntry(e: ThreeSixNineEntry | undefined): ThreeSixNineEntry {
  if (!e) return emptyThreeSixNine();
  const base = emptyThreeSixNine();
  const intentions: ThreeSixNineIntention[] = base.intentions.map((slot, i) => e.intentions?.[i] ?? slot);
  const alignment: ThreeSixNineCheck[] = base.alignment.map((slot, i) => e.alignment?.[i] ?? slot);
  const reflections: ThreeSixNineReflection[] = base.reflections.map((slot, i) => e.reflections?.[i] ?? slot);
  return { intentions, alignment, reflections, completedAt: e.completedAt };
}

// ---- Completion math ------------------------------------------------------

export function morningProgress(e: ThreeSixNineEntry): number {
  const filled = e.intentions.filter((i) => i.text.trim().length > 0).length;
  return filled / 3;
}
export function afternoonProgress(e: ThreeSixNineEntry): number {
  return e.alignment.filter((a) => a.answered).length / 6;
}
export function nightProgress(e: ThreeSixNineEntry): number {
  return e.reflections.filter((r) => r.response.trim().length > 0).length / 9;
}
export function totalProgress(e: ThreeSixNineEntry): number {
  return (
    e.intentions.filter((i) => i.text.trim().length > 0).length +
    e.alignment.filter((a) => a.answered).length +
    e.reflections.filter((r) => r.response.trim().length > 0).length
  ) / 18;
}
export function isFullyComplete(e: ThreeSixNineEntry): boolean {
  return totalProgress(e) >= 1;
}

// ---- Streak / consistency / alignment scores -----------------------------

/**
 * Streak = consecutive days (ending today) where the entry was fully completed.
 * If today isn't done yet, we still count from yesterday so the streak number
 * doesn't drop until the end of the day.
 */
export function streak(days: Record<DateKey, DayData>, anchor?: DateKey): number {
  const start = anchor ?? dkey(new Date());
  let cur = new Date(start);
  const todayEntry = days[start]?.threeSixNine;
  if (!todayEntry || !isFullyComplete(normalizeEntry(todayEntry))) {
    cur = addDays(cur, -1);
  }
  let n = 0;
  for (let i = 0; i < 3650; i++) {
    const k = dkey(cur);
    const e = days[k]?.threeSixNine;
    if (e && isFullyComplete(normalizeEntry(e))) {
      n++;
      cur = addDays(cur, -1);
    } else break;
  }
  return n;
}

/** Consistency = % of days in the last `windowDays` that were fully complete. */
export function consistency(days: Record<DateKey, DayData>, windowDays = 30, anchor?: DateKey): number {
  const start = anchor ?? dkey(new Date());
  let done = 0;
  for (let i = 0; i < windowDays; i++) {
    const k = dkey(addDays(new Date(start), -i));
    const e = days[k]?.threeSixNine;
    if (e && isFullyComplete(normalizeEntry(e))) done++;
  }
  return done / windowDays;
}

/** Alignment = average afternoon-slider value across answered checks in window. */
export function alignmentScore(days: Record<DateKey, DayData>, windowDays = 30, anchor?: DateKey): number {
  const start = anchor ?? dkey(new Date());
  let total = 0;
  let count = 0;
  for (let i = 0; i < windowDays; i++) {
    const k = dkey(addDays(new Date(start), -i));
    const e = days[k]?.threeSixNine;
    if (!e) continue;
    for (const a of e.alignment) {
      if (a.answered) { total += a.value; count++; }
    }
  }
  return count > 0 ? total / count : 0;
}

/** Used by the year/month heatmap and ring shimmer. */
export function dayCompletion(days: Record<DateKey, DayData>, date: DateKey): number {
  const e = days[date]?.threeSixNine;
  if (!e) return 0;
  return totalProgress(normalizeEntry(e));
}
