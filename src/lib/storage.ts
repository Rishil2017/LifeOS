import type { DayData, DateKey, Habit, HabitLogs, AppPrefs } from '@/types';
import { supabase, supabaseEnabled } from './supabase';

// ----------------------------------------------------------------------------
// Storage layer
//
// Strategy: local-first. Every read returns instantly from localStorage; every
// write also persists to Supabase in the background when (a) Supabase is
// configured and (b) a user is signed in. On login we hydrate every table
// from the cloud so the device "catches up" to the latest state.
// ----------------------------------------------------------------------------

const LS_DAYS       = 'lifeos.days.v1';
const LS_HABITS     = 'lifeos.habits.v1';
const LS_HABIT_LOGS = 'lifeos.habitLogs.v1';
const LS_PREFS      = 'lifeos.prefs.v1';
const LS_META       = 'lifeos.meta.v1';
const LS_USER       = 'lifeos.currentUser';

const DEFAULT_PREFS: AppPrefs = { accent: 'purple', defaultView: 'dashboard' };

type DayCache = Record<DateKey, DayData>;

// Persisted across reloads so the cache survives a refresh for the same
// signed-in user. Without this, every reload would wipe local data before
// re-hydrating from the cloud (slow + flickery).
let currentUserId: string | null = (() => {
  try { return localStorage.getItem(LS_USER); } catch { return null; }
})();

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

function canSync(): boolean {
  return supabaseEnabled && Boolean(supabase) && Boolean(currentUserId);
}

/**
 * Track the currently-signed-in user. Called from the auth gate on every
 * session change. Switching users (or signing out) clears the local cache so
 * the previous user's data is never visible to the next. Same-user reloads
 * no-op so the cache stays warm.
 */
export function setCurrentUser(userId: string | null) {
  if (currentUserId === userId) return;
  // Identity actually changed — wipe the per-user caches.
  localStorage.removeItem(LS_DAYS);
  localStorage.removeItem(LS_HABITS);
  localStorage.removeItem(LS_HABIT_LOGS);
  localStorage.removeItem(LS_PREFS);
  currentUserId = userId;
  if (userId) localStorage.setItem(LS_USER, userId);
  else localStorage.removeItem(LS_USER);
}

export function getCurrentUserId() {
  return currentUserId;
}

export const storage = {
  // ============================================================ DAYS ========

  loadAllDays(): DayCache {
    return readJson<DayCache>(LS_DAYS, {});
  },

  getDay(date: DateKey): DayData | undefined {
    return readJson<DayCache>(LS_DAYS, {})[date];
  },

  saveDay(day: DayData) {
    const cache = readJson<DayCache>(LS_DAYS, {});
    cache[day.date] = { ...day, updatedAt: Date.now() };
    writeJson(LS_DAYS, cache);
    if (canSync()) {
      supabase!
        .from('days')
        .upsert(
          {
            user_id: currentUserId,
            date: day.date,
            data: cache[day.date],
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,date' },
        )
        .then(() => {});
    }
  },

  deleteDay(date: DateKey) {
    const cache = readJson<DayCache>(LS_DAYS, {});
    delete cache[date];
    writeJson(LS_DAYS, cache);
    if (canSync()) {
      supabase!
        .from('days')
        .delete()
        .eq('user_id', currentUserId!)
        .eq('date', date)
        .then(() => {});
    }
  },

  async hydrateDaysFromCloud(): Promise<DayCache> {
    if (!canSync()) return readJson<DayCache>(LS_DAYS, {});
    const { data, error } = await supabase!
      .from('days')
      .select('date, data')
      .eq('user_id', currentUserId!);
    if (error || !data) return readJson<DayCache>(LS_DAYS, {});
    const cache: DayCache = {};
    for (const row of data) cache[row.date] = row.data as DayData;
    writeJson(LS_DAYS, cache);
    return cache;
  },

  // ============================================================ HABITS ======

  loadHabits(): Habit[] {
    return readJson<Habit[]>(LS_HABITS, []);
  },

  saveHabit(habit: Habit) {
    const list = readJson<Habit[]>(LS_HABITS, []);
    const idx = list.findIndex((h) => h.id === habit.id);
    if (idx >= 0) list[idx] = habit;
    else list.push(habit);
    writeJson(LS_HABITS, list);
    if (canSync()) {
      supabase!
        .from('habits')
        .upsert(
          {
            user_id: currentUserId,
            id: habit.id,
            name: habit.name,
            emoji: habit.emoji,
            color: habit.color,
            created_at: habit.createdAt,
            archived: habit.archived ?? false,
          },
          { onConflict: 'user_id,id' },
        )
        .then(() => {});
    }
  },

  deleteHabit(habitId: string) {
    const list = readJson<Habit[]>(LS_HABITS, []).filter((h) => h.id !== habitId);
    writeJson(LS_HABITS, list);
    if (canSync()) {
      supabase!
        .from('habits')
        .delete()
        .eq('user_id', currentUserId!)
        .eq('id', habitId)
        .then(() => {});
    }
  },

  /** Used for one-shot local seeding (e.g., default habits on first run). */
  primeHabitsLocal(habits: Habit[]) {
    writeJson(LS_HABITS, habits);
  },

  async hydrateHabitsFromCloud(): Promise<Habit[]> {
    if (!canSync()) return readJson<Habit[]>(LS_HABITS, []);
    const { data, error } = await supabase!
      .from('habits')
      .select('id, name, emoji, color, created_at, archived')
      .eq('user_id', currentUserId!)
      .order('created_at', { ascending: true });
    if (error || !data) return readJson<Habit[]>(LS_HABITS, []);
    const habits: Habit[] = data.map((r) => ({
      id: r.id,
      name: r.name,
      emoji: r.emoji,
      color: r.color,
      createdAt: Number(r.created_at),
      archived: r.archived ?? false,
    }));
    writeJson(LS_HABITS, habits);
    return habits;
  },

  // ======================================================== HABIT LOGS ======

  loadHabitLogs(): HabitLogs {
    return readJson<HabitLogs>(LS_HABIT_LOGS, {});
  },

  setHabitLog(habitId: string, date: DateKey, done: boolean) {
    const logs = readJson<HabitLogs>(LS_HABIT_LOGS, {});
    const key = `${habitId}:${date}`;
    if (done) logs[key] = true;
    else delete logs[key];
    writeJson(LS_HABIT_LOGS, logs);
    if (canSync()) {
      if (done) {
        supabase!
          .from('habit_logs')
          .upsert(
            { user_id: currentUserId, habit_id: habitId, date },
            { onConflict: 'user_id,habit_id,date' },
          )
          .then(() => {});
      } else {
        supabase!
          .from('habit_logs')
          .delete()
          .eq('user_id', currentUserId!)
          .eq('habit_id', habitId)
          .eq('date', date)
          .then(() => {});
      }
    }
  },

  async hydrateHabitLogsFromCloud(): Promise<HabitLogs> {
    if (!canSync()) return readJson<HabitLogs>(LS_HABIT_LOGS, {});
    const { data, error } = await supabase!
      .from('habit_logs')
      .select('habit_id, date')
      .eq('user_id', currentUserId!);
    if (error || !data) return readJson<HabitLogs>(LS_HABIT_LOGS, {});
    const logs: HabitLogs = {};
    for (const row of data) logs[`${row.habit_id}:${row.date}`] = true;
    writeJson(LS_HABIT_LOGS, logs);
    return logs;
  },

  // ============================================================ PREFS =======

  loadPrefs(): AppPrefs {
    return { ...DEFAULT_PREFS, ...readJson<Partial<AppPrefs>>(LS_PREFS, {}) };
  },

  savePrefs(prefs: AppPrefs) {
    writeJson(LS_PREFS, prefs);
    if (canSync()) {
      supabase!
        .from('user_prefs')
        .upsert(
          {
            user_id: currentUserId,
            data: prefs,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        )
        .then(() => {});
    }
  },

  async hydratePrefsFromCloud(): Promise<AppPrefs> {
    if (!canSync()) return readJson<AppPrefs>(LS_PREFS, DEFAULT_PREFS);
    const { data, error } = await supabase!
      .from('user_prefs')
      .select('data')
      .eq('user_id', currentUserId!)
      .maybeSingle();
    if (error || !data) {
      return { ...DEFAULT_PREFS, ...readJson<Partial<AppPrefs>>(LS_PREFS, {}) };
    }
    const prefs = { ...DEFAULT_PREFS, ...((data.data as Partial<AppPrefs>) ?? {}) };
    writeJson(LS_PREFS, prefs);
    return prefs;
  },

  // ============================================================ MEDIA =======

  /**
   * Uploads a file to the user's private folder in the `media` bucket and
   * returns its public URL. Returns null if cloud sync is unavailable so the
   * caller can fall back to a base64 data URL.
   */
  async uploadMedia(file: File): Promise<string | null> {
    if (!canSync()) return null;
    const safeExt = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${currentUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const { error } = await supabase!.storage.from('media').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || undefined,
    });
    if (error) {
      console.error('[uploadMedia] failed', error);
      return null;
    }
    const { data } = supabase!.storage.from('media').getPublicUrl(path);
    return data.publicUrl;
  },

  /**
   * Best-effort delete of a media object given its public URL. Silently
   * no-ops if cloud sync isn't available or the URL isn't ours.
   */
  async deleteMediaByUrl(url: string): Promise<void> {
    if (!canSync()) return;
    const marker = '/storage/v1/object/public/media/';
    const idx = url.indexOf(marker);
    if (idx < 0) return;
    const path = url.slice(idx + marker.length);
    await supabase!.storage.from('media').remove([path]);
  },

  // ============================================================ META ========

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
