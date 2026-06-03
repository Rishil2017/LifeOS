import { lazy, Suspense, useCallback, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';

const DrawingCanvas = lazy(() => import('../day/drawing/DrawingCanvas'));

/**
 * Transparent tldraw layer that sits directly over the Month view grid when
 * the user enables Sketch mode from the topbar. The calendar shows through
 * (tldraw's background component + container are made transparent via CSS),
 * so the user can write, doodle and annotate directly on top of the dates.
 *
 * Persistence is per month — keyed by the selected date's YYYY-MM so each
 * month carries its own sketch.
 */
export function MonthSketchOverlay() {
  const {
    monthSketchActive, setMonthSketchActive,
    selectedDate, prefs, updateMonthDrawing,
  } = useDayStore();

  const monthKey = selectedDate.slice(0, 7); // "YYYY-MM"
  const snapshot = prefs.monthDrawings?.[monthKey];

  // Debounced save so pen strokes don't thrash storage.
  const saveTimer = useRef<number | null>(null);
  const lastSnap = useRef<any>(null);
  const onChange = useCallback((snap: any) => {
    lastSnap.current = snap;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveTimer.current = null;
      updateMonthDrawing(monthKey, lastSnap.current);
    }, 800);
  }, [monthKey, updateMonthDrawing]);

  if (!monthSketchActive) return null;

  return (
    <div className="absolute inset-0 z-30 pointer-events-none">
      {/*
        Pointer-events: none on the outer div, auto on the canvas — so the
        toolbar + drawing surface receive input but the safe edges (margins)
        let the calendar's own clicks register if the user clicks outside
        the calendar bounds.
      */}
      <div className="absolute inset-0 pointer-events-auto">
        <Suspense
          fallback={
            <div className="absolute inset-0 grid place-items-center">
              <div className="flex items-center gap-2 text-sm text-ink-300 px-3 py-2 rounded-xl bg-ink-900/90 border border-white/10">
                <Loader2 size={14} className="animate-spin text-accent-400" />
                Loading sketch engine…
              </div>
            </div>
          }
        >
          <DrawingCanvas
            key={monthKey}
            snapshot={snapshot}
            onChange={onChange}
            transparent
            onClose={() => setMonthSketchActive(false)}
          />
        </Suspense>
      </div>
    </div>
  );
}
