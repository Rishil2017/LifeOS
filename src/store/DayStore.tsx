import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AccentTheme, AppPrefs, DateKey, DayData, Habit, HabitLogs, ViewMode } from '@/types';
import { storage } from '@/lib/storage';
import { dkey } from '@/lib/date';

function emptyDay(date: DateKey): DayData {
  return {
    date,
    notesHtml: '',
    tasks: [],
    targets: [],
    media: [],
    links: [],
    stickerIds: [],
    timeline: [],
    updatedAt: 0,
  };
}

interface Ctx {
  // Days
  days: Record<DateKey, DayData>;
  selectedDate: DateKey;
  setSelectedDate: (d: DateKey) => void;
  getDay: (d: DateKey) => DayData;
  updateDay: (d: DateKey, patch: Partial<DayData> | ((prev: DayData) => DayData)) => void;

  // View / overlays
  viewMode: ViewMode;
  setViewMode: (v: ViewMode) => void;
  workspaceOpen: boolean;
  openWorkspace: (d: DateKey) => void;
  closeWorkspace: () => void;
  searchOpen: boolean;
  setSearchOpen: (b: boolean) => void;
  quickOpen: boolean;
  setQuickOpen: (b: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (b: boolean) => void;
  weeklyReviewOpen: boolean;
  setWeeklyReviewOpen: (b: boolean) => void;
  focusOpen: boolean;
  setFocusOpen: (b: boolean) => void;

  // Habits
  habits: Habit[];
  habitLogs: HabitLogs;
  addHabit: (h: Omit<Habit, 'id' | 'createdAt'>) => void;
  removeHabit: (id: string) => void;
  toggleHabit: (habitId: string, date: DateKey) => void;
  isHabitDone: (habitId: string, date: DateKey) => boolean;
  streakFor: (habitId: string, anchor?: DateKey) => number;

  // Focus tracking
  addFocusMinutes: (date: DateKey, mins: number) => void;

  // Prefs
  prefs: AppPrefs;
  setAccent: (a: AccentTheme) => void;
  setDefaultView: (v: ViewMode) => void;
}

const DayCtx = createContext<Ctx | null>(null);

const DEFAULT_HABITS: Habit[] = [
  { id: 'h-gym',   name: 'Workout',   emoji: '🏋️', color: '#f97316', createdAt: 0 },
  { id: 'h-read',  name: 'Read 30m',  emoji: '📚', color: '#10b981', createdAt: 0 },
  { id: 'h-deep',  name: 'Deep work', emoji: '🎯', color: '#a855f7', createdAt: 0 },
];

export function DayStoreProvider({ children }: { children: ReactNode }) {
  const [days, setDays] = useState<Record<DateKey, DayData>>(() => storage.loadAll());
  const [habits, setHabits] = useState<Habit[]>(() => {
    const stored = storage.loadHabits();
    if (stored.length === 0) {
      storage.saveHabits(DEFAULT_HABITS);
      return DEFAULT_HABITS;
    }
    return stored;
  });
  const [habitLogs, setHabitLogs] = useState<HabitLogs>(() => storage.loadHabitLogs());
  const [prefs, setPrefs] = useState<AppPrefs>(() => storage.loadPrefs());

  const [selectedDate, setSelectedDate] = useState<DateKey>(dkey(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>(prefs.defaultView);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);

  // Apply accent theme to the root element whenever it changes.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.accent);
  }, [prefs.accent]);

  // Cloud hydrate on mount (no-op when Supabase unset).
  useEffect(() => {
    storage.hydrateFromCloud().then((cache) => setDays({ ...cache }));
  }, []);

  // ---- Day persistence (debounced + batched) ----
  const pendingRef = useRef<Map<DateKey, DayData>>(new Map());
  const flushTimer = useRef<number | null>(null);
  const flush = useCallback(() => {
    pendingRef.current.forEach((d) => storage.saveDay(d));
    pendingRef.current.clear();
    flushTimer.current = null;
  }, []);

  const getDay = useCallback(
    (d: DateKey): DayData => days[d] ?? emptyDay(d),
    [days],
  );

  const updateDay = useCallback<Ctx['updateDay']>((d, patch) => {
    setDays((prev) => {
      const current = prev[d] ?? emptyDay(d);
      const next =
        typeof patch === 'function'
          ? (patch as (p: DayData) => DayData)(current)
          : { ...current, ...patch };
      next.updatedAt = Date.now();
      pendingRef.current.set(d, next);
      if (flushTimer.current) window.clearTimeout(flushTimer.current);
      flushTimer.current = window.setTimeout(flush, 350);
      return { ...prev, [d]: next };
    });
  }, [flush]);

  const openWorkspace = useCallback((d: DateKey) => {
    setSelectedDate(d);
    setWorkspaceOpen(true);
  }, []);
  const closeWorkspace = useCallback(() => setWorkspaceOpen(false), []);

  // ---- Habits ----
  const persistHabits = useCallback((next: Habit[]) => {
    setHabits(next);
    storage.saveHabits(next);
  }, []);
  const persistLogs = useCallback((next: HabitLogs) => {
    setHabitLogs(next);
    storage.saveHabitLogs(next);
  }, []);

  const addHabit = useCallback<Ctx['addHabit']>((h) => {
    const newHabit: Habit = {
      ...h,
      id: `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    persistHabits([...habits, newHabit]);
  }, [habits, persistHabits]);

  const removeHabit = useCallback<Ctx['removeHabit']>((id) => {
    persistHabits(habits.filter((h) => h.id !== id));
  }, [habits, persistHabits]);

  const toggleHabit = useCallback<Ctx['toggleHabit']>((habitId, date) => {
    const key = `${habitId}:${date}`;
    const next = { ...habitLogs };
    if (next[key]) delete next[key];
    else next[key] = true;
    persistLogs(next);
  }, [habitLogs, persistLogs]);

  const isHabitDone = useCallback<Ctx['isHabitDone']>(
    (habitId, date) => Boolean(habitLogs[`${habitId}:${date}`]),
    [habitLogs],
  );

  const streakFor = useCallback<Ctx['streakFor']>(
    (habitId, anchor) => {
      const todayKey = anchor ?? dkey(new Date());
      const cursor = new Date(todayKey);
      // If today isn't done yet, count from yesterday (streak preserved).
      if (!habitLogs[`${habitId}:${dkey(cursor)}`]) cursor.setDate(cursor.getDate() - 1);
      let streak = 0;
      // Cap iterations defensively at ~10 years.
      for (let i = 0; i < 3650; i++) {
        if (habitLogs[`${habitId}:${dkey(cursor)}`]) {
          streak++;
          cursor.setDate(cursor.getDate() - 1);
        } else break;
      }
      return streak;
    },
    [habitLogs],
  );

  // ---- Focus minute tracking ----
  const addFocusMinutes = useCallback<Ctx['addFocusMinutes']>((date, mins) => {
    updateDay(date, (d) => ({ ...d, focusMinutes: (d.focusMinutes ?? 0) + mins }));
  }, [updateDay]);

  // ---- Prefs ----
  const setAccent = useCallback<Ctx['setAccent']>((a) => {
    const next = { ...prefs, accent: a };
    setPrefs(next);
    storage.savePrefs(next);
  }, [prefs]);

  const setDefaultView = useCallback<Ctx['setDefaultView']>((v) => {
    const next = { ...prefs, defaultView: v };
    setPrefs(next);
    storage.savePrefs(next);
  }, [prefs]);

  // ---- Global keyboard shortcuts ----
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tgt = e.target as HTMLElement | null;
      const inField =
        tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable);
      const meta = e.metaKey || e.ctrlKey;

      if (meta && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setSearchOpen((v) => !v);
      } else if (meta && e.key.toLowerCase() === 'n') {
        e.preventDefault(); setQuickOpen((v) => !v);
      } else if (meta && e.key.toLowerCase() === 'f') {
        e.preventDefault(); setFocusOpen((v) => !v);
      } else if (!inField && e.key === '?') {
        e.preventDefault(); setShortcutsOpen((v) => !v);
      } else if (!inField && e.key.toLowerCase() === 't') {
        // Today
        const k = dkey(new Date());
        setSelectedDate(k);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuickOpen(false);
        setShortcutsOpen(false);
        setWeeklyReviewOpen(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const value = useMemo<Ctx>(() => ({
    days, selectedDate, setSelectedDate, getDay, updateDay,
    viewMode, setViewMode,
    workspaceOpen, openWorkspace, closeWorkspace,
    searchOpen, setSearchOpen,
    quickOpen, setQuickOpen,
    shortcutsOpen, setShortcutsOpen,
    weeklyReviewOpen, setWeeklyReviewOpen,
    focusOpen, setFocusOpen,
    habits, habitLogs, addHabit, removeHabit, toggleHabit, isHabitDone, streakFor,
    addFocusMinutes,
    prefs, setAccent, setDefaultView,
  }), [
    days, selectedDate, getDay, updateDay, viewMode, workspaceOpen, openWorkspace, closeWorkspace,
    searchOpen, quickOpen, shortcutsOpen, weeklyReviewOpen, focusOpen,
    habits, habitLogs, addHabit, removeHabit, toggleHabit, isHabitDone, streakFor,
    addFocusMinutes, prefs, setAccent, setDefaultView,
  ]);

  return <DayCtx.Provider value={value}>{children}</DayCtx.Provider>;
}

export function useDayStore() {
  const ctx = useContext(DayCtx);
  if (!ctx) throw new Error('useDayStore must be used within DayStoreProvider');
  return ctx;
}
