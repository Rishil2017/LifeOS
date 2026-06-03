import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Pencil } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';

// tldraw is ~1 MB — only load when the user actually opens the Draw section.
const DrawingCanvas = lazy(() => import('./drawing/DrawingCanvas'));

/**
 * Per-day drawing workspace. Wraps a lazy-loaded tldraw canvas with a custom
 * toolbar, and persists the snapshot back to the day's `drawing` field
 * through the standard DayStore pipeline (local + Supabase + Realtime).
 */
export function DrawingPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  // Demo placeholder isn't a real tldraw snapshot — treat as "no snapshot"
  // so the canvas opens fresh instead of throwing during loadSnapshot.
  const realSnapshot = day.drawing && !day.drawing._demo ? day.drawing : undefined;
  const [opened, setOpened] = useState<boolean>(() => Boolean(realSnapshot));

  // Save handler — debounced so we don't thrash storage during pen strokes.
  const saveTimer = useRef<number | null>(null);
  const lastSnap = useRef<any>(null);

  const handleChange = useCallback((snap: any) => {
    lastSnap.current = snap;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      updateDay(selectedDate, { drawing: lastSnap.current });
    }, 800);
  }, [selectedDate, updateDay]);

  // Empty state — show a CTA card. Lazy chunk only loads after user clicks.
  if (!opened) {
    return (
      <div className="card p-6 sm:p-8 text-center">
        <div className="size-12 rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 grid place-items-center shadow-glow mx-auto">
          <Pencil size={18} className="text-white" />
        </div>
        <div className="mt-4 font-serif text-xl tracking-tight">Sketchbook</div>
        <p className="text-sm text-ink-300 mt-1 max-w-md mx-auto leading-relaxed">
          A full-bleed handwriting + drawing canvas for today. Pen, highlighter, shapes, images, infinite zoom — designed for Apple Pencil but smooth on a mouse too.
        </p>
        <button
          onClick={() => setOpened(true)}
          className="btn-primary text-xs mt-5"
        >
          <Pencil size={13} /> Open canvas
        </button>
        <div className="text-[10px] text-ink-400 mt-2">
          ~1 MB engine — only loads when you open it.
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full"
      style={{ height: '78vh', minHeight: 540 }}
    >
      <Suspense
        fallback={
          <div className="absolute inset-0 grid place-items-center rounded-2xl border border-white/10 bg-ink-900/50">
            <div className="text-center">
              <Loader2 size={28} className="mx-auto animate-spin text-accent-400 mb-2" />
              <div className="text-sm text-ink-300">Loading canvas engine…</div>
              <div className="text-[11px] text-ink-400 mt-1">One-time download · cached after this</div>
            </div>
          </div>
        }
      >
        <DrawingCanvas
          // Re-mount when the day changes so we load the right snapshot.
          key={selectedDate}
          snapshot={realSnapshot}
          onChange={handleChange}
        />
      </Suspense>
    </motion.div>
  );
}
