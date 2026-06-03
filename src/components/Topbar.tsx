import { motion } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, Search, Plus, CalendarDays, LayoutGrid,
  ListChecks, Sparkles, Home, Timer, Keyboard, Compass, Settings, Pencil,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useDayStore } from '@/store/DayStore';
import { dkey, fmtMonth, addMonths, addDays } from '@/lib/date';
import { cn } from '@/lib/utils';
import type { ViewMode } from '@/types';

const VIEWS: { id: ViewMode; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'dashboard', label: 'Today',  icon: Home },
  { id: 'month',     label: 'Month',  icon: LayoutGrid },
  { id: 'week',      label: 'Week',   icon: CalendarDays },
  { id: 'agenda',    label: 'Agenda', icon: ListChecks },
  { id: 'future',    label: 'Future', icon: Compass },
];

export function Topbar({ onMobileMenu }: { onMobileMenu: () => void }) {
  const {
    viewMode, setViewMode, selectedDate, setSelectedDate,
    setSearchOpen, setQuickOpen, setFocusOpen, setShortcutsOpen, setSettingsOpen,
    monthSketchActive, setMonthSketchActive,
  } = useDayStore();
  const [anchor, setAnchor] = useState<Date>(new Date(selectedDate));

  useEffect(() => { setAnchor(new Date(selectedDate)); }, [selectedDate]);

  const title = useMemo(() => {
    if (viewMode === 'dashboard') return 'Today';
    if (viewMode === 'agenda') return 'Agenda';
    if (viewMode === 'future') return 'Future Self';
    return fmtMonth(anchor);
  }, [anchor, viewMode]);

  function shift(dir: -1 | 1) {
    const next =
      viewMode === 'month' ? addMonths(anchor, dir) :
      viewMode === 'week'  ? addDays(anchor, dir * 7) :
      addDays(anchor, dir);
    setAnchor(next);
    setSelectedDate(dkey(next));
  }

  function goToday() {
    const t = new Date();
    setAnchor(t);
    setSelectedDate(dkey(t));
  }

  const showNavArrows = viewMode === 'month' || viewMode === 'week';

  return (
    <header className="sticky top-0 z-20 backdrop-blur-2xl bg-ink-950/60 border-b border-white/[0.04]">
      <div className="px-4 md:px-6 lg:px-8 py-3 flex items-center gap-3">
        <button
          onClick={onMobileMenu}
          className="md:hidden p-2 -ml-2 rounded-lg hover:bg-white/5"
          aria-label="Open navigation"
        >
          <LayoutGrid size={18} />
        </button>

        <div className="hidden md:flex items-center gap-2">
          {showNavArrows && (
            <>
              <button onClick={() => shift(-1)} className="p-2 rounded-lg hover:bg-white/5" aria-label="Previous">
                <ChevronLeft size={18} />
              </button>
              <button onClick={() => shift(1)} className="p-2 rounded-lg hover:bg-white/5" aria-label="Next">
                <ChevronRight size={18} />
              </button>
            </>
          )}
          <button onClick={goToday} className="btn-soft ml-1 text-xs">Today</button>
        </div>

        <motion.h1
          key={title}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="ml-2 text-lg md:text-xl font-serif tracking-tight"
        >
          {title}
        </motion.h1>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1 p-1 rounded-xl glass">
            {VIEWS.map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setViewMode(v.id)}
                  className={cn(
                    'relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors',
                    active ? 'text-white' : 'text-ink-300 hover:text-ink-100',
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="view-pill"
                      className="absolute inset-0 rounded-lg bg-gradient-to-b from-accent-500/80 to-accent-700/80 shadow-glow"
                      transition={{ type: 'spring', damping: 26, stiffness: 280 }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    <Icon size={13} /> {v.label}
                  </span>
                </button>
              );
            })}
          </div>

          {viewMode === 'month' && (
            <button
              onClick={() => setMonthSketchActive(!monthSketchActive)}
              className={cn(
                'p-2 rounded-lg transition flex items-center gap-1.5 text-xs',
                monthSketchActive
                  ? 'bg-accent-500/25 text-accent-100 ring-1 ring-accent-500/40'
                  : 'hover:bg-white/5 text-ink-300 hover:text-white',
              )}
              title={monthSketchActive ? 'Stop sketching on calendar' : 'Sketch directly on the calendar'}
              aria-label="Toggle month sketch"
            >
              <Pencil size={14} />
              <span className="hidden md:inline">{monthSketchActive ? 'Sketching' : 'Sketch'}</span>
            </button>
          )}

          <button
            onClick={() => setFocusOpen(true)}
            className="p-2 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
            title="Focus mode (⌘F)"
            aria-label="Focus mode"
          >
            <Timer size={15} />
          </button>

          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
            title="Settings"
            aria-label="Settings"
          >
            <Settings size={15} />
          </button>

          <button
            onClick={() => setShortcutsOpen(true)}
            className="hidden md:flex p-2 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
            title="Shortcuts (?)"
            aria-label="Shortcuts"
          >
            <Keyboard size={15} />
          </button>

          <button
            onClick={() => setSearchOpen(true)}
            className="btn-soft text-xs"
            title="Search (⌘K)"
          >
            <Search size={14} /> <span className="hidden md:inline">Search</span>
            <span className="hidden md:inline ml-1 text-[10px] opacity-60">⌘K</span>
          </button>

          <button
            onClick={() => setQuickOpen(true)}
            className="btn-primary text-xs"
            title="Quick capture (⌘N)"
          >
            <Plus size={14} /> <span className="hidden md:inline">Capture</span>
          </button>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 px-6 lg:px-8 pb-3 text-xs text-ink-300">
        <Sparkles size={12} className="text-accent-400" />
        Your private Life OS — click any day to open its workspace.
      </div>
    </header>
  );
}
