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
import type { TextStyle, VisionItem } from '@/types';
import { AddContentMenu, type AddContentChoice } from './AddContentMenu';
import { fontCss, TextStyleEditor } from './TextStyleEditor';

/**
 * Canvas-style Vision Board.
 *
 * Three content types: regular image · cutout (BG-removed) image · text card.
 * All items support drag, free resize via 4 corner handles, rotation via the
 * top handle, layering (front/back), duplicate, and lock. Cutout images
 * render without a rectangular container so they feel physically placed.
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

  // Sort items by zIndex (default 0). Stable order by addedAt as tiebreaker.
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
      alert('Could not remove background. Try a clearer image with a defined subject.');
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

  // ---- Toolbar actions ----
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

  // Esc + Delete keyboard handlers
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

      {/* Hidden file inputs */}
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

      {/* Text input inline */}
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

          {/* Floating selection toolbar */}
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

          {/* Background-removal progress overlay */}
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
            Click to select · drag to move · corners to resize · top handle to rotate · double-click to focus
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
                  className="text-center tracking-tight text-ink-100 leading-tight"
                  style={{
                    fontSize: 'clamp(40px, 10vw, 120px)',
                    fontFamily: fontCss(focusItem.textStyle?.fontFamily),
                    color: focusItem.textStyle?.color ?? '#ffffff',
                    fontWeight: focusItem.textStyle?.bold ? 700 : 400,
                    fontStyle: focusItem.textStyle?.italic ? 'italic' : 'normal',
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
// VisionItemBox — single draggable / resizable / rotatable item
// =============================================================================

type Corner = 'tl' | 'tr' | 'bl' | 'br';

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

  return (
    <motion.div
      data-vision-item={item.id}
      drag={!resizing && !rotating && !locked}
      dragMomentum={false}
      dragElastic={0}
      dragConstraints={boardRef}
      onDragStart={() => { setDragging(true); onSelect(); }}
      onDragEnd={handleDragEnd}
      onPointerDown={(e) => { e.stopPropagation(); onSelect(); }}
      onDoubleClick={(e) => { e.stopPropagation(); onFocus(); }}
      whileHover={!selected && !dragging && !locked ? { scale: 1.015 } : undefined}
      transition={{ type: 'spring', damping: 30, stiffness: 350 }}
      className={cn(
        'absolute group',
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
      }}
    >
      {/* Content */}
      {item.type === 'image' && item.url && item.cutout ? (
        // Cutout: no box, no border. Soft, deep drop-shadow so it feels placed.
        <img
          src={item.url}
          alt=""
          className="object-contain w-full h-full pointer-events-none select-none"
          draggable={false}
          style={{
            filter: selected
              ? 'drop-shadow(0 18px 30px rgba(0,0,0,0.55)) drop-shadow(0 0 0 rgba(168,85,247,0.0))'
              : 'drop-shadow(0 14px 24px rgba(0,0,0,0.5)) drop-shadow(0 6px 8px rgba(0,0,0,0.35))',
          }}
        />
      ) : item.type === 'image' && item.url ? (
        <div
          className={cn(
            'relative w-full h-full rounded-xl overflow-hidden bg-ink-900 shadow-panel border',
            selected ? 'border-accent-500/80 ring-2 ring-accent-500/30' : 'border-white/10',
          )}
        >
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
            txtBg !== 'none' && 'shadow-panel border',
            selected
              ? 'border-accent-500/80 ring-2 ring-accent-500/30'
              : txtBg !== 'none' ? 'border-white/10' : 'border-transparent',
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
              className="tracking-tight leading-tight"
              style={{
                fontFamily: fontCss(txt.fontFamily),
                fontWeight: txt.bold ? 700 : 400,
                fontStyle: txt.italic ? 'italic' : 'normal',
                color: txt.color ?? '#ffffff',
                textAlign: txt.align ?? 'center',
                fontSize: 'clamp(11px, 2.6vw, 28px)',
              }}
            >
              {item.text}
            </div>
          </div>
        </div>
      ) : null}

      {/* Selection chrome (only when selected and not locked) */}
      {selected && !locked && !dragging && (
        <>
          {/* Rotation handle — sits above the item */}
          <RotationHandle item={item} onUpdate={onUpdate} setRotating={setRotating} />

          {/* 4 resize handles */}
          <ResizeHandle corner="tl" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="tr" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="bl" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
          <ResizeHandle corner="br" item={item} boardRef={boardRef} onUpdate={onUpdate} setResizing={setResizing} />
        </>
      )}

      {/* Locked badge */}
      {locked && selected && (
        <div className="absolute -top-2.5 -left-2.5 size-6 grid place-items-center rounded-full bg-ink-950 border border-white/20 shadow-soft">
          <Lock size={11} className="text-accent-300" />
        </div>
      )}

      {/* Hover quick-remove */}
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
  corner, item, boardRef, onUpdate, setResizing,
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
    const right = start.x + start.w;
    const bottom = start.y + start.h;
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
// RotationHandle — drag to rotate around the item's center
// =============================================================================

function RotationHandle({
  item, onUpdate, setRotating,
}: {
  item: VisionItem;
  onUpdate: (patch: Partial<VisionItem>) => void;
  setRotating: (b: boolean) => void;
}) {
  const startRef = useRef<{ angle: number; cx: number; cy: number; original: number } | null>(null);

  const onMove = useCallback((e: PointerEvent) => {
    const s = startRef.current;
    if (!s) return;
    const currentAngle = Math.atan2(e.clientY - s.cy, e.clientX - s.cx) * (180 / Math.PI);
    const delta = currentAngle - s.angle;
    let rot = (s.original + delta) % 360;
    if (rot < 0) rot += 360;
    onUpdate({ rotation: rot });
  }, [onUpdate]);

  const onUp = useCallback(() => {
    startRef.current = null;
    setRotating(false);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }, [onMove, setRotating]);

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
      className="absolute left-1/2 -top-7 -translate-x-1/2 size-4 rounded-full bg-accent-500 border-2 border-white shadow-soft cursor-grab active:cursor-grabbing z-10"
      style={{ touchAction: 'none' }}
      title="Drag to rotate"
    >
      {/* Stem line */}
      <span className="absolute left-1/2 top-full -translate-x-1/2 h-3.5 w-px bg-accent-500" />
    </span>
  );
}

// =============================================================================
// SelectionToolbar — floats above the selected item with size + actions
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
  const top = Math.max(0, item.y - 9);
  const left = clamp(item.x + item.w / 2, 18, 82);
  const locked = !!item.locked;

  function applyPreset(p: { w: number; h: number }) {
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
      className="absolute z-[70] -translate-x-1/2 flex flex-col gap-1.5 p-1.5 rounded-xl
                 glass-strong shadow-panel border border-white/10
                 max-w-[calc(100%-1rem)]"
      style={{ top: `${top}%`, left: `${left}%` }}
    >
      {/* Row 1 — universal controls */}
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

      {/* Row 2 — text styling (only for text items, when unlocked) */}
      {item.type === 'text' && !locked && (
        <div className="px-1 py-1 border-t border-white/[0.06]">
          <TextStyleEditor
            value={item.textStyle}
            onChange={(next) => onUpdate({ textStyle: next })}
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
