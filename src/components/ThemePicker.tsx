import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Palette } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import type { AccentTheme } from '@/types';
import { cn } from '@/lib/utils';

const THEMES: { id: AccentTheme; label: string; preview: string }[] = [
  { id: 'purple',  label: 'Violet',  preview: '#a855f7' },
  { id: 'blue',    label: 'Ocean',   preview: '#3b82f6' },
  { id: 'emerald', label: 'Forest',  preview: '#10b981' },
  { id: 'rose',    label: 'Rose',    preview: '#f43f5e' },
  { id: 'amber',   label: 'Amber',   preview: '#f59e0b' },
];

export function ThemePicker() {
  const { prefs, setAccent } = useDayStore();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-2 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
        title="Theme"
        aria-label="Theme picker"
      >
        <Palette size={15} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-[200px] glass-strong rounded-xl shadow-panel
                       border border-white/10 p-1.5 z-50"
          >
            <div className="px-2 py-1.5 text-[10px] uppercase tracking-[0.2em] text-ink-400">Accent</div>
            {THEMES.map((t) => {
              const active = prefs.accent === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => { setAccent(t.id); setOpen(false); }}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm transition',
                    active ? 'bg-white/5' : 'hover:bg-white/[0.04]',
                  )}
                >
                  <span
                    className="size-4 rounded-full ring-2 ring-white/10"
                    style={{ background: t.preview }}
                  />
                  <span className="flex-1 text-left text-ink-100">{t.label}</span>
                  {active && <span className="size-1.5 rounded-full bg-accent-400" />}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
