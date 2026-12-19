import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { APRIL_2026_PREFIX, MAY_2026_PREFIX, DECEMBER_2026_PREFIX } from '@/lib/demoData';
import { askConfirm } from '@/lib/confirm';

/**
 * Sticky banner that surfaces only while the user is browsing any April 2026
 * date. Lets viewers know the content is curated showcase data and gives a
 * single-click way to wipe it.
 */
export function DemoBanner() {
  const {
    selectedDate, viewMode, workspaceOpen, clearAprilDemo, days,
  } = useDayStore();
  const [dismissed, setDismissed] = useState(false);

  // Banner shows when:
  //  - the selected date is in April or May 2026, AND
  //  - we're on a date-aware view (skip Today / Future which aren't anchored)
  const inApril = selectedDate.startsWith(APRIL_2026_PREFIX);
  const inMay   = selectedDate.startsWith(MAY_2026_PREFIX);
  const inDec   = selectedDate.startsWith(DECEMBER_2026_PREFIX) && !!days[selectedDate]?.isDemo;
  const visible = useMemo(() => {
    if (dismissed) return false;
    if (!inApril && !inMay && !inDec) return false;
    if (viewMode === 'dashboard' || viewMode === 'future') {
      return workspaceOpen;
    }
    return true;
  }, [dismissed, inApril, inMay, inDec, viewMode, workspaceOpen]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="sticky top-0 z-30 px-3 md:px-6 lg:px-8 pt-2"
        >
          <div className="mx-auto max-w-[1400px]">
            <div
              className="flex items-center gap-3 px-4 py-2.5 rounded-xl
                         border border-accent-500/30
                         bg-gradient-to-r from-accent-500/10 via-accent-600/10 to-accent-700/10
                         backdrop-blur-xl shadow-soft"
            >
              <div className="size-7 rounded-lg bg-accent-500/20 grid place-items-center shrink-0">
                <Sparkles size={13} className="text-accent-200" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-[0.2em] text-accent-300/90 leading-none">
                  Showcase mode
                </div>
                <div className="text-[12px] sm:text-sm text-ink-100 mt-0.5 leading-snug">
                  {inDec
                    ? <>December 2026 is filled with <b className="text-accent-200">sample data</b>: trades with chart screenshots, notes, habits, moods and plans for the rest of the month.<span className="hidden sm:inline text-ink-300"> Clear it any time.</span></>
                    : inMay
                    ? <>May 2026 is pre-filled with a <b className="text-accent-200">trading-only</b> showcase — forex, crypto and a trader's Future Self.<span className="hidden sm:inline text-ink-300"> Notes, journal, tasks, vision board — every field is populated.</span></>
                    : <>April 2026 is pre-filled with demo data so you can explore a "lived-in" workspace.<span className="hidden sm:inline text-ink-300"> Notes, tasks, habits, media, milestones — every field is populated.</span></>}
                </div>
              </div>
              <button
                onClick={async () => {
                  if (!(await askConfirm('Clear all demo data (April, May and December 2026 samples)? Your own days are kept. This cannot be undone.', 'Clear demo'))) return;
                  clearAprilDemo();
                }}
                className="btn-soft text-[11px] shrink-0"
                title="Remove all demo entries"
              >
                Clear demo
              </button>
              <button
                onClick={() => setDismissed(true)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-ink-300 shrink-0"
                title="Hide for this session"
                aria-label="Dismiss banner"
              >
                <X size={13} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
