import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Palette, Sliders } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import type { AccentTheme } from '@/types';
import { cn } from '@/lib/utils';
import { PersonalizeModal } from './PersonalizeModal';

/**
 * `preview` accepts any CSS `background` value — solid hex for monochrome
 * themes, `linear-gradient(...)` for gradient themes. This keeps the swatch
 * honest about how the theme actually looks in the app's gradient surfaces.
 */
interface ThemeEntry {
  id: AccentTheme;
  label: string;
  preview: string;
  hint?: 'gradient' | 'mono';
}

const THEMES: ThemeEntry[] = [
  { id: 'purple',   label: 'Violet',   preview: '#a855f7' },
  { id: 'blue',     label: 'Ocean',    preview: '#3b82f6' },
  { id: 'aurora',   label: 'Aurora',   preview: 'linear-gradient(135deg, #06b6d4, #0d9488)', hint: 'gradient' },
  { id: 'emerald',  label: 'Forest',   preview: '#10b981' },
  { id: 'sunset',   label: 'Sunset',   preview: 'linear-gradient(135deg, #f97316, #db2777)', hint: 'gradient' },
  { id: 'amber',    label: 'Amber',    preview: '#f59e0b' },
  { id: 'rose',     label: 'Rose',     preview: '#f43f5e' },
  { id: 'crimson',  label: 'Crimson',  preview: '#dc2626' },
  { id: 'midnight', label: 'Midnight', preview: 'linear-gradient(135deg, #6366f1, #6d28d9)', hint: 'gradient' },
  { id: 'stealth',  label: 'Stealth',  preview: 'linear-gradient(135deg, #52525b, #18181b)', hint: 'mono' },
];

export function ThemePicker() {
  const { prefs, setAccent } = useDayStore();
  const [open, setOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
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
            className="absolute right-0 top-full mt-2 w-[240px] glass-strong rounded-xl shadow-panel
                       border border-white/10 p-1.5 z-50 max-h-[420px] overflow-y-auto"
          >
            <div className="px-2 py-1.5 text-[10px] uppercase tracking-[0.2em] text-ink-400 flex items-center justify-between">
              <span>Accent</span>
              <span className="text-[9px] normal-case text-ink-400/70">{THEMES.length} themes</span>
            </div>
            {THEMES.map((t) => {
              const active = prefs.accent === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => { setAccent(t.id); setOpen(false); }}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm transition group',
                    active ? 'bg-white/5' : 'hover:bg-white/[0.04]',
                  )}
                >
                  <span
                    className="size-5 rounded-full shrink-0"
                    style={{
                      background: t.preview,
                      boxShadow: '0 0 0 1.5px rgba(255,255,255,0.10), 0 2px 6px rgba(0,0,0,0.35)',
                    }}
                  />
                  <span className="flex-1 text-left text-ink-100">{t.label}</span>
                  {t.hint && (
                    <span className="text-[9px] uppercase tracking-wider text-ink-400 opacity-0 group-hover:opacity-100 transition">
                      {t.hint}
                    </span>
                  )}
                  {active && <span className="size-1.5 rounded-full bg-accent-400 shadow-glow" />}
                </button>
              );
            })}

            {/* Custom accent option */}
            <button
              onClick={() => { setAccent('custom'); setOpen(false); }}
              className={cn(
                'w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm transition group',
                prefs.accent === 'custom' ? 'bg-white/5' : 'hover:bg-white/[0.04]',
              )}
            >
              <span
                className="size-5 rounded-full shrink-0"
                style={{
                  background: prefs.customAccent
                    ? prefs.customAccent.mode === 'gradient' && prefs.customAccent.color2
                      ? `linear-gradient(135deg, ${prefs.customAccent.color1}, ${prefs.customAccent.color2})`
                      : prefs.customAccent.color1
                    : 'conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #a855f7, #f43f5e)',
                  boxShadow: '0 0 0 1.5px rgba(255,255,255,0.10), 0 2px 6px rgba(0,0,0,0.35)',
                }}
              />
              <span className="flex-1 text-left text-ink-100">
                {prefs.customAccent ? 'Your custom' : 'Custom…'}
              </span>
              {prefs.accent === 'custom' && (
                <span className="size-1.5 rounded-full bg-accent-400 shadow-glow" />
              )}
            </button>

            {/* Footer — opens Personalize modal */}
            <div className="mt-1 pt-1.5 border-t border-white/[0.05]">
              <button
                onClick={() => { setPersonalizeOpen(true); setOpen(false); }}
                className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm text-ink-200 hover:bg-white/[0.04] hover:text-white transition"
              >
                <Sliders size={13} className="text-accent-400" />
                <span className="flex-1 text-left">Personalize…</span>
                <span className="text-[9px] uppercase tracking-wider text-ink-400">colour · bg</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PersonalizeModal open={personalizeOpen} onClose={() => setPersonalizeOpen(false)} />
    </div>
  );
}
