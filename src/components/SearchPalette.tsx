import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { stickerById } from '@/lib/stickers';
import { stripHtml } from '@/lib/utils';
import { fromKey, fmtShortDate } from '@/lib/date';
import { Search, X, CornerDownLeft, FileText, Tag, ImageIcon, Link2 } from 'lucide-react';

interface Result {
  date: string;
  source: 'notes' | 'task' | 'target' | 'sticker' | 'link' | 'media';
  snippet: string;
}

export function SearchPalette() {
  const { searchOpen, setSearchOpen, days, openWorkspace } = useDayStore();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      setQ('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [searchOpen]);

  const results = useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    if (!term) return [];
    const out: Result[] = [];
    for (const day of Object.values(days)) {
      const noteText = stripHtml(day.notesHtml);
      if (noteText.toLowerCase().includes(term)) {
        const idx = noteText.toLowerCase().indexOf(term);
        const start = Math.max(0, idx - 24);
        const snippet = noteText.slice(start, start + 90);
        out.push({ date: day.date, source: 'notes', snippet });
      }
      for (const t of day.tasks) {
        if (t.text.toLowerCase().includes(term)) out.push({ date: day.date, source: 'task', snippet: t.text });
      }
      for (const t of day.targets) {
        if (t.label.toLowerCase().includes(term)) out.push({ date: day.date, source: 'target', snippet: t.label });
      }
      for (const s of day.stickerIds) {
        const meta = stickerById(s);
        if (meta && (meta.label.toLowerCase().includes(term) || s.includes(term))) {
          out.push({ date: day.date, source: 'sticker', snippet: meta.label });
        }
      }
      for (const l of day.links) {
        const t = `${l.title || ''} ${l.url}`;
        if (t.toLowerCase().includes(term)) out.push({ date: day.date, source: 'link', snippet: l.title || l.url });
      }
      for (const m of day.media) {
        if (m.name.toLowerCase().includes(term)) out.push({ date: day.date, source: 'media', snippet: m.name });
      }
    }
    return out.slice(0, 30);
  }, [q, days]);

  function open(r: Result) {
    openWorkspace(r.date);
    setSearchOpen(false);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!searchOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((a) => Math.min(results.length - 1, a + 1));
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
      }
      if (e.key === 'Enter' && results[active]) {
        e.preventDefault();
        open(results[active]);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchOpen, results, active]);

  return (
    <AnimatePresence>
      {searchOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[55] bg-black/65 backdrop-blur-sm"
            onClick={() => setSearchOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 top-[10vh] z-[56] mx-auto w-[92vw] max-w-[620px]"
          >
            <div className="card bg-ink-900/95 border-white/10 shadow-panel overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]">
                <Search size={16} className="text-ink-300" />
                <input
                  ref={inputRef}
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setActive(0); }}
                  placeholder="Search notes, tasks, links, stickers…"
                  className="flex-1 bg-transparent outline-none text-sm placeholder:text-ink-400"
                />
                <button onClick={() => setSearchOpen(false)} className="p-1 rounded-md hover:bg-white/10">
                  <X size={14} />
                </button>
              </div>

              <div className="max-h-[55vh] overflow-y-auto py-1">
                {q && results.length === 0 && (
                  <div className="p-6 text-center text-sm text-ink-400">No matches.</div>
                )}
                {!q && (
                  <div className="p-6 text-center text-xs text-ink-400">
                    Type to search across every day · Use ↑ ↓ + ↵ to navigate
                  </div>
                )}
                {results.map((r, i) => (
                  <button
                    key={`${r.date}-${i}`}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => open(r)}
                    className={`w-full text-left px-4 py-2.5 flex items-start gap-3 transition ${
                      i === active ? 'bg-accent-500/10' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <SourceIcon source={r.source} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-ink-400">
                        <span>{fmtShortDate(fromKey(r.date))}</span>
                        <span className="opacity-60">·</span>
                        <span className="capitalize">{r.source}</span>
                      </div>
                      <div className="text-sm text-ink-100 truncate">{r.snippet}</div>
                    </div>
                    {i === active && <CornerDownLeft size={13} className="text-ink-300 mt-1" />}
                  </button>
                ))}
              </div>

              <div className="px-4 py-2 border-t border-white/[0.06] flex items-center justify-between text-[10px] text-ink-400">
                <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white/5">↵</kbd> to open</span>
                <span>⌘K to toggle</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function SourceIcon({ source }: { source: Result['source'] }) {
  const map: Record<Result['source'], React.ReactNode> = {
    notes: <FileText size={14} className="text-accent-300" />,
    task: <FileText size={14} className="text-emerald-400" />,
    target: <Tag size={14} className="text-amber-400" />,
    sticker: <Tag size={14} className="text-pink-400" />,
    link: <Link2 size={14} className="text-sky-400" />,
    media: <ImageIcon size={14} className="text-fuchsia-400" />,
  };
  return <div className="mt-0.5">{map[source]}</div>;
}
