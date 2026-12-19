import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue } from 'framer-motion';
import {
  Plus, X, Maximize2, Minimize2, Trash2, Layers, Copy, Lock, Unlock,
  ChevronUp, ChevronDown, RotateCcw, Loader2, Scissors, Sparkles,
} from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl, cn } from '@/lib/utils';
import { removeImageBackground, blobToFile } from '@/lib/bgRemove';
import type { VisionItem } from '@/types';
import { AddContentMenu, type AddContentChoice } from './AddContentMenu';
import { fontCss, TextStyleEditor } from './TextStyleEditor';
import { showNotice } from '@/lib/confirm';

/**
 * Canvas-style Vision Board.
 *
 * Resize is driven through requestAnimationFrame + direct DOM writes (no
 * React re-renders during the drag), so it feels buttery — no per-frame
 * state updates means no storage flush, no layout thrash on the rest of the
 * tree, no flicker. The final dimensions are committed to state once on
 * pointerup.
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const [textInputOpen, setTextInputOpen] = useState(false);
  const [bgRemoveStatus, setBgRemoveStatus] = useState<null | { phase: string; pct: number }>(null);
  const [focusItem, setFocusItem] = useState<VisionItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const cutoutFileRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo(() => {
    return [...futureSelf.visionItems].sort((a, b) => {
      const az = a.zIndex ?? 0;
      const bz = b.zIndex ?? 0;
      if (az !== bz) return az - bz;
      return a.addedAt - b.addedAt;
    });
  }, [futureSelf.visionItems]);

  const selected = items.find((i) => i.id === selectedId);

  function nextPosition() {
    const off = (Math.random() - 0.5) * 18;
    return { x: 38 + off, y: 30 + off };
  }
  function nextZ() {
    const max = items.reduce((m, i) => Math.max(m, i.zIndex ?? 0), 0);
    return max + 1;
  }

  async function onImagePick(file: File) {
    const url = (await storage.uploadMedia(file)) ?? (await fileToDataUrl(file));
    const pos = nextPosition();
    addVisionItem({ type: 'image', url, x: pos.x, y: pos.y, w: 26, h: 32, zIndex: nextZ() });
  }

  async function onCutoutPick(file: File) {
    setBgRemoveStatus({ phase: 'Preparing', pct: 0 });
    try {
      const cutoutBlob = await removeImageBackground(file, (phase, current, total) => {
        const pct = total > 0 ? Math.round((current / total) * 100) : 0;
        setBgRemoveStatus({ phase, pct });
      });
      const cutoutFile = blobToFile(cutoutBlob, `cutout-${Date.now()}.png`);
      const url = (await storage.uploadMedia(cutoutFile)) ?? (await fileToDataUrl(cutoutFile));
      const pos = nextPosition();
      addVisionItem({
        type: 'image', url, cutout: true,
        x: pos.x, y: pos.y, w: 26, h: 32, zIndex: nextZ(),
      });
    } catch (err) {
      console.error('[cutout] failed', err);
      void showNotice('Could not remove background. Try a clearer image with a defined subject.');
    } finally {
      setBgRemoveStatus(null);
    }
  }

  function onTextAdd() {
    const t = textDraft.trim();
    if (!t) return;
    const pos = nextPosition();
    addVisionItem({
      type: 'text', text: t,
      x: pos.x, y: pos.y, w: 28, h: 16,
      zIndex: nextZ(),
      textStyle: { fontFamily: 'serif', align: 'center', color: '#ffffff', bg: 'glass' },
    });
    setTextDraft('');
    setTextInputOpen(false);
  }

  function onPickChoice(choice: AddContentChoice) {
    setSelectedId(null);
    if (choice === 'image') fileRef.current?.click();
    else if (choice === 'cutout') cutoutFileRef.current?.click();
    else if (choice === 'text') setTextInputOpen(true);
  }

  function bringToFront(item: VisionItem) {
    const maxZ = items.reduce((m, i) => Math.max(m, i.zIndex ?? 0), 0);
    updateVisionItem(item.id, { zIndex: maxZ + 1 });
  }
  function sendToBack(item: VisionItem) {
    const minZ = items.reduce((m, i) => Math.min(m, i.zIndex ?? 0), 0);
    updateVisionItem(item.id, { zIndex: minZ - 1 });
  }
  function duplicate(item: VisionItem) {
    addVisionItem({
      type: item.type, url: item.url, text: item.text, label: item.label,
      x: clamp(item.x + 3, 0, 100 - item.w),
      y: clamp(item.y + 3, 0, 100 - item.h),
      w: item.w, h: item.h, rotation: item.rotation,
      cutout: item.cutout, textStyle: item.textStyle,
      zIndex: nextZ(),
    });
  }
  function toggleLock(item: VisionItem) {
    updateVisionItem(item.id, { locked: !item.locked });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (focusItem) { setFocusItem(null); return; }
        if (selectedId) { setSelectedId(null); return; }
        if (fullscreen && onClose) onClose();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        const t = e.target as HTMLElement | null;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        e.preventDefault();
        removeVisionItem(selectedId);
        setSelectedId(null);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd' && selected) {
        e.preventDefault();
        duplicate(selected);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusItem, selectedId, fullscreen, onClose, selected]);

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
        <div className="flex items-center gap-1.5 shrink-0 relative">
          <button
            onClick={() => { setMenuOpen((v) => !v); setSelectedId(null); }}
            className="btn-primary text-xs"
          >
            <Plus size={13} /> Add
          </button>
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
          <AddContentMenu
            open={menuOpen}
            anchorClass="right-0 top-full"
            onPick={onPickChoice}
            onClose={() => setMenuOpen(false)}
          />
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImagePick(f);
          e.target.value = '';
        }}
      />
      <input
        ref={cutoutFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onCutoutPick(f);
          e.target.value = '';
        }}
      />

      <AnimatePresence>
        {textInputOpen && (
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
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onTextAdd();
                  if (e.key === 'Escape') setTextInputOpen(false);
                }}
                placeholder='A word, a phrase, a goal. e.g. "Founder mode."'
                className="input"
              />
              <button onClick={() => setTextInputOpen(false)} className="btn-soft text-xs">Cancel</button>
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
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute top-1/4 left-1/4 size-[280px] rounded-full bg-accent-500/[0.08] blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 size-[320px] rounded-full bg-accent-700/[0.08] blur-3xl" />
          </div>

          {items.length === 0 && !bgRemoveStatus && (
            <div className="absolute inset-0 grid place-items-center text-center px-6 pointer-events-none">
              <div>
                <div className="text-4xl opacity-30 mb-3">✦</div>
                <div className="text-sm text-ink-300">Your vision board is empty.</div>
                <div className="text-[11px] text-ink-400 mt-1">
                  Click <span className="text-accent-300 font-medium">+ Add</span> to drop images, cutouts, or text.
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

          <AnimatePresence>
            {selected && (
              <SelectionToolbar
                key={selected.id}
                item={selected}
                onUpdate={(patch) => updateVisionItem(selected.id, patch)}
                onRemove={() => { removeVisionItem(selected.id); setSelectedId(null); }}
                onFront={() => bringToFront(selected)}
                onBack={() => sendToBack(selected)}
                onDuplicate={() => duplicate(selected)}
                onToggleLock={() => toggleLock(selected)}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {bgRemoveStatus && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 grid place-items-center bg-ink-950/80 backdrop-blur-sm z-[90]"
              >
                <div className="text-center max-w-sm px-6">
                  <div className="relative size-16 mx-auto mb-4">
                    <Loader2 size={64} className="animate-spin text-accent-400 absolute inset-0" />
                    <Scissors size={20} className="absolute inset-0 m-auto text-accent-300" />
                  </div>
                  <div className="text-sm font-medium">Removing background…</div>
                  <div className="text-[11px] text-ink-400 mt-1 capitalize">{bgRemoveStatus.phase}</div>
                  <div className="mt-3 w-full h-1 rounded-full bg-white/5 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-accent-500 to-accent-400"
                      animate={{ width: `${bgRemoveStatus.pct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <div className="text-[10px] text-ink-400 mt-2">
                    First run may take ~20–30s while the AI model downloads. After that it's seconds.
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {!fullscreen && items.length > 0 && (
          <div className="mt-2 text-[10px] text-ink-400 text-center">
            Click to select · drag to move · pull a handle to resize · double-click to focus
          </div>
        )}
      </div>

      {/* Focus overlay */}
      <AnimatePresence>
        {focusItem && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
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
                <img
                  src={focusItem.url}
                  className={cn(
                    'max-h-[80vh] max-w-[90vw] object-contain',
                    focusItem.cutout ? '' : 'rounded-2xl',
                  )}
                  style={focusItem.cutout ? {
                    filter: 'drop-shadow(0 30px 60px rgba(0,0,0,0.55))',
                  } : undefined}
                />
              )}
              {focusItem.type === 'text' && (
                <div
                  className="text-center leading-tight"
                  style={{
                    fontSize: `clamp(${40 * (focusItem.textStyle?.fontScale ?? 1)}px, ${10 * (focusItem.textStyle?.fontScale ?? 1)}vw, ${120 * (focusItem.textStyle?.fontScale ?? 1)}px)`,
                    fontFamily: fontCss(focusItem.textStyle?.fontFamily),
                    color: focusItem.textStyle?.color ?? '#ffffff',
                    fontWeight: focusItem.textStyle?.bold ? 700 : 400,
                    fontStyle: focusItem.textStyle?.italic ? 'italic' : 'normal',
                    textDecoration: focusItem.textStyle?.underline ? 'underline' : 'none',
                    textTransform: focusItem.textStyle?.uppercase ? 'uppercase' : 'none',
                    letterSpacing: `${focusItem.textStyle?.letterSpacing ?? 0}em`,
                    textShadow: focusItem.textStyle?.shadow ? '0 4px 24px rgba(0,0,0,0.55)' : undefined,
                  }}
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
// VisionItemBox
// =============================================================================

type Anchor = 'tl' | 't' | 'tr' | 'r' | 'br' | 'b' | 'bl' | 'l';

function VisionItemBox({
  item, boardRef, selected, onSelect, onUpdate, onRemove, onFocus,
}: {
  item: VisionItem;
  boardRef: React.RefObject<HTMLDivElement>;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<VisionItem>) => void;
  onRemove: () => void;
  onFocus: () => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [hovered, setHovered] = useState(false);
  const itemRef = useRef<HTMLDivElement | null>(null);
  const locked = !!item.locked;

  const handleDragEnd = useCallback(() => {
    setDragging(false);
    if (!boardRef.current) { x.set(0); y.set(0); return; }
    const rect = boardRef.current.getBoundingClientRect();
    const dx = (x.get() / rect.width) * 100;
    const dy = (y.get() / rect.height) * 100;
    const nx = clamp(item.x + dx, 0, 100 - item.w);
    const ny = clamp(item.y + dy, 0, 100 - item.h);
    x.set(0); y.set(0);
    onUpdate({ x: nx, y: ny });
  }, [boardRef, item, onUpdate, x, y]);

  const txt = item.textStyle ?? {};
  const txtBg = txt.bg ?? 'glass';
  const isImage = item.type === 'image';
  // Aspect-ratio lock applies to image-type items by default (lets cutouts
  // and photos stay un-squashed). Text cards resize freely.
  const lockAspect = isImage;

  return (
    <motion.div
      ref={itemRef}
      data-vision-item={item.id}
      drag={!resizing && !rotating && !locked}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={boardRef}
      onDragStart={() => { setDragging(true); onSelect(); }}
      onDragEnd={handleDragEnd}
      onPointerDown={(e) => { e.stopPropagation(); onSelect(); }}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onDoubleClick={(e) => { e.stopPropagation(); onFocus(); }}
      whileHover={!selected && !dragging && !locked ? { scale: 1.012 } : undefined}
      transition={{ type: 'spring', damping: 30, stiffness: 350 }}
      className={cn(
        'absolute',
        locked ? 'cursor-default' : dragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
      style={{
        left: `${item.x}%`,
        top: `${item.y}%`,
        width: `${item.w}%`,
        height: `${item.h}%`,
        x, y,
        rotate: item.rotation ?? 0,
        zIndex: (selected || dragging) ? 1000 : (item.zIndex ?? 1),
        touchAction: 'none',
        willChange: selected || dragging || resizing || rotating ? 'transform, width, height' : undefined,
      }}
    >
      {/* Content layer */}
      {isImage && item.url && item.cutout ? (
        <img
          src={item.url}
          alt=""
          className="object-contain w-full h-full pointer-events-none select-none"
          draggable={false}
          style={{
            filter: 'drop-shadow(0 14px 24px rgba(0,0,0,0.5)) drop-shadow(0 6px 8px rgba(0,0,0,0.35))',
          }}
        />
      ) : isImage && item.url ? (
        <div className="relative w-full h-full rounded-xl overflow-hidden bg-ink-900 shadow-panel">
          <img
            src={item.url}
            alt={item.label ?? ''}
            className="object-cover w-full h-full pointer-events-none select-none"
            draggable={false}
          />
        </div>
      ) : item.type === 'text' ? (
        <div
          className={cn(
            'relative w-full h-full rounded-xl overflow-hidden',
            txtBg === 'glass' && 'glass-strong',
            txtBg !== 'none' && 'shadow-panel',
          )}
          style={{
            background: txtBg === 'solid' ? (txt.bgColor ?? '#9234ea') : undefined,
          }}
        >
          <div
            className="w-full h-full grid p-3"
            style={{
              alignItems: 'center',
              justifyItems: txt.align === 'left' ? 'start' : txt.align === 'right' ? 'end' : 'center',
            }}
          >
            <div
              className="leading-tight"
              style={{
                fontFamily: fontCss(txt.fontFamily),
                fontWeight: txt.bold ? 700 : 400,
                fontStyle: txt.italic ? 'italic' : 'normal',
                textDecoration: txt.underline ? 'underline' : 'none',
                textTransform: txt.uppercase ? 'uppercase' : 'none',
                color: txt.color ?? '#ffffff',
                textAlign: txt.align ?? 'center',
                letterSpacing: `${txt.letterSpacing ?? 0}em`,
                fontSize: `clamp(${11 * (txt.fontScale ?? 1)}px, ${2.6 * (txt.fontScale ?? 1)}vw, ${28 * (txt.fontScale ?? 1)}px)`,
                textShadow: txt.shadow ? '0 2px 14px rgba(0,0,0,0.55), 0 0 1px rgba(0,0,0,0.4)' : undefined,
              }}
            >
              {item.text}
            </div>
          </div>
        </div>
      ) : null}

      {/* Selection chrome — dashed outline */}
      {selected && !dragging && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl border border-dashed border-accent-400/80"
          style={{ margin: -1 }}
        />
      )}

      {/* Selection chrome — handles + rotation + delete */}
      {selected && !dragging && !locked && (
        <>
          <RotationHandle item={item} onUpdate={onUpdate} setRotating={setRotating} />

          {/* Corners */}
          <ResizeHandle anchor="tl" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={lockAspect} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="tr" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={lockAspect} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="bl" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={lockAspect} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="br" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={lockAspect} onCommit={onUpdate} setResizing={setResizing} />
          {/* Edges */}
          <ResizeHandle anchor="t" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={false} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="b" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={false} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="l" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={false} onCommit={onUpdate} setResizing={setResizing} />
          <ResizeHandle anchor="r" item={item} boardRef={boardRef} itemRef={itemRef} lockAspect={false} onCommit={onUpdate} setResizing={setResizing} />

          {/* Note: delete lives in the SelectionToolbar (Trash icon), so
              there's no on-item X that could overlap the toolbar / handles. */}
        </>
      )}

      {/* Locked badge (when selected) */}
      {locked && selected && (
        <div className="absolute -top-3 -left-3 size-6 grid place-items-center rounded-full bg-ink-950 border border-white/20 shadow-soft z-20">
          <Lock size={11} className="text-accent-300" />
        </div>
      )}

      {/* Subtle hover affordance on unselected items */}
      {hovered && !selected && !dragging && !locked && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-white/15"
        />
      )}
    </motion.div>
  );
}

// =============================================================================
// ResizeHandle — RAF-batched, direct-DOM resize (no React re-renders mid-drag)
// =============================================================================

interface ResizeStart {
  x: number; y: number; w: number; h: number;
  mouseX: number; mouseY: number;
  boardW: number; boardH: number;
  aspect: number;
}

function ResizeHandle({
  anchor, item, boardRef, itemRef, lockAspect, onCommit, setResizing,
}: {
  anchor: Anchor;
  item: VisionItem;
  boardRef: React.RefObject<HTMLDivElement>;
  itemRef: React.RefObject<HTMLDivElement>;
  lockAspect: boolean;
  onCommit: (patch: Partial<VisionItem>) => void;
  setResizing: (b: boolean) => void;
}) {
  const startRef = useRef<ResizeStart | null>(null);
  const pendingRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const applyToDom = useCallback(() => {
    rafIdRef.current = null;
    const p = pendingRef.current;
    const el = itemRef.current;
    if (!p || !el) return;
    el.style.left = `${p.x}%`;
    el.style.top = `${p.y}%`;
    el.style.width = `${p.w}%`;
    el.style.height = `${p.h}%`;
  }, [itemRef]);

  const onMove = useCallback((e: PointerEvent) => {
    const start = startRef.current;
    if (!start) return;

    const dxPct = ((e.clientX - start.mouseX) / start.boardW) * 100;
    const dyPct = ((e.clientY - start.mouseY) / start.boardH) * 100;

    let nx = start.x, ny = start.y, nw = start.w, nh = start.h;
    const MIN = 6;
    const right  = start.x + start.w;
    const bottom = start.y + start.h;

    // First pass — compute the raw new geometry per anchor.
    switch (anchor) {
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
      case 't':
        nh = clamp(start.h - dyPct, MIN, bottom);
        ny = bottom - nh;
        break;
      case 'b':
        nh = clamp(start.h + dyPct, MIN, 100 - start.y);
        break;
      case 'l':
        nw = clamp(start.w - dxPct, MIN, right);
        nx = right - nw;
        break;
      case 'r':
        nw = clamp(start.w + dxPct, MIN, 100 - start.x);
        break;
    }

    // Second pass — for corner handles on images, lock aspect ratio so the
    // subject doesn't squash. Edge handles always resize one axis freely.
    if (lockAspect && (anchor === 'tl' || anchor === 'tr' || anchor === 'bl' || anchor === 'br')) {
      // Pick the dominant change so dragging feels natural.
      const dwRel = (nw - start.w) / start.w;
      const dhRel = (nh - start.h) / start.h;
      const ratio = Math.abs(dwRel) >= Math.abs(dhRel) ? dwRel : dhRel;
      let aspW = start.w * (1 + ratio);
      let aspH = aspW / start.aspect;
      // Clamp the chosen dimension to remaining board space depending on anchor.
      switch (anchor) {
        case 'br':
          aspW = Math.min(aspW, 100 - start.x);
          aspH = aspW / start.aspect;
          if (start.y + aspH > 100) { aspH = 100 - start.y; aspW = aspH * start.aspect; }
          nw = Math.max(MIN, aspW);
          nh = Math.max(MIN, aspH);
          nx = start.x;
          ny = start.y;
          break;
        case 'bl':
          aspW = Math.min(aspW, right);
          aspH = aspW / start.aspect;
          if (start.y + aspH > 100) { aspH = 100 - start.y; aspW = aspH * start.aspect; }
          nw = Math.max(MIN, aspW);
          nh = Math.max(MIN, aspH);
          nx = right - nw;
          ny = start.y;
          break;
        case 'tr':
          aspW = Math.min(aspW, 100 - start.x);
          aspH = aspW / start.aspect;
          if (bottom - aspH < 0) { aspH = bottom; aspW = aspH * start.aspect; }
          nw = Math.max(MIN, aspW);
          nh = Math.max(MIN, aspH);
          nx = start.x;
          ny = bottom - nh;
          break;
        case 'tl':
          aspW = Math.min(aspW, right);
          aspH = aspW / start.aspect;
          if (bottom - aspH < 0) { aspH = bottom; aspW = aspH * start.aspect; }
          nw = Math.max(MIN, aspW);
          nh = Math.max(MIN, aspH);
          nx = right - nw;
          ny = bottom - nh;
          break;
      }
    }

    pendingRef.current = { x: nx, y: ny, w: nw, h: nh };
    if (rafIdRef.current != null) return;
    rafIdRef.current = requestAnimationFrame(applyToDom);
  }, [anchor, applyToDom, lockAspect]);

  const onUp = useCallback(() => {
    if (rafIdRef.current != null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    // Make sure the last computed position lands in the DOM.
    applyToDom();
    const p = pendingRef.current;
    pendingRef.current = null;
    startRef.current = null;
    setResizing(false);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    if (p) onCommit(p);
  }, [applyToDom, onCommit, onMove, setResizing]);

  function onDown(e: React.PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    if (!boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    startRef.current = {
      x: item.x, y: item.y, w: item.w, h: item.h,
      mouseX: e.clientX, mouseY: e.clientY,
      boardW: rect.width, boardH: rect.height,
      aspect: item.w / Math.max(0.0001, item.h),
    };
    pendingRef.current = { x: item.x, y: item.y, w: item.w, h: item.h };
    setResizing(true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Position + cursor per anchor.
  const cursor: Record<Anchor, string> = {
    tl: 'cursor-nwse-resize', tr: 'cursor-nesw-resize',
    bl: 'cursor-nesw-resize', br: 'cursor-nwse-resize',
    t:  'cursor-ns-resize',   b:  'cursor-ns-resize',
    l:  'cursor-ew-resize',   r:  'cursor-ew-resize',
  };
  // Tiny premium handles — square corners, pill-shaped edges.
  const base = 'absolute bg-accent-500 border border-white shadow-soft z-10 transition-transform hover:scale-110';
  const positions: Record<Anchor, string> = {
    tl: '-top-1.5 -left-1.5 size-3 rounded-[3px]',
    tr: '-top-1.5 -right-1.5 size-3 rounded-[3px]',
    bl: '-bottom-1.5 -left-1.5 size-3 rounded-[3px]',
    br: '-bottom-1.5 -right-1.5 size-3 rounded-[3px]',
    t:  '-top-1.5 left-1/2 -translate-x-1/2 w-5 h-2 rounded-full',
    b:  '-bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-2 rounded-full',
    l:  '-left-1.5 top-1/2 -translate-y-1/2 w-2 h-5 rounded-full',
    r:  '-right-1.5 top-1/2 -translate-y-1/2 w-2 h-5 rounded-full',
  };

  return (
    <span
      onPointerDown={onDown}
      className={cn(base, cursor[anchor], positions[anchor])}
      style={{ touchAction: 'none' }}
    />
  );
}

// =============================================================================
// RotationHandle
// =============================================================================

function RotationHandle({
  item, onUpdate, setRotating,
}: {
  item: VisionItem;
  onUpdate: (patch: Partial<VisionItem>) => void;
  setRotating: (b: boolean) => void;
}) {
  const startRef = useRef<{ angle: number; cx: number; cy: number; original: number } | null>(null);
  const pendingRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const onMove = useCallback((e: PointerEvent) => {
    const s = startRef.current;
    if (!s) return;
    const currentAngle = Math.atan2(e.clientY - s.cy, e.clientX - s.cx) * (180 / Math.PI);
    let rot = (s.original + (currentAngle - s.angle)) % 360;
    if (rot < 0) rot += 360;
    pendingRef.current = rot;
    if (rafIdRef.current != null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      if (pendingRef.current != null) {
        onUpdate({ rotation: pendingRef.current });
      }
    });
  }, [onUpdate]);

  const onUp = useCallback(() => {
    if (rafIdRef.current != null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (pendingRef.current != null) onUpdate({ rotation: pendingRef.current });
    pendingRef.current = null;
    startRef.current = null;
    setRotating(false);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }, [onMove, onUpdate, setRotating]);

  function onDown(e: React.PointerEvent) {
    e.stopPropagation();
    e.preventDefault();
    const itemEl = (e.currentTarget as HTMLElement).closest('[data-vision-item]') as HTMLElement | null;
    if (!itemEl) return;
    const rect = itemEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    startRef.current = { angle, cx, cy, original: item.rotation ?? 0 };
    setRotating(true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  return (
    <span
      onPointerDown={onDown}
      className="absolute left-1/2 -top-7 -translate-x-1/2 size-4 rounded-full bg-accent-500
                 border-2 border-white shadow-soft cursor-grab active:cursor-grabbing z-10
                 transition-transform hover:scale-110"
      style={{ touchAction: 'none' }}
      title="Drag to rotate"
    >
      <span className="absolute left-1/2 top-full -translate-x-1/2 h-3 w-px bg-accent-500" />
    </span>
  );
}

// =============================================================================
// SelectionToolbar
// =============================================================================

const SIZE_PRESETS: { label: string; w: number; h: number }[] = [
  { label: 'S',  w: 14, h: 18 },
  { label: 'M',  w: 24, h: 30 },
  { label: 'L',  w: 38, h: 46 },
  { label: 'XL', w: 56, h: 66 },
];

function SelectionToolbar({
  item, onUpdate, onRemove, onFront, onBack, onDuplicate, onToggleLock,
}: {
  item: VisionItem;
  onUpdate: (patch: Partial<VisionItem>) => void;
  onRemove: () => void;
  onFront: () => void;
  onBack: () => void;
  onDuplicate: () => void;
  onToggleLock: () => void;
}) {
  const top = Math.max(0, item.y - 11);
  const left = clamp(item.x + item.w / 2, 18, 82);
  const locked = !!item.locked;

  function applyPreset(p: { w: number; h: number }) {
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;
    const aspect = item.type === 'image' ? item.w / Math.max(0.0001, item.h) : null;
    let nw = Math.min(p.w, 100);
    let nh = aspect ? nw / aspect : Math.min(p.h, 100);
    if (nh > 100) { nh = 100; if (aspect) nw = nh * aspect; }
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
      className="absolute z-[70] -translate-x-1/2 flex flex-col gap-1.5 p-1.5 rounded-xl
                 glass-strong shadow-panel border border-white/10 max-w-[calc(100%-1rem)]"
      style={{ top: `${top}%`, left: `${left}%` }}
    >
      <div className="flex items-center gap-0.5">
        {!locked && (
          <>
            <span className="flex items-center mx-1">
              <Layers size={11} className="text-ink-400" />
            </span>
            {SIZE_PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => applyPreset(p)}
                className="px-1.5 py-1 text-[10px] font-semibold rounded-lg hover:bg-white/10 transition text-ink-200 hover:text-white"
              >{p.label}</button>
            ))}
            <Divider />
            <ToolBtn onClick={onFront} title="Bring to front"><ChevronUp size={12} /></ToolBtn>
            <ToolBtn onClick={onBack} title="Send to back"><ChevronDown size={12} /></ToolBtn>
            <Divider />
            <ToolBtn onClick={onDuplicate} title="Duplicate (⌘D)"><Copy size={12} /></ToolBtn>
            {item.rotation ? (
              <ToolBtn onClick={() => onUpdate({ rotation: 0 })} title="Reset rotation">
                <RotateCcw size={12} />
              </ToolBtn>
            ) : null}
          </>
        )}
        <ToolBtn
          onClick={onToggleLock}
          active={locked}
          title={locked ? 'Unlock' : 'Lock'}
        >
          {locked ? <Lock size={12} /> : <Unlock size={12} />}
        </ToolBtn>
        <Divider />
        <ToolBtn onClick={onRemove} title="Delete" danger><Trash2 size={12} /></ToolBtn>
      </div>

      {item.type === 'text' && !locked && (
        <div className="px-1 py-1 border-t border-white/[0.06]">
          <TextStyleEditor
            value={item.textStyle}
            onChange={(next) => onUpdate({ textStyle: next })}
            avoidId={item.id}
          />
        </div>
      )}

      {item.cutout && !locked && (
        <div className="px-2 pt-1 border-t border-white/[0.06] flex items-center gap-1.5">
          <Sparkles size={10} className="text-accent-400" />
          <span className="text-[10px] text-ink-400">Cutout · floats with soft shadow</span>
        </div>
      )}
    </motion.div>
  );
}

function ToolBtn({
  children, onClick, title, active, danger,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title?: string;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        'p-1.5 rounded-lg transition',
        active
          ? 'bg-accent-500/25 text-accent-100'
          : danger
          ? 'text-ink-300 hover:bg-rose-500/15 hover:text-rose-300'
          : 'text-ink-300 hover:bg-white/10 hover:text-white',
      )}
    >
      {children}
    </button>
  );
}

function Divider() { return <span className="w-px h-4 bg-white/10 mx-0.5" />; }

function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)); }
