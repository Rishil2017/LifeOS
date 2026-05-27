import { AnimatePresence, motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { X, Keyboard } from 'lucide-react';

const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);
const Cmd = isMac ? '⌘' : 'Ctrl';

const GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: 'Capture & navigate',
    items: [
      { keys: [Cmd, 'K'], label: 'Search across every day' },
      { keys: [Cmd, 'N'], label: 'Quick capture (note · task · link · sticker · image)' },
      { keys: [Cmd, 'F'], label: 'Toggle focus mode' },
      { keys: [Cmd, 'L'], label: 'Toggle Lock-In Mode' },
      { keys: ['T'], label: 'Jump to today' },
      { keys: ['?'], label: 'Show this shortcut sheet' },
      { keys: ['Esc'], label: 'Close any overlay' },
    ],
  },
  {
    title: 'In overlays',
    items: [
      { keys: ['↑', '↓'], label: 'Move between search results' },
      { keys: ['↵'], label: 'Open selected day · save quick capture' },
      { keys: ['Space'], label: 'Pause/resume focus timer' },
    ],
  },
];

export function ShortcutsOverlay() {
  const { shortcutsOpen, setShortcutsOpen } = useDayStore();

  return (
    <AnimatePresence>
      {shortcutsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[58] bg-black/65 backdrop-blur-sm"
            onClick={() => setShortcutsOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[59] grid place-items-center px-4 pointer-events-none"
          >
            <div className="card bg-ink-900/95 border-white/10 shadow-panel w-full max-w-[560px] pointer-events-auto overflow-hidden">
              <div className="px-5 py-4 border-b border-white/[0.06] flex items-center gap-2">
                <Keyboard size={16} className="text-accent-400" />
                <div className="text-sm font-medium">Keyboard shortcuts</div>
                <button
                  onClick={() => setShortcutsOpen(false)}
                  className="ml-auto p-1.5 rounded-md hover:bg-white/10"
                  aria-label="Close"
                ><X size={14} /></button>
              </div>
              <div className="p-5 space-y-5">
                {GROUPS.map((g) => (
                  <div key={g.title}>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-2">{g.title}</div>
                    <ul className="space-y-1.5">
                      {g.items.map((it, i) => (
                        <li key={i} className="flex items-center justify-between text-sm">
                          <span className="text-ink-200">{it.label}</span>
                          <div className="flex items-center gap-1">
                            {it.keys.map((k, ki) => <kbd key={ki}>{k}</kbd>)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="px-5 py-3 border-t border-white/[0.06] text-[11px] text-ink-400">
                Press <kbd>?</kbd> any time to open this sheet.
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
