import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { nanoid } from 'nanoid';
import { useDayStore } from '@/store/DayStore';
import { dkey } from '@/lib/date';
import { CheckSquare, FileText, Link2, Tag, ImageIcon, X } from 'lucide-react';
import { cn, fileToDataUrl } from '@/lib/utils';
import { storage } from '@/lib/storage';
import { STICKERS } from '@/lib/stickers';

type Mode = 'note' | 'task' | 'link' | 'sticker' | 'image';

const MODES: { id: Mode; label: string; icon: typeof FileText }[] = [
  { id: 'note', label: 'Note', icon: FileText },
  { id: 'task', label: 'Task', icon: CheckSquare },
  { id: 'link', label: 'Link', icon: Link2 },
  { id: 'sticker', label: 'Sticker', icon: Tag },
  { id: 'image', label: 'Image', icon: ImageIcon },
];

export function QuickCapture() {
  const { quickOpen, setQuickOpen, selectedDate, updateDay } = useDayStore();
  const [mode, setMode] = useState<Mode>('note');
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const today = dkey(new Date());

  useEffect(() => {
    if (quickOpen) {
      setText('');
      setMode('note');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [quickOpen]);

  const target = selectedDate || today;

  function commit() {
    const t = text.trim();
    if (mode === 'note' && t) {
      updateDay(target, (d) => ({
        ...d,
        notesHtml: (d.notesHtml || '') + `<p>${escapeHtml(t)}</p>`,
      }));
    } else if (mode === 'task' && t) {
      updateDay(target, (d) => ({
        ...d,
        tasks: [{ id: nanoid(), text: t, done: false, priority: 'med', createdAt: Date.now() }, ...d.tasks],
      }));
    } else if (mode === 'link' && t) {
      let url = t;
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      updateDay(target, (d) => ({
        ...d,
        links: [{ id: nanoid(), url, title: url, addedAt: Date.now() }, ...d.links],
      }));
    }
    setQuickOpen(false);
  }

  function toggleSticker(id: string) {
    updateDay(target, (d) => ({
      ...d,
      stickerIds: d.stickerIds.includes(id)
        ? d.stickerIds.filter((x) => x !== id)
        : [...d.stickerIds, id],
    }));
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    const items = await Promise.all(Array.from(files).map(async (f) => {
      const kind = f.type.startsWith('video/')
        ? 'video' as const
        : f.type === 'application/pdf'
        ? 'pdf' as const
        : 'image' as const;
      const cloudUrl = await storage.uploadMedia(f);
      if (cloudUrl) {
        return {
          id: nanoid(),
          kind,
          name: f.name,
          url: cloudUrl,
          size: f.size,
          mime: f.type,
          addedAt: Date.now(),
        };
      }
      const dataUrl = await fileToDataUrl(f);
      return {
        id: nanoid(),
        kind,
        name: f.name,
        url: dataUrl,
        dataUrl,
        size: f.size,
        mime: f.type,
        addedAt: Date.now(),
      };
    }));
    updateDay(target, (d) => ({ ...d, media: [...items, ...d.media] }));
    setQuickOpen(false);
  }

  return (
    <AnimatePresence>
      {quickOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[55] bg-black/65 backdrop-blur-sm"
            onClick={() => setQuickOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-x-0 bottom-[8vh] z-[56] mx-auto w-[92vw] max-w-[560px]"
          >
            <div className="card bg-ink-900/95 border-white/10 shadow-panel overflow-hidden">
              <div className="px-4 pt-3 flex items-center gap-1.5 border-b border-white/[0.06]">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMode(m.id)}
                      className={cn(
                        'px-3 py-2 text-xs rounded-t-lg flex items-center gap-1.5 transition',
                        active ? 'text-white bg-white/5' : 'text-ink-300 hover:text-ink-100',
                      )}
                    >
                      <Icon size={13} /> {m.label}
                    </button>
                  );
                })}
                <button onClick={() => setQuickOpen(false)} className="ml-auto p-1.5 rounded hover:bg-white/10">
                  <X size={14} />
                </button>
              </div>

              <div className="p-4">
                <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-2">
                  Saving to {target === today ? 'today' : target}
                </div>

                {(mode === 'note' || mode === 'task' || mode === 'link') && (
                  <input
                    ref={inputRef}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && commit()}
                    placeholder={
                      mode === 'note' ? 'A quick thought…'
                      : mode === 'task' ? 'New task…'
                      : 'Paste a link…'
                    }
                    className="input text-base"
                  />
                )}

                {mode === 'sticker' && (
                  <div className="flex flex-wrap gap-1.5">
                    {STICKERS.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => toggleSticker(s.id)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border"
                        style={{ background: `${s.color}22`, color: s.color, borderColor: `${s.color}55` }}
                      >
                        {s.emoji} {s.label}
                      </button>
                    ))}
                  </div>
                )}

                {mode === 'image' && (
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-10 rounded-xl border border-dashed border-white/10 hover:border-accent-500/60 text-sm text-ink-300 transition"
                  >
                    Click to upload an image, video, or PDF
                    <input
                      ref={fileRef}
                      type="file"
                      multiple
                      className="hidden"
                      accept="image/*,video/*,application/pdf"
                      onChange={(e) => onFiles(e.target.files)}
                    />
                  </button>
                )}
              </div>

              {(mode === 'note' || mode === 'task' || mode === 'link') && (
                <div className="px-4 pb-3 flex items-center justify-between text-[11px] text-ink-400">
                  <span>↵ to save · esc to close</span>
                  <button onClick={commit} className="btn-primary text-xs">Save</button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c] as string));
}
