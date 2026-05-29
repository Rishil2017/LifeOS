import { AnimatePresence, motion } from 'framer-motion';
import { Image as ImageIcon, Scissors, Type } from 'lucide-react';

export type AddContentChoice = 'image' | 'cutout' | 'text';

const OPTIONS: {
  id: AddContentChoice;
  label: string;
  description: string;
  Icon: typeof ImageIcon;
  gradient: string;
  hint?: string;
}[] = [
  {
    id: 'image',
    label: 'Add image',
    description: 'Drop a photo, screenshot, anything.',
    Icon: ImageIcon,
    gradient: 'from-blue-500/30 to-violet-500/30',
  },
  {
    id: 'cutout',
    label: 'Background-removed image',
    description: 'Auto-remove the background — a floating cutout on your board.',
    Icon: Scissors,
    gradient: 'from-fuchsia-500/30 to-orange-500/30',
    hint: 'AI',
  },
  {
    id: 'text',
    label: 'Text card',
    description: 'A goal, a mantra, a number. Fully styleable.',
    Icon: Type,
    gradient: 'from-emerald-500/30 to-cyan-500/30',
  },
];

export function AddContentMenu({
  open,
  anchorClass = '',
  onPick,
  onClose,
}: {
  open: boolean;
  anchorClass?: string;
  onPick: (choice: AddContentChoice) => void;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[63]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute z-[64] right-0 mt-2 w-[320px] glass-strong rounded-2xl shadow-panel border border-white/10 p-1.5 ${anchorClass}`}
          >
            <div className="px-2.5 py-1.5 text-[10px] uppercase tracking-[0.22em] text-accent-300/80">
              Add to vision board
            </div>
            {OPTIONS.map((opt) => {
              const I = opt.Icon;
              return (
                <button
                  key={opt.id}
                  onClick={() => { onPick(opt.id); onClose(); }}
                  className="w-full flex items-start gap-3 px-2.5 py-2.5 rounded-xl hover:bg-white/[0.04] transition text-left group"
                >
                  <span className={`size-10 rounded-xl bg-gradient-to-br ${opt.gradient} grid place-items-center border border-white/10 shrink-0 group-hover:scale-105 transition`}>
                    <I size={16} className="text-white" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-ink-100">{opt.label}</span>
                      {opt.hint && (
                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-md bg-accent-500/20 text-accent-200 border border-accent-500/30">
                          {opt.hint}
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] text-ink-400 mt-0.5 leading-snug">
                      {opt.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
