import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Pause, Play } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';

/**
 * Cinematic, peaceful visualization mode. Slowly cycles through vision items
 * and identity statements with a breathing background. Calming, not flashy.
 */
export function VisualizationMode() {
  const { visualizationOpen, setVisualizationOpen, futureSelf } = useDayStore();

  // Build a slideshow deck: vision images, then identity statements.
  const deck = useMemo(() => {
    const out: Array<
      | { kind: 'image'; url: string; label?: string }
      | { kind: 'identity'; text: string }
      | { kind: 'vision'; text: string }
    > = [];
    if (futureSelf.vision) out.push({ kind: 'vision', text: futureSelf.vision });
    for (const v of futureSelf.visionItems) {
      if (v.type === 'image' && v.url) out.push({ kind: 'image', url: v.url, label: v.label ?? v.text });
      else if (v.type === 'text' && v.text) out.push({ kind: 'identity', text: v.text });
    }
    for (const s of futureSelf.identityStatements) {
      out.push({ kind: 'identity', text: s.text });
    }
    return out;
  }, [futureSelf]);

  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  // Reset when opening.
  useEffect(() => {
    if (visualizationOpen) {
      setIdx(0);
      setPlaying(true);
    }
  }, [visualizationOpen]);

  // Auto-advance every 7 seconds (slow, contemplative pace).
  useEffect(() => {
    if (!visualizationOpen || !playing || deck.length <= 1) return;
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % deck.length), 7000);
    return () => window.clearTimeout(t);
  }, [visualizationOpen, playing, idx, deck.length]);

  if (!visualizationOpen) return null;

  const current = deck[idx];

  return (
    <AnimatePresence>
      {visualizationOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="fixed inset-0 z-[75] overflow-hidden bg-ink-950"
        >
          {/* Slow ambient color field */}
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.5, 0.85, 0.5] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -top-40 -right-40 size-[760px] rounded-full bg-accent-500/30 blur-[140px]"
          />
          <motion.div
            animate={{ scale: [1.1, 0.95, 1.1], opacity: [0.35, 0.65, 0.35] }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
            className="absolute -bottom-40 -left-40 size-[680px] rounded-full bg-accent-700/30 blur-[140px]"
          />

          {/* Breathing circle (subtle, behind content) */}
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[460px] rounded-full border border-white/[0.04]"
          />
          <motion.div
            animate={{ scale: [1, 1.05, 1] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[320px] rounded-full border border-white/[0.06]"
          />

          {/* Close + controls */}
          <button
            onClick={() => setVisualizationOpen(false)}
            className="absolute top-6 right-6 z-10 p-2.5 rounded-full bg-white/5 hover:bg-white/10 transition"
            aria-label="Close"
          ><X size={18} /></button>

          <div className="absolute top-6 left-6 z-10 text-[10px] uppercase tracking-[0.32em] text-accent-300/80">
            Visualization
          </div>

          {/* Slide content */}
          <div className="relative h-full w-full grid place-items-center px-8">
            {deck.length === 0 ? (
              <div className="text-center max-w-md">
                <div className="text-4xl opacity-30 mb-4">✦</div>
                <div className="font-serif text-2xl tracking-tight">
                  Your visualization is empty.
                </div>
                <p className="mt-3 text-sm text-ink-300">
                  Add identity statements and vision board items to begin.
                </p>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, scale: 0.97, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.02, y: -8 }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                  className="max-w-[1100px] w-full text-center"
                >
                  {current.kind === 'image' && (
                    <div className="space-y-5">
                      <img
                        src={current.url}
                        alt=""
                        className="max-h-[68vh] mx-auto rounded-3xl object-contain shadow-panel"
                      />
                      {current.label && (
                        <div className="font-serif text-2xl md:text-3xl tracking-tight text-ink-200">
                          {current.label}
                        </div>
                      )}
                    </div>
                  )}
                  {current.kind === 'identity' && (
                    <div className="font-serif text-4xl md:text-7xl tracking-tight leading-[1.05] text-ink-100">
                      “{current.text}”
                    </div>
                  )}
                  {current.kind === 'vision' && (
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.32em] text-accent-300/80 mb-4">
                        The vision
                      </div>
                      <div className="font-serif text-3xl md:text-5xl tracking-tight leading-[1.15] text-ink-100">
                        {current.text}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>

          {/* Bottom dots + controls */}
          {deck.length > 0 && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-3">
              <button
                onClick={() => setPlaying((p) => !p)}
                className="size-9 grid place-items-center rounded-full bg-white/5 hover:bg-white/10 transition"
                aria-label={playing ? 'Pause' : 'Play'}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <div className="flex items-center gap-1.5">
                {deck.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setIdx(i)}
                    className={`size-1.5 rounded-full transition ${
                      i === idx ? 'w-6 bg-accent-400' : 'bg-white/20 hover:bg-white/30'
                    }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
