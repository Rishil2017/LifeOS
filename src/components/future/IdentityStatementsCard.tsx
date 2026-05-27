import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, X, Pin } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { cn } from '@/lib/utils';

const SUGGESTIONS = [
  'I execute with discipline daily.',
  'I protect my focus.',
  'I finish what I start.',
  'I stay consistent when motivation fades.',
  'I choose effort over comfort.',
  'I keep promises I make to myself.',
  'I do the work before I feel ready.',
  'I act on plans, not feelings.',
];

export function IdentityStatementsCard() {
  const { futureSelf, addIdentityStatement, removeIdentityStatement, toggleIdentityPin } = useDayStore();
  const [text, setText] = useState('');

  const sorted = [...futureSelf.identityStatements].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.createdAt - a.createdAt;
  });

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Identity</div>
          <div className="text-lg font-medium mt-0.5">Who I am becoming</div>
        </div>
        <span className="text-[11px] text-ink-400">{futureSelf.identityStatements.length} statements</span>
      </div>

      <div className="flex gap-2 mb-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              addIdentityStatement(text);
              setText('');
            }
          }}
          placeholder='"I protect my focus." — describe the person, not the outcome.'
          className="input"
        />
        <button
          onClick={() => { addIdentityStatement(text); setText(''); }}
          className="btn-primary text-xs"
        >
          <Plus size={13} /> Add
        </button>
      </div>

      {futureSelf.identityStatements.length === 0 && (
        <div className="mb-3">
          <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-2">Start here</div>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => addIdentityStatement(s)}
                className="chip text-[11px] hover:bg-white/10 hover:border-white/10 transition"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <AnimatePresence initial={false}>
          {sorted.map((s) => (
            <motion.div
              key={s.id}
              layout
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 8 }}
              className={cn(
                'group relative p-4 rounded-2xl border transition',
                s.pinned
                  ? 'bg-accent-500/[0.08] border-accent-500/30'
                  : 'bg-white/[0.025] border-white/[0.05] hover:border-white/[0.10]',
              )}
            >
              <p className="font-serif text-lg md:text-xl tracking-tight leading-snug text-ink-100">
                {s.text}
              </p>
              <div className="absolute right-3 top-3 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                <button
                  onClick={() => toggleIdentityPin(s.id)}
                  className={cn(
                    'p-1.5 rounded-lg transition',
                    s.pinned
                      ? 'text-accent-300 bg-accent-500/20'
                      : 'text-ink-300 hover:bg-white/10 hover:text-white',
                  )}
                  title={s.pinned ? 'Unpin' : 'Pin'}
                ><Pin size={12} className={s.pinned ? 'fill-current' : ''} /></button>
                <button
                  onClick={() => removeIdentityStatement(s.id)}
                  className="p-1.5 rounded-lg text-ink-300 hover:bg-white/10 hover:text-white transition"
                  title="Remove"
                ><X size={12} /></button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
