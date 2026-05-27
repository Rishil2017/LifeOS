import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday as isTodayFn,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import type { DateKey } from '@/types';

export const dkey = (d: Date): DateKey => format(d, 'yyyy-MM-dd');
export const fromKey = (k: DateKey) => parseISO(k);

export function monthMatrix(anchor: Date) {
  const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 1 });
  const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 1 });
  const days: Date[] = [];
  let cur = start;
  while (cur <= end) {
    days.push(cur);
    cur = addDays(cur, 1);
  }
  return days;
}

export function weekMatrix(anchor: Date) {
  const start = startOfWeek(anchor, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export const fmtMonth = (d: Date) => format(d, 'MMMM yyyy');
export const fmtFullDate = (d: Date) => format(d, 'EEEE, MMMM d, yyyy');
export const fmtShortDate = (d: Date) => format(d, 'MMM d');
export const fmtDay = (d: Date) => format(d, 'd');
export const fmtWeekday = (d: Date) => format(d, 'EEE');

export { addDays, addMonths, subMonths, isSameDay, isSameMonth, isTodayFn as isToday };
