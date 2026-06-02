import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Dashboard } from './dashboard/Dashboard';
import { MonthView } from './calendar/MonthView';
import { WeekView } from './calendar/WeekView';
import { AgendaView } from './calendar/AgendaView';
import { FutureSelfView } from './future/FutureSelfView';
import { VisualizationMode } from './future/VisualizationMode';
import { LockInMode } from './future/LockInMode';
import { DayWorkspace } from './day/DayWorkspace';
import { SearchPalette } from './SearchPalette';
import { QuickCapture } from './QuickCapture';
import { ShortcutsOverlay } from './ShortcutsOverlay';
import { WeeklyReview } from './WeeklyReview';
import { FocusMode } from './focus/FocusMode';
import { FocusPill } from './focus/FocusPill';
import { FloatingAddButton } from './FloatingAddButton';
import { Wallpaper } from './Wallpaper';
import { SettingsModal } from './settings/SettingsModal';
import { DemoBanner } from './DemoBanner';
import { useDayStore } from '@/store/DayStore';
import { Menu } from 'lucide-react';

export function AppShell() {
  const { viewMode, workspaceOpen } = useDayStore();
  const [mobileNav, setMobileNav] = useState(false);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <Wallpaper />
      <div className="flex h-full">
        <aside className="hidden md:flex md:w-[280px] lg:w-[300px] shrink-0 border-r border-white/[0.04]">
          <Sidebar />
        </aside>

        <AnimatePresence>
          {mobileNav && (
            <>
              <motion.div
                className="md:hidden fixed inset-0 bg-black/60 z-40"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileNav(false)}
              />
              <motion.aside
                className="md:hidden fixed left-0 top-0 bottom-0 w-[280px] z-50 bg-ink-900 border-r border-white/5"
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              >
                <Sidebar onNavigate={() => setMobileNav(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <main className="flex-1 flex flex-col min-w-0">
          <Topbar onMobileMenu={() => setMobileNav(true)} />
          <DemoBanner />

          <div className="flex-1 overflow-y-auto px-3 md:px-6 lg:px-8 pb-10">
            <div className="mx-auto max-w-[1400px] w-full">
              <AnimatePresence mode="wait">
                {viewMode === 'dashboard' && (
                  <motion.div key="dashboard"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
                    <Dashboard />
                  </motion.div>
                )}
                {viewMode === 'month' && (
                  <motion.div key="month"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
                    <MonthView />
                  </motion.div>
                )}
                {viewMode === 'week' && (
                  <motion.div key="week"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
                    <WeekView />
                  </motion.div>
                )}
                {viewMode === 'agenda' && (
                  <motion.div key="agenda"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}>
                    <AgendaView />
                  </motion.div>
                )}
                {viewMode === 'future' && (
                  <motion.div key="future"
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}>
                    <FutureSelfView />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </main>
      </div>

      <AnimatePresence>{workspaceOpen && <DayWorkspace />}</AnimatePresence>

      <SearchPalette />
      <QuickCapture />
      <ShortcutsOverlay />
      <WeeklyReview />
      <FocusMode />
      <FocusPill />
      <VisualizationMode />
      <LockInMode />
      <SettingsModal />
      <FloatingAddButton />

      <button
        onClick={() => setMobileNav(true)}
        className="md:hidden fixed left-3 top-3 z-30 p-2 rounded-lg glass-strong"
        aria-label="Open menu"
      >
        <Menu size={18} />
      </button>
    </div>
  );
}
