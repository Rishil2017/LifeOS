import { useState } from 'react';
import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { Edit3, Check, X, Play, Lock } from 'lucide-react';

const PLACEHOLDER_NAME = 'Future Me';
const PLACEHOLDER_VISION = 'The person I am becoming through daily, deliberate action.';

export function FutureHero() {
  const { futureSelf, updateFutureSelf, setVisualizationOpen, setLockInOpen } = useDayStore();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(futureSelf.identityName ?? '');
  const [draftYear, setDraftYear] = useState(futureSelf.targetYear ?? new Date().getFullYear() + 2);
  const [draftVision, setDraftVision] = useState(futureSelf.vision ?? '');

  const targetYear = futureSelf.targetYear ?? new Date().getFullYear() + 2;
  const yearsAway = Math.max(0, targetYear - new Date().getFullYear());

  function save() {
    updateFutureSelf({
      identityName: draftName.trim() || undefined,
      targetYear: draftYear || undefined,
      vision: draftVision.trim() || undefined,
    });
    setEditing(false);
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl border border-white/[0.06]"
    >
      {/* Cinematic background */}
      <div className="absolute inset-0 bg-gradient-to-br from-ink-900/95 via-ink-900/85 to-ink-950" />
      <motion.div
        animate={{ scale: [1, 1.06, 1], opacity: [0.55, 0.85, 0.55] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-32 -right-32 size-[520px] rounded-full bg-accent-500/25 blur-3xl"
      />
      <motion.div
        animate={{ scale: [1.05, 1, 1.05], opacity: [0.35, 0.6, 0.35] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
        className="absolute -bottom-40 -left-32 size-[460px] rounded-full bg-accent-700/25 blur-3xl"
      />
      {/* Subtle grain via gradient noise */}
      <div className="absolute inset-0 opacity-[0.04]" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.5) 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }} />

      <div className="relative px-7 md:px-10 py-10 md:py-12">
        {editing ? (
          <div className="space-y-3 max-w-2xl">
            <div className="text-[10px] uppercase tracking-[0.32em] text-accent-300/80">Future Self</div>
            <div className="flex gap-2 flex-wrap">
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Future Me"
                className="input flex-1 min-w-[200px] text-lg"
              />
              <input
                value={draftYear}
                onChange={(e) => setDraftYear(Number(e.target.value))}
                placeholder="2027"
                type="number"
                min={new Date().getFullYear()}
                max={2100}
                className="input w-28 text-lg"
              />
            </div>
            <textarea
              value={draftVision}
              onChange={(e) => setDraftVision(e.target.value)}
              placeholder="One sentence vision. The person you're becoming, not what you have."
              rows={3}
              className="input resize-none leading-relaxed"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEditing(false)} className="btn-soft text-xs"><X size={13} /> Cancel</button>
              <button onClick={save} className="btn-primary text-xs"><Check size={13} /> Save</button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-[0.32em] text-accent-300/80 mb-3">
                  Future Self · {yearsAway > 0 ? `${yearsAway} year${yearsAway === 1 ? '' : 's'} away` : 'This year'}
                </div>
                <h1 className="font-serif tracking-tight text-5xl md:text-7xl leading-[1] mb-2">
                  {futureSelf.identityName || PLACEHOLDER_NAME}
                </h1>
                <div className="font-serif text-3xl md:text-5xl text-ink-400 leading-[1] tracking-tight">
                  — {targetYear}
                </div>
              </div>
              <button
                onClick={() => setEditing(true)}
                className="btn-soft text-xs shrink-0"
                title="Edit identity"
              >
                <Edit3 size={12} /> Edit
              </button>
            </div>

            <p className="mt-7 max-w-2xl text-[15px] md:text-base text-ink-200 leading-relaxed font-light">
              {futureSelf.vision || PLACEHOLDER_VISION}
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              <button
                onClick={() => setVisualizationOpen(true)}
                className="btn-primary text-xs"
                title="Enter visualization mode"
              >
                <Play size={13} /> Visualize
              </button>
              <button
                onClick={() => setLockInOpen(true)}
                className="btn-soft text-xs"
                title="Lock in (⌘L)"
              >
                <Lock size={13} /> Lock-In Mode
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
