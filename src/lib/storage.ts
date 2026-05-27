import type { DayData, DateKey, Habit, HabitLogs, AppPrefs } from '@/types';
import { supabase, supabaseEnabled } from './supabase';

const LS_DAYS = 'lifeos.days.v1';
const LS_META = 'lifeos.meta.v1';
const LS_HABITS = 'lifeos.habits.v1';
const LS_HABIT_LOGS = 'lifeos.habitLogs.v1';
const LS_PREFS = 'lifeos.prefs.v1';

const DEFAULT_PREFS: AppPrefs = { accent: 'purple', defaultView: 'dashboard' };

type DayCache = Record<DateKey, DayData>;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export const storage = {
  // -- Days --
  loadAll(): DayCache {
    return readJson<DayCache>(LS_DAYS, {});
  },
  getDay(date: DateKey): DayData | undefined {
    return readJson<DayCache>(LS_DAYS, {})[date];
  },
  saveDay(day: DayData) {
    const cache = readJson<DayCache>(LS_DAYS, {});
    cache[day.date] = { ...day, updatedAt: Date.now() };
    writeJson(LS_DAYS, cache);
    if (supabaseEnabled && supabase) {
      supabase
        .from('days')
        .upsert({ date: day.date, data: cache[day.date] }, { onConflict: 'date' })
        .then(() => {});
    }
  },
  deleteDay(date: DateKey) {
    const cache = readJson<DayCache>(LS_DAYS, {});
    delete cache[date];
    writeJson(LS_DAYS, cache);
    if (supabaseEnabled && supabase) {
      supabase.from('days').delete().eq('date', date).then(() => {});
    }
  },
  async hydrateFromCloud(): Promise<DayCache> {
    if (!supabaseEnabled || !supabase) return readJson<DayCache>(LS_DAYS, {});
    const { data, error } = await supabase.from('days').select('date, data');
    if (error || !data) return readJson<DayCache>(LS_DAYS, {});
    const cache = readJson<DayCache>(LS_DAYS, {});
    for (const row of data) {
      const local = cache[row.date];
      const remote = row.data as DayData;
      if (!local || (remote.updatedAt ?? 0) > (local.updatedAt ?? 0)) {
        cache[row.date] = remote;
      }
    }
    writeJson(LS_DAYS, cache);
    return cache;
  },

  // -- Habits --
  loadHabits(): Habit[] {
    return readJson<Habit[]>(LS_HABITS, []);
  },
  saveHabits(habits: Habit[]) {
    writeJson(LS_HABITS, habits);
  },
  loadHabitLogs(): HabitLogs {
    return readJson<HabitLogs>(LS_HABIT_LOGS, {});
  },
  saveHabitLogs(logs: HabitLogs) {
    writeJson(LS_HABIT_LOGS, logs);
  },

  // -- App preferences --
  loadPrefs(): AppPrefs {
    return { ...DEFAULT_PREFS, ...readJson<Partial<AppPrefs>>(LS_PREFS, {}) };
  },
  savePrefs(prefs: AppPrefs) {
    writeJson(LS_PREFS, prefs);
  },

  meta: {
    get<T>(key: string, fallback: T): T {
      try {
        const raw = localStorage.getItem(`${LS_META}.${key}`);
        return raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        return fallback;
      }
    },
    set<T>(key: string, value: T) {
      localStorage.setItem(`${LS_META}.${key}`, JSON.stringify(value));
    },
  },
};
