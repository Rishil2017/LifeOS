import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import type { LinkItem } from '@/types';
import { Plus, X, ExternalLink, Link2 } from 'lucide-react';

function deriveTitle(url: string) {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '') + (u.pathname !== '/' ? u.pathname : '');
  } catch {
    return url;
  }
}

function favicon(url: string) {
  try {
    const u = new URL(url);
    return `https://www.google.com/s2/favicons?sz=64&domain=${u.hostname}`;
  } catch {
    return undefined;
  }
}

export function LinksPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const [url, setUrl] = useState('');

  function add() {
    let value = url.trim();
    if (!value) return;
    if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
    const item: LinkItem = {
      id: nanoid(),
      url: value,
      title: deriveTitle(value),
      favicon: favicon(value),
      addedAt: Date.now(),
    };
    updateDay(selectedDate, (d) => ({ ...d, links: [item, ...d.links] }));
    setUrl('');
  }
  function remove(id: string) {
    updateDay(selectedDate, (d) => ({ ...d, links: d.links.filter((l) => l.id !== id) }));
  }

  return (
    <div className="card p-4">
      <div className="flex gap-2 mb-3">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          placeholder="Paste any link…"
          className="input"
        />
        <button onClick={add} className="btn-primary text-xs"><Plus size={14} /> Save</button>
      </div>

      {day.links.length === 0 ? (
        <div className="text-xs text-ink-400 italic">No links saved yet.</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-2">
          <AnimatePresence initial={false}>
            {day.links.map((l) => (
              <motion.a
                key={l.id}
                layout
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 8 }}
                href={l.url}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex items-center gap-3 p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]
                           hover:border-accent-500/40 hover:bg-white/[0.04] transition"
              >
                <div className="size-9 rounded-lg bg-white/5 grid place-items-center shrink-0 overflow-hidden">
                  {l.favicon ? (
                    <img src={l.favicon} alt="" className="w-5 h-5" onError={(e) => ((e.target as HTMLImageElement).style.display = 'none')} />
                  ) : (
                    <Link2 size={14} className="text-ink-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{l.title || l.url}</div>
                  <div className="text-[11px] text-ink-400 truncate">{l.url}</div>
                </div>
                <ExternalLink size={13} className="text-ink-400 opacity-0 group-hover:opacity-100 transition" />
                <button
                  onClick={(e) => { e.preventDefault(); remove(l.id); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 transition"
                  aria-label="Remove link"
                ><X size={12} /></button>
              </motion.a>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
