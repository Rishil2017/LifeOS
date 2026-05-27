import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';

export function FloatingAddButton() {
  const { setQuickOpen, quickOpen, focusOpen, workspaceOpen } = useDayStore();

  // Hide when overlays already cover the action.
  if (quickOpen || focusOpen || workspaceOpen) return null;

  return (
    <motion.button
      onClick={() => setQuickOpen(true)}
      initial={{ opacity: 0, scale: 0.8, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', damping: 22, stiffness: 280 }}
      className="fixed right-5 bottom-5 z-40 size-14 rounded-full
                 bg-gradient-to-br from-accent-400 to-accent-700 shadow-glow
                 grid place-items-center text-white
                 ring-1 ring-white/20"
      aria-label="Quick capture"
      title="Quick capture (⌘N)"
    >
      <Plus size={22} />
      <span className="absolute inset-0 rounded-full bg-white/10 opacity-0 hover:opacity-100 transition" />
    </motion.button>
  );
}
