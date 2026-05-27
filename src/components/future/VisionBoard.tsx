import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, X, Image as ImageIcon, Type, Maximize2, Minimize2 } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl, cn } from '@/lib/utils';
import type { VisionItem } from '@/types';

/**
 * Premium drag-and-drop vision board. Items are positioned with percentages
 * so the layout scales with the container; freeform on desktop, scrollable
 * fallback on tiny viewports.
 */
export function VisionBoard({
  fullscreen = false,
  onClose,
  onExpand,
}: {
  fullscreen?: boolean;
  onClose?: () => void;
  onExpand?: () => void;
}) {
  const { futureSelf, addVisionItem, updateVisionItem, removeVisionItem } = useDayStore();
  const [adding, setAdding] = useState<null | 'image' | 'text'>(null);
  const [textDraft, setTextDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [focusItem, setFocusItem] = useState<VisionItem | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const items = futureSelf.visionItems;

  function nextPosition(): { x: number; y: number } {
    // Center-ish with small random offset so additions don't stack identically.
    const off = (Math.random() - 0.5) * 25;
    return { x: 40 + off, y: 35 + off };
  }

  async function onImagePick(file: File) {
    setUploading(true);
    const url = (await storage.uploadMedia(file)) ?? (await fileToDataUrl(file));
    const pos = nextPosition();
    addVisionItem({
      type: 'image',
      url,
      x: pos.x,
      y: pos.y,
      w: 22,
      h: 28,
    });
    setUploading(false);
    setAdding(null);
  }

  function onTextAdd() {
    const t = textDraft.trim();
    if (!t) return;
    const pos = nextPosition();
    addVisionItem({
      type: 'text',
      text: t,
      x: pos.x,
      y: pos.y,
      w: 24,
      h: 14,
    });
    setTextDraft('');
    setAdding(null);
  }

  function handleDragEnd(item: VisionItem, info: { offset: { x: number; y: number } }) {
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    // Translate pixel offset into % of board
    const dx = (info.offset.x / rect.width) * 100;
    const dy = (info.offset.y / rect.height) * 100;
    const x = Math.max(0, Math.min(100 - item.w, item.x + dx));
    const y = Math.max(0, Math.min(100 - item.h, item.y + dy));
    updateVisionItem(item.id, { x, y });
  }

  // Close fullscreen focus on Esc
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (focusItem) setFocusItem(null);
        else if (fullscreen && onClose) onClose();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusItem, fullscreen, onClose]);

  const containerClass = fullscreen
    ? 'fixed inset-0 z-[65] bg-ink-950/95 backdrop-blur-2xl flex flex-col p-4 md:p-6'
    : 'card p-5';

  return (
    <div className={containerClass}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Vision Board</div>
          <div className="text-lg font-medium mt-0.5">
            {fullscreen ? 'Focus mode' : 'The future, made visual'}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setAdding(adding === 'image' ? null : 'image')}
            className={cn('btn-soft text-xs', adding === 'image' && 'ring-1 ring-accent-500/40')}
          ><ImageIcon size={12} /> Image</button>
          <button
            onClick={() => setAdding(adding === 'text' ? null : 'text')}
            className={cn('btn-soft text-xs', adding === 'text' && 'ring-1 ring-accent-500/40')}
          ><Type size={12} /> Text</button>
          {!fullscreen && onExpand && (
            <button onClick={onExpand} className="btn-soft text-xs" title="Expand to fullscreen">
              <Maximize2 size={12} />
            </button>
          )}
          {fullscreen && onClose && (
            <button onClick={onClose} className="btn-soft text-xs">
              <Minimize2 size={12} /> Close
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {adding === 'image' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-3"
          >
            <div className="p-3 rounded-2xl bg-white/[0.025] border border-white/[0.05] flex items-center gap-3">
              <button
                onClick={() => fileRef.current?.click()}
                className="btn-primary text-xs"
                disabled={uploading}
              >
                <Plus size={12} /> {uploading ? 'Uploading…' : 'Pick image'}
              </button>
              <span className="text-[11px] text-ink-400">PNG, JPG, anything visual that pulls you forward.</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && onImagePick(e.target.files[0])}
              />
            </div>
          </motion.div>
        )}
        {adding === 'text' && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mb-3"
          >
            <div className="p-3 rounded-2xl bg-white/[0.025] border border-white/[0.05] flex gap-2">
              <input
                autoFocus
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onTextAdd()}
                placeholder='A word, a phrase. e.g. "Founder mode."'
                className="input"
              />
              <button onClick={onTextAdd} className="btn-primary text-xs">Add</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Board */}
      <div className={cn('relative', fullscreen ? 'flex-1' : '')}>
        <div
          ref={boardRef}
          className={cn(
            'relative w-full overflow-hidden rounded-2xl border border-white/[0.06]',
            'bg-gradient-to-br from-ink-900/60 via-ink-900/40 to-ink-950/60',
          )}
          style={{
            // 16:9 in normal view, fills container in fullscreen
            aspectRatio: fullscreen ? undefined : '16 / 9',
            minHeight: fullscreen ? '100%' : undefined,
            height: fullscreen ? '100%' : undefined,
          }}
        >
          {/* Subtle inner ambient */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute top-1/4 left-1/4 size-[280px] rounded-full bg-accent-500/[0.08] blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 size-[320px] rounded-full bg-accent-700/[0.08] blur-3xl" />
          </div>

          {items.length === 0 && (
            <div className="absolute inset-0 grid place-items-center text-center px-6">
              <div>
                <div className="text-4xl opacity-30 mb-3">✦</div>
                <div className="text-sm text-ink-300">Your vision board is empty.</div>
                <div className="text-[11px] text-ink-400 mt-1">
                  Add images of the life you're building. Drag them anywhere.
                </div>
              </div>
            </div>
          )}

          {items.map((item) => (
            <motion.div
              key={item.id}
              drag
              dragMomentum={false}
              dragElastic={0}
              onDragEnd={(_, info) => handleDragEnd(item, info)}
              onDoubleClick={() => setFocusItem(item)}
              whileHover={{ scale: 1.02, zIndex: 30 }}
              whileDrag={{ scale: 1.04, zIndex: 40, cursor: 'grabbing' }}
              className="absolute group cursor-grab active:cursor-grabbing"
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                width: `${item.w}%`,
                height: `${item.h}%`,
                rotate: item.rotation ?? 0,
              }}
            >
              <div className="relative w-full h-full rounded-xl overflow-hidden border border-white/10 shadow-panel bg-ink-900">
                {item.type === 'image' && item.url && (
                  <img
                    src={item.url}
                    alt={item.label ?? ''}
                    className="object-cover w-full h-full pointer-events-none select-none"
                    draggable={false}
                  />
                )}
                {item.type === 'text' && (
                  <div className="w-full h-full grid place-items-center p-3 bg-gradient-to-br from-ink-900 to-ink-850">
                    <div className="font-serif text-center tracking-tight text-ink-100 leading-tight" style={{
                      fontSize: 'clamp(12px, 2.4vw, 22px)',
                    }}>
                      {item.text}
                    </div>
                  </div>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); removeVisionItem(item.id); }}
                  className="absolute top-1.5 right-1.5 size-6 grid place-items-center rounded-full bg-black/60 backdrop-blur opacity-0 group-hover:opacity-100 transition"
                  aria-label="Remove"
                ><X size={11} /></button>
              </div>
            </motion.div>
          ))}
        </div>

        {!fullscreen && items.length > 0 && (
          <div className="mt-2 text-[10px] text-ink-400 text-center">
            Drag to rearrange · double-click to focus
          </div>
        )}
      </div>

      {/* Focus overlay (single item enlarged) */}
      <AnimatePresence>
        {focusItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] bg-black/90 grid place-items-center p-6"
            onClick={() => setFocusItem(null)}
          >
            <button
              className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20"
              onClick={() => setFocusItem(null)}
            ><X size={18} /></button>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-w-[90vw] max-h-[80vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {focusItem.type === 'image' && focusItem.url && (
                <img src={focusItem.url} className="max-h-[80vh] max-w-[90vw] rounded-2xl object-contain" />
              )}
              {focusItem.type === 'text' && (
                <div className="font-serif text-center tracking-tight text-ink-100 leading-tight"
                     style={{ fontSize: 'clamp(40px, 10vw, 120px)' }}>
                  {focusItem.text}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
