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
import type {
  AccentTheme, AppPrefs, CustomAccent, DateKey, DayData, FutureSelfData,
  Habit, HabitLogs, Milestone, ProofMoment, ThreeSixNineEntry, VisionItem, ViewMode, WallpaperConfig,
} from '@/types';
import { storage } from '@/lib/storage';
import { supabase, supabaseEnabled } from '@/lib/supabase';
import { onAuthStateChange } from '@/lib/auth';
import { dkey } from '@/lib/date';
import {
  generateFullDemo, generateDecemberDemo, DEMO_SEED_KEY, isAnyDemoDate,
} from '@/lib/demoData';
import { emptyThreeSixNine, normalizeEntry, isFullyComplete } from '@/lib/threeSixNine';
import {
  applyAccentPalette, clearAccentOverrides,
  generateSolidPalette, generateGradientPalette, isValidHex,
} from '@/lib/colorMath';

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
  setCustomAccent: (c: CustomAccent) => void;
  setWallpaper: (w: WallpaperConfig) => void;

  // Future Self
  futureSelf: FutureSelfData;
  updateFutureSelf: (patch: Partial<FutureSelfData> | ((p: FutureSelfData) => FutureSelfData)) => void;
  addIdentityStatement: (text: string) => void;
  removeIdentityStatement: (id: string) => void;
  toggleIdentityPin: (id: string) => void;
  addMilestone: (m: Omit<Milestone, 'id' | 'createdAt' | 'status' | 'progress'> & Partial<Pick<Milestone, 'status' | 'progress'>>) => void;
  updateMilestone: (id: string, patch: Partial<Milestone>) => void;
  removeMilestone: (id: string) => void;
  addVisionItem: (item: Omit<VisionItem, 'id' | 'addedAt'>) => void;
  updateVisionItem: (id: string, patch: Partial<VisionItem>) => void;
  removeVisionItem: (id: string) => void;
  addProof: (p: Omit<ProofMoment, 'id' | 'createdAt'>) => void;
  removeProof: (id: string) => void;

  // Fullscreen modes
  visualizationOpen: boolean;
  setVisualizationOpen: (b: boolean) => void;
  lockInOpen: boolean;
  setLockInOpen: (b: boolean) => void;
  settingsOpen: boolean;
  setSettingsOpen: (b: boolean) => void;

  // 369 Future Self Alignment ritual
  update369: (date: DateKey, patch: Partial<ThreeSixNineEntry> | ((p: ThreeSixNineEntry) => ThreeSixNineEntry)) => void;

  // Month-level sketch overlay (write directly on the Month view)
  monthSketchActive: boolean;
  setMonthSketchActive: (b: boolean) => void;
  updateMonthDrawing: (monthKey: string, snapshot: any) => void;

  // Demo data control
  clearAprilDemo: () => void;

  // Sync status
  syncing: boolean;
}

const DayCtx = createContext<Ctx | null>(null);

const DEFAULT_HABITS: Habit[] = [
  { id: 'h-gym',   name: 'Workout',   emoji: '🏋️', color: '#f97316', createdAt: 0 },
  { id: 'h-read',  name: 'Read 30m',  emoji: '📚', color: '#10b981', createdAt: 0 },
  { id: 'h-deep',  name: 'Deep work', emoji: '🎯', color: '#a855f7', createdAt: 0 },
];

const DEFAULT_FUTURE_SELF: FutureSelfData = {
  visionItems: [],
  identityStatements: [],
  milestones: [],
  proofs: [],
};

function rid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function DayStoreProvider({ children }: { children: ReactNode }) {
  const [days, setDays] = useState<Record<DateKey, DayData>>(() => storage.loadAllDays());
  const [habits, setHabits] = useState<Habit[]>(() => {
    const stored = storage.loadHabits();
    if (stored.length === 0) {
      // Seed defaults locally only — cloud sync (if any) will overwrite once
      // hydrated. We don't push these defaults to the cloud because the user
      // may have intentionally cleared them on another device.
      storage.primeHabitsLocal(DEFAULT_HABITS);
      return DEFAULT_HABITS;
    }
    return stored;
  });
  const [habitLogs, setHabitLogs] = useState<HabitLogs>(() => storage.loadHabitLogs());
  const [prefs, setPrefs] = useState<AppPrefs>(() => storage.loadPrefs());
  const [syncing, setSyncing] = useState(false);

  const [selectedDate, setSelectedDate] = useState<DateKey>(dkey(new Date()));
  const [viewMode, setViewMode] = useState<ViewMode>(prefs.defaultView);
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [weeklyReviewOpen, setWeeklyReviewOpen] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [visualizationOpen, setVisualizationOpen] = useState(false);
  const [lockInOpen, setLockInOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [monthSketchActive, setMonthSketchActive] = useState(false);

  // Apply accent theme to the root element whenever it changes.
  // - Preset themes: just flip [data-theme] so the CSS block wins, and clear
  //   any leftover inline --accent-* overrides.
  // - 'custom': compute the palette from prefs.customAccent and set the vars
  //   inline (inline wins over the attribute selector).
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.accent === 'custom' && prefs.customAccent) {
      const c = prefs.customAccent;
      const palette = c.mode === 'gradient' && c.color2 && isValidHex(c.color2)
        ? generateGradientPalette(c.color1, c.color2)
        : generateSolidPalette(c.color1);
      applyAccentPalette(palette);
      root.setAttribute('data-theme', 'custom');
    } else {
      clearAccentOverrides();
      root.setAttribute('data-theme', prefs.accent);
    }
  }, [prefs.accent, prefs.customAccent]);

  // ---------------------------------------------------------------------------
  // Cloud hydration — runs whenever the auth state changes (login, logout).
  // ---------------------------------------------------------------------------
  const hydrateAll = useCallback(async () => {
    setSyncing(true);
    try {
      // Load from cloud when configured, otherwise pull the local snapshot.
      let d: Record<DateKey, DayData>;
      let h: Habit[];
      let hl: HabitLogs;
      let p: AppPrefs;
      if (supabaseEnabled) {
        [d, h, hl, p] = await Promise.all([
          storage.hydrateDaysFromCloud(),
          storage.hydrateHabitsFromCloud(),
          storage.hydrateHabitLogsFromCloud(),
          storage.hydratePrefsFromCloud(),
        ]);
      } else {
        d  = storage.loadAllDays();
        h  = storage.loadHabits();
        hl = storage.loadHabitLogs();
        p  = storage.loadPrefs();
      }

      // ----- One-time showcase seed: April productivity + May trading -----
      // Runs once per device. Re-runs automatically when DEMO_SEED_KEY is
      // bumped (currently v5). Days are added only if the slot is empty so
      // we never clobber real user entries. The Future Self bundle is
      // replaced with the trading-themed version — the user explicitly
      // asked for trading-only vision board, identity and milestones.
      if (!localStorage.getItem(DEMO_SEED_KEY)) {
        const demo = generateFullDemo();
        // v6: also fill December 2026 (past days complete, future days planned).
        const dec = generateDecemberDemo();
        Object.assign(demo.days, dec.days);
        Object.assign(demo.habitLogs, dec.habitLogs);

        // Days — fill any April / May slot that's currently empty.
        Object.values(demo.days).forEach((day) => {
          if (!d[day.date]) {
            storage.saveDay(day);
            d[day.date] = day;
          }
        });

        // Habits — additive (never remove the user's).
        const existing = new Set(h.map((hb) => hb.id));
        demo.habits.forEach((hb) => {
          if (!existing.has(hb.id)) { storage.saveHabit(hb); h.push(hb); }
        });

        // Habit logs (both April + May) — additive.
        Object.keys(demo.habitLogs).forEach((k) => {
          if (!hl[k]) {
            const [hid, date] = k.split(':');
            storage.setHabitLog(hid, date, true);
            hl[k] = true;
          }
        });

        // Future Self — replace with the trading showcase bundle.
        // Only fill it if the user has nothing there yet.
        if (!p.futureSelf || !(p.futureSelf.visionItems?.length || p.futureSelf.identityStatements?.length)) {
          p = { ...p, futureSelf: demo.futureSelf };
          storage.savePrefs(p);
        }

        localStorage.setItem(DEMO_SEED_KEY, '1');
      }

      setDays(d);
      setHabits(h.length ? h : DEFAULT_HABITS);
      setHabitLogs(hl);
      setPrefs(p);
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    // Initial hydrate (handles the case where a valid session already exists).
    hydrateAll();
    // Re-hydrate on every auth-state transition.
    const unsub = onAuthStateChange((session) => {
      if (session) {
        hydrateAll();
      } else {
        // Signed out — wipe in-memory state to defaults. Storage layer
        // already cleared the localStorage caches via setCurrentUser(null).
        setDays({});
        setHabits(DEFAULT_HABITS);
        setHabitLogs({});
        setPrefs({ accent: 'purple', defaultView: 'dashboard' });
      }
    });
    return unsub;
  }, [hydrateAll]);

  // ---------------------------------------------------------------------------
  // Realtime subscription — push updates from other devices instantly.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (!supabaseEnabled || !supabase) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const unsub = onAuthStateChange((session) => {
      // Tear down any previous channel.
      if (channel) {
        supabase!.removeChannel(channel);
        channel = null;
      }
      if (!session) return;
      const uid = session.user.id;
      channel = supabase!
        .channel(`lifeos-${uid}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'days',       filter: `user_id=eq.${uid}` }, () => storage.hydrateDaysFromCloud().then(setDays))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'habits',     filter: `user_id=eq.${uid}` }, () => storage.hydrateHabitsFromCloud().then((h) => setHabits(h.length ? h : DEFAULT_HABITS)))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'habit_logs', filter: `user_id=eq.${uid}` }, () => storage.hydrateHabitLogsFromCloud().then(setHabitLogs))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'user_prefs', filter: `user_id=eq.${uid}` }, () => storage.hydratePrefsFromCloud().then(setPrefs))
        .subscribe();
    });

    return () => {
      if (channel && supabase) supabase.removeChannel(channel);
      unsub();
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Day persistence (debounced + batched).
  // ---------------------------------------------------------------------------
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

  // ---------------------------------------------------------------------------
  // Habits — each mutation writes through storage (local + cloud).
  // ---------------------------------------------------------------------------
  const addHabit = useCallback<Ctx['addHabit']>((h) => {
    const newHabit: Habit = {
      ...h,
      id: `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
    };
    storage.saveHabit(newHabit);
    setHabits((prev) => [...prev, newHabit]);
  }, []);

  const removeHabit = useCallback<Ctx['removeHabit']>((id) => {
    storage.deleteHabit(id);
    setHabits((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const toggleHabit = useCallback<Ctx['toggleHabit']>((habitId, date) => {
    const key = `${habitId}:${date}`;
    setHabitLogs((prev) => {
      const willBeDone = !prev[key];
      storage.setHabitLog(habitId, date, willBeDone);
      const next = { ...prev };
      if (willBeDone) next[key] = true;
      else delete next[key];
      return next;
    });
  }, []);

  const isHabitDone = useCallback<Ctx['isHabitDone']>(
    (habitId, date) => Boolean(habitLogs[`${habitId}:${date}`]),
    [habitLogs],
  );

  const streakFor = useCallback<Ctx['streakFor']>(
    (habitId, anchor) => {
      const todayKey = anchor ?? dkey(new Date());
      const cursor = new Date(todayKey);
      if (!habitLogs[`${habitId}:${dkey(cursor)}`]) cursor.setDate(cursor.getDate() - 1);
      let streak = 0;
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

  // ---------------------------------------------------------------------------
  // Demo data — clear the April 2026 showcase entries (and stop re-seeding).
  // ---------------------------------------------------------------------------
  const clearAprilDemo = useCallback(() => {
    const isDemoDay = (k: string) => isAnyDemoDate(k) || !!days[k]?.isDemo;
    const demoKeys = new Set(Object.keys(days).filter(isDemoDay));
    demoKeys.forEach((d) => storage.deleteDay(d));
    setDays((prev) => {
      const next: Record<DateKey, DayData> = {};
      for (const [k, v] of Object.entries(prev)) {
        if (!demoKeys.has(k)) next[k] = v;
      }
      return next;
    });
    Object.keys(habitLogs).forEach((k) => {
      const date = k.split(':')[1];
      if (date && demoKeys.has(date)) {
        const [hid, d] = k.split(':');
        storage.setHabitLog(hid, d, false);
      }
    });
    setHabitLogs((prev) => {
      const next: HabitLogs = {};
      for (const k of Object.keys(prev)) {
        const date = k.split(':')[1];
        if (!date || !demoKeys.has(date)) next[k] = true;
      }
      return next;
    });
    // Reset Future Self to a blank slate — the showcase bundle is part of
    // the same demo and would otherwise linger after Clear.
    const cleared: AppPrefs = {
      ...prefs,
      futureSelf: {
        visionItems: [],
        identityStatements: [],
        milestones: [],
        proofs: [],
      },
    };
    setPrefs(cleared);
    storage.savePrefs(cleared);
    // Remember so we don't re-seed on next load.
    localStorage.setItem(DEMO_SEED_KEY, '1');
  }, [days, habitLogs, prefs]);

  // ---------------------------------------------------------------------------
  // Month sketch — per-month tldraw snapshot stored under prefs.monthDrawings
  // ---------------------------------------------------------------------------
  const updateMonthDrawing = useCallback<Ctx['updateMonthDrawing']>((monthKey, snapshot) => {
    setPrefs((prev) => {
      const next: AppPrefs = {
        ...prev,
        monthDrawings: { ...(prev.monthDrawings ?? {}), [monthKey]: snapshot },
      };
      storage.savePrefs(next);
      return next;
    });
  }, []);

  // ---------------------------------------------------------------------------
  // 369 ritual — patch the per-day entry, auto-stamp completedAt when full.
  // ---------------------------------------------------------------------------
  const update369 = useCallback<Ctx['update369']>((date, patch) => {
    updateDay(date, (day) => {
      const current = normalizeEntry(day.threeSixNine);
      const next =
        typeof patch === 'function'
          ? (patch as (p: ThreeSixNineEntry) => ThreeSixNineEntry)(current)
          : { ...current, ...patch };
      const completed = isFullyComplete(next);
      const stamped: ThreeSixNineEntry = {
        ...next,
        completedAt: completed ? (next.completedAt ?? Date.now()) : undefined,
      };
      return { ...day, threeSixNine: stamped };
    });
  }, [updateDay]);

  // ---------------------------------------------------------------------------
  // Focus minutes
  // ---------------------------------------------------------------------------
  const addFocusMinutes = useCallback<Ctx['addFocusMinutes']>((date, mins) => {
    updateDay(date, (d) => ({ ...d, focusMinutes: (d.focusMinutes ?? 0) + mins }));
  }, [updateDay]);

  // ---------------------------------------------------------------------------
  // Prefs — each setter pushes through storage (local + cloud).
  // ---------------------------------------------------------------------------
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

  const setCustomAccent = useCallback<Ctx['setCustomAccent']>((c) => {
    const next = { ...prefs, accent: 'custom' as AccentTheme, customAccent: c };
    setPrefs(next);
    storage.savePrefs(next);
  }, [prefs]);

  const setWallpaper = useCallback<Ctx['setWallpaper']>((w) => {
    const next = { ...prefs, wallpaper: w };
    setPrefs(next);
    storage.savePrefs(next);
  }, [prefs]);

  // ---------------------------------------------------------------------------
  // Future Self — all mutations go through prefs so they piggyback on the
  // existing user_prefs row sync (local + cloud + realtime).
  // ---------------------------------------------------------------------------
  const futureSelf = useMemo<FutureSelfData>(
    () => prefs.futureSelf ?? DEFAULT_FUTURE_SELF,
    [prefs.futureSelf],
  );

  const updateFutureSelf = useCallback<Ctx['updateFutureSelf']>((patch) => {
    setPrefs((prev) => {
      const cur = prev.futureSelf ?? DEFAULT_FUTURE_SELF;
      const nextFS = typeof patch === 'function'
        ? (patch as (p: FutureSelfData) => FutureSelfData)(cur)
        : { ...cur, ...patch };
      const next = { ...prev, futureSelf: nextFS };
      storage.savePrefs(next);
      return next;
    });
  }, []);

  const addIdentityStatement = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    updateFutureSelf((fs) => ({
      ...fs,
      identityStatements: [
        ...fs.identityStatements,
        { id: rid('id'), text: t, createdAt: Date.now() },
      ],
    }));
  }, [updateFutureSelf]);

  const removeIdentityStatement = useCallback((id: string) => {
    updateFutureSelf((fs) => ({
      ...fs,
      identityStatements: fs.identityStatements.filter((s) => s.id !== id),
    }));
  }, [updateFutureSelf]);

  const toggleIdentityPin = useCallback((id: string) => {
    updateFutureSelf((fs) => ({
      ...fs,
      identityStatements: fs.identityStatements.map((s) =>
        s.id === id ? { ...s, pinned: !s.pinned } : s,
      ),
    }));
  }, [updateFutureSelf]);

  const addMilestone = useCallback<Ctx['addMilestone']>((m) => {
    updateFutureSelf((fs) => ({
      ...fs,
      milestones: [
        ...fs.milestones,
        {
          ...m,
          id: rid('ms'),
          createdAt: Date.now(),
          status: m.status ?? 'pending',
          progress: m.progress ?? 0,
        } as Milestone,
      ],
    }));
  }, [updateFutureSelf]);

  const updateMilestone = useCallback((id: string, patch: Partial<Milestone>) => {
    updateFutureSelf((fs) => ({
      ...fs,
      milestones: fs.milestones.map((m) => {
        if (m.id !== id) return m;
        const next = { ...m, ...patch };
        if (next.progress >= 100) {
          next.status = 'done';
          next.completedAt = next.completedAt ?? Date.now();
        } else if (next.status === 'done' && (patch.progress ?? next.progress) < 100) {
          next.status = 'active';
          next.completedAt = undefined;
        }
        return next;
      }),
    }));
  }, [updateFutureSelf]);

  const removeMilestone = useCallback((id: string) => {
    updateFutureSelf((fs) => ({
      ...fs,
      milestones: fs.milestones.filter((m) => m.id !== id),
    }));
  }, [updateFutureSelf]);

  const addVisionItem = useCallback<Ctx['addVisionItem']>((item) => {
    updateFutureSelf((fs) => ({
      ...fs,
      visionItems: [
        ...fs.visionItems,
        { ...item, id: rid('vi'), addedAt: Date.now() },
      ],
    }));
  }, [updateFutureSelf]);

  const updateVisionItem = useCallback((id: string, patch: Partial<VisionItem>) => {
    updateFutureSelf((fs) => ({
      ...fs,
      visionItems: fs.visionItems.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, [updateFutureSelf]);

  const removeVisionItem = useCallback((id: string) => {
    updateFutureSelf((fs) => ({
      ...fs,
      visionItems: fs.visionItems.filter((v) => v.id !== id),
    }));
  }, [updateFutureSelf]);

  const addProof = useCallback<Ctx['addProof']>((p) => {
    updateFutureSelf((fs) => ({
      ...fs,
      proofs: [
        ...fs.proofs,
        { ...p, id: rid('pr'), createdAt: Date.now() },
      ],
    }));
  }, [updateFutureSelf]);

  const removeProof = useCallback((id: string) => {
    updateFutureSelf((fs) => ({
      ...fs,
      proofs: fs.proofs.filter((p) => p.id !== id),
    }));
  }, [updateFutureSelf]);

  // ---------------------------------------------------------------------------
  // Global keyboard shortcuts
  // ---------------------------------------------------------------------------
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
      } else if (meta && e.key.toLowerCase() === 'l') {
        e.preventDefault(); setLockInOpen((v) => !v);
      } else if (!inField && e.key === '?') {
        e.preventDefault(); setShortcutsOpen((v) => !v);
      } else if (!inField && e.key.toLowerCase() === 't') {
        const k = dkey(new Date());
        setSelectedDate(k);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuickOpen(false);
        setShortcutsOpen(false);
        setWeeklyReviewOpen(false);
        setVisualizationOpen(false);
        setLockInOpen(false);
        setSettingsOpen(false);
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
    prefs, setAccent, setDefaultView, setCustomAccent, setWallpaper,
    futureSelf, updateFutureSelf,
    addIdentityStatement, removeIdentityStatement, toggleIdentityPin,
    addMilestone, updateMilestone, removeMilestone,
    addVisionItem, updateVisionItem, removeVisionItem,
    addProof, removeProof,
    visualizationOpen, setVisualizationOpen,
    lockInOpen, setLockInOpen,
    settingsOpen, setSettingsOpen,
    update369,
    monthSketchActive, setMonthSketchActive, updateMonthDrawing,
    clearAprilDemo,
    syncing,
  }), [
    days, selectedDate, getDay, updateDay, viewMode, workspaceOpen, openWorkspace, closeWorkspace,
    searchOpen, quickOpen, shortcutsOpen, weeklyReviewOpen, focusOpen,
    habits, habitLogs, addHabit, removeHabit, toggleHabit, isHabitDone, streakFor,
    addFocusMinutes, prefs, setAccent, setDefaultView, setCustomAccent, setWallpaper,
    futureSelf, updateFutureSelf,
    addIdentityStatement, removeIdentityStatement, toggleIdentityPin,
    addMilestone, updateMilestone, removeMilestone,
    addVisionItem, updateVisionItem, removeVisionItem,
    addProof, removeProof,
    visualizationOpen, lockInOpen, settingsOpen,
    update369,
    monthSketchActive, setMonthSketchActive, updateMonthDrawing,
    clearAprilDemo,
    syncing,
  ]);

  return <DayCtx.Provider value={value}>{children}</DayCtx.Provider>;
}

export function useDayStore() {
  const ctx = useContext(DayCtx);
  if (!ctx) throw new Error('useDayStore must be used within DayStoreProvider');
  return ctx;
}
