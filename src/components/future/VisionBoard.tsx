import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';
import {
  Plus, X, Image as ImageIcon, Type, Maximize2, Minimize2, Trash2, Layers,
} from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl, cn } from '@/lib/utils';
import type { VisionItem } from '@/types';

/**
 * Canvas-style Vision Board.
 *
 * Items are positioned and sized in % of the board so the layout scales
 * with the container. Drag uses framer-motion's `useMotionValue` for x/y
 * with an explicit reset on drag end — this prevents the post-drag "jump"
 * that the previous implementation suffered from (the internal motion
 * values weren't being reset after a state update).
 *
 * Selection unlocks: 4 corner resize handles, quick size presets, delete.
 * Click outside any item to deselect. Selected item snaps to the highest
 * z-index automatically.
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
  const {
    futureSelf, addVisionItem, updateVisionItem, removeVisionItem,
  } = useDayStore();
  const [adding, setAdding] = useState<null | 'image' | 'text'>(null);
  const [textDraft, setTextDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [focusItem, setFocusItem] = useState<VisionItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const items = futureSelf.visionItems;
  const selected = items.find((i) => i.id === selectedId);

  // Slight randomized offset so newly added items don't perfectly stack.
  function nextPosition() {
    const off = (Math.random() - 0.5) * 18;
    return { x: 38 + off, y: 30 + off };
  }

  async function onImagePick(file: File) {
    setUploading(true);
    const url = (await storage.uploadMedia(file)) ?? (await fileToDataUrl(file));
    const pos = nextPosition();
    addVisionItem({
      type: 'image', url, x: pos.x, y: pos.y, w: 26, h: 32,
    });
    setUploading(false);
    setAdding(null);
  }

  function onTextAdd() {
    const t = textDraft.trim();
    if (!t) return;
    const pos = nextPosition();
    addVisionItem({
      type: 'text', text: t, x: pos.x, y: pos.y, w: 28, h: 16,
    });
    setTextDraft('');
    setAdding(null);
  }

  // Esc closes focus / fullscreen / selection.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (focusItem) { setFocusItem(null); return; }
        if (selectedId) { setSelectedId(null); return; }
        if (fullscreen && onClose) onClose();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        const target = e.target as HTMLElement | null;
        const inField = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
        if (inField) return;
        e.preventDefault();
        removeVisionItem(selectedId);
        setSelectedId(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusItem, selectedId, fullscreen, onClose, removeVisionItem]);

  const containerClass = fullscreen
    ? 'fixed inset-0 z-[65] bg-ink-950/95 backdrop-blur-2xl flex flex-col p-4 md:p-6'
    : 'card p-5';

  return (
    <div className={containerClass}>
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.22em] text-ink-400">Vision Board</div>
          <div className="text-lg font-medium mt-0.5 truncate">
            {fullscreen ? 'Focus mode' : 'The future, made visual'}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => { setAdding(adding === 'image' ? null : 'image'); setSelectedId(null); }}
            className={cn('btn-soft text-xs', adding === 'image' && 'ring-1 ring-accent-500/40')}
          ><ImageIcon size={12} /> Image</button>
          <button
            onClick={() => { setAdding(adding === 'text' ? null : 'text'); setSelectedId(null); }}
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
          onPointerDown={(e) => {
            // Deselect only if click landed on the board itself, not an item.
            if (e.target === e.currentTarget) setSelectedId(null);
          }}
          className={cn(
            'relative w-full overflow-hidden rounded-2xl border border-white/[0.06]',
            'bg-gradient-to-br from-ink-900/60 via-ink-900/40 to-ink-950/60',
            'select-none',
          )}
          style={{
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
            <div className="absolute inset-0 grid place-items-center text-center px-6 pointer-events-none">
              <div>
                <div className="text-4xl opacity-30 mb-3">✦</div>
                <div className="text-sm text-ink-300">Your vision board is empty.</div>
                <div className="text-[11px] text-ink-400 mt-1">
                  Add images of the life you're building. Drag, resize, anything.
                </div>
              </div>
            </div>
          )}

          {items.map((item) => (
            <VisionItemBox
              key={item.id}
              item={item}
              boardRef={boardRef}
              selected={selectedId === item.id}
              onSelect={() => setSelectedId(item.id)}
              onUpdate={(patch) => updateVisionItem(item.id, patch)}
              onRemove={() => { removeVisionItem(item.id); setSelectedId(null); }}
              onFocus={() => setFocusItem(item)}
            />
          ))}

          {/* Floating selection toolbar — quick size presets + delete */}
          <AnimatePresence>
            {selected && (
              <SelectionToolbar
                key={selected.id}
                item={selected}
                onUpdate={(patch) => updateVisionItem(selected.id, patch)}
                onRemove={() => { removeVisionItem(selected.id); setSelectedId(null); }}
              />
            )}
          </AnimatePresence>
        </div>

        {!fullscreen && items.length > 0 && (
          <div className="mt-2 text-[10px] text-ink-400 text-center">
            Click to select · drag to move · pull corners to resize · double-click to focus
          </div>
        )}
      </div>

      {/* Focus overlay */}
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
                <div
                  className="font-serif text-center tracking-tight text-ink-100 leading-tight"
                  style={{ fontSize: 'clamp(40px, 10vw, 120px)' }}
                >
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

// =============================================================================
// VisionItemBox — single draggable + resizable item
// =============================================================================

type Corner = 'tl' | 'tr' | 'bl' | 'br';

function VisionItemBox({
  item,
  boardRef,
  selected,
  onSelect,
  onUpdate,
  onRemove,
  onFocus,
}: {
  item: VisionItem;
  boardRef: React.RefObject<HTMLDivElement>;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<VisionItem>) => void;
  onRemove: () => void;
  onFocus: () => void;
}) {
  // Motion values used by framer-motion's drag — manually reset to 0 after
  // each drag so the next render's `left/top` is correct (no jump).
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);

  const handleDragEnd = useCallback(() => {
    setDragging(false);
    if (!boardRef.current) { x.set(0); y.set(0); return; }
    const rect = boardRef.current.getBoundingClientRect();
    const dx = (x.get() / rect.width) * 100;
    const dy = (y.get() / rect.height) * 100;
    const nx = clamp(item.x + dx, 0, 100 - item.w);
    const ny = clamp(item.y + dy, 0, 100 - item.h);
    // Reset BEFORE state update so framer-motion doesn't keep the offset.
    x.set(0); y.set(0);
    onUpdate({ x: nx, y: ny });
  }, [boardRef, item, onUpdate, x, y]);

  return (
    <motion.div
      drag={!resizing}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={boardRef}
      onDragStart={() => { setDragging(true); onSelect(); }}
      onDragEnd={handleDragEnd}
      onPointerDown={(e) => { e.stopPropagation(); onSelect(); }}
      onDoubleClick={(e) => { e.stopPropagation(); onFocus(); }}
      whileHover={!selected && !dragging ? { scale: 1.015 } : undefined}
      transition={{ type: 'spring', damping: 30, stiffness: 350 }}
      className={cn(
        'absolute group',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        width: `${item.w}%`,
        height: `${item.h}%`,
        x, y,
        rotate: item.rotation ?? 0,
        zIndex: selected || dragging ? 60 : 1,
        touchAction: 'none',
      }}
    >
      <div
        className={cn(
          'relative w-full h-full rounded-xl overflow-hidden bg-ink-900 shadow-panel border',
          selected
            ? 'border-accent-500/80 ring-2 ring-accent-500/30'
            : 'border-white/10',
        )}
      >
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
            <div
              className="font-serif text-center tracking-tight text-ink-100 leading-tight"
              style={{ fontSize: 'clamp(11px, 2.6vw, 28px)' }}
            >
              {item.text}
            </div>
          </div>
        )}
      </div>

      {/* Resize handles — only when selected */}
      {selected && !dragging && (
        <>
          <ResizeHandle corner="tl" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="tr" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="bl" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="br" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
        </>
      )}

      {/* Hover delete (also available in toolbar) */}
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className={cn(
          'absolute -top-2.5 -right-2.5 size-6 grid place-items-center rounded-full bg-ink-950 border border-white/20 shadow-soft transition',
          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        )}
        aria-label="Remove"
      ><X size={12} /></button>
    </motion.div>
  );
}

// =============================================================================
// ResizeHandle — drag a corner to resize from the opposite anchor
// =============================================================================

function ResizeHandle({
  corner,
  item,
  boardRef,
  onUpdate,
  setResizing,
}: {
  corner: Corner;
  item: VisionItem;
  boardRef: React.RefObject<HTMLDivElement>;
  onUpdate: (patch: Partial<VisionItem>) => void;
  setResizing: (b: boolean) => void;
}) {
  const startRef = useRef<{
    x: number; y: number; w: number; h: number;
    mouseX: number; mouseY: number;
    boardW: number; boardH: number;
  } | null>(null);

  const onMove = useCallback((e: PointerEvent) => {
    const start = startRef.current;
    if (!start) return;
    const dxPct = ((e.clientX - start.mouseX) / start.boardW) * 100;
    const dyPct = ((e.clientY - start.mouseY) / start.boardH) * 100;

    let nx = start.x, ny = start.y, nw = start.w, nh = start.h;
    const MIN = 6;
    const right  = start.x + start.w;     // fixed when dragging left edge
    const bottom = start.y + start.h;     // fixed when dragging top edge

    switch (corner) {
      case 'br':
        nw = clamp(start.w + dxPct, MIN, 100 - start.x);
        nh = clamp(start.h + dyPct, MIN, 100 - start.y);
        break;
      case 'bl':
        nw = clamp(start.w - dxPct, MIN, right);
        nx = right - nw;
        nh = clamp(start.h + dyPct, MIN, 100 - start.y);
        break;
      case 'tr':
        nw = clamp(start.w + dxPct, MIN, 100 - start.x);
        nh = clamp(start.h - dyPct, MIN, bottom);
        ny = bottom - nh;
        break;
      case 'tl':
        nw = clamp(start.w - dxPct, MIN, right);
        nx = right - nw;
        nh = clamp(start.h - dyPct, MIN, bottom);
        ny = bottom - nh;
        break;
    }
    onUpdate({ x: nx, y: ny, w: nw, h: nh });
  }, [corner, onUpdate]);

  const onUp = useCallback(() => {
    startRef.current = null;
    setResizing(false);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }, [onMove, setResizing]);

  function onDown(e: React.PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    startRef.current = {
      x: item.x, y: item.y, w: item.w, h: item.h,
      mouseX: e.clientX, mouseY: e.clientY,
      boardW: rect.width, boardH: rect.height,
    };
    setResizing(true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  const pos: Record<Corner, string> = {
    tl: '-top-1.5 -left-1.5 cursor-nwse-resize',
    tr: '-top-1.5 -right-1.5 cursor-nesw-resize',
    bl: '-bottom-1.5 -left-1.5 cursor-nesw-resize',
    br: '-bottom-1.5 -right-1.5 cursor-nwse-resize',
  };

  return (
    <span
      onPointerDown={onDown}
      className={cn(
        'absolute size-3 rounded-sm bg-accent-500 border border-white shadow-soft z-10',
        pos[corner],
      )}
      style={{ touchAction: 'none' }}
    />
  );
}

// =============================================================================
// SelectionToolbar — appears above selected item; quick presets + delete
// =============================================================================

const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'S',  w: 14, h: 18 },
  { label: 'M',  w: 24, h: 30 },
  { label: 'L',  w: 38, h: 46 },
  { label: 'XL', w: 56, h: 66 },
];

function SelectionToolbar({
  item,
  onUpdate,
  onRemove,
}: {
  item: VisionItem;
  onUpdate: (patch: Partial<VisionItem>) => void;
  onRemove: () => void;
}) {
  // Float just above the item. Use the item's % coordinates to anchor.
  const top = Math.max(0, item.y - 6); // 6% above the top edge
  const left = item.x + item.w / 2;

  function applyPreset(p: { w: number; h: number }) {
    // Keep the item visually centered on its current centroid when resizing.
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const nw = Math.min(p.w, 100);
    const nh = Math.min(p.h, 100);
    const nx = clamp(cx - nw / 2, 0, 100 - nw);
    const ny = clamp(cy - nh / 2, 0, 100 - nh);
    onUpdate({ x: nx, y: ny, w: nw, h: nh });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 4 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      onPointerDown={(e) => e.stopPropagation()}
      className="absolute z-[70] -translate-x-1/2 flex items-center gap-0.5 p-1 rounded-xl
                 glass-strong shadow-panel border border-white/10"
      style={{ top: `${top}%`, left: `${left}%` }}
    >
      <Layers size={11} className="text-ink-400 mx-1.5" />
      {SIZE_PRESETS.map((p) => (
        <button
          key={p.label}
          onClick={(e) => { e.stopPropagation(); applyPreset(p); }}
          className="px-2 py-1 text-[10px] font-semibold rounded-lg hover:bg-white/10 transition text-ink-200 hover:text-white"
        >
          {p.label}
        </button>
      ))}
      <span className="w-px h-4 bg-white/10 mx-0.5" />
      <button
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="p-1.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-300 text-ink-300 transition"
        aria-label="Delete"
      ><Trash2 size={12} /></button>
    </motion.div>
  );
}

// =============================================================================

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}
