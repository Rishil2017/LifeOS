import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight,
  Type, Palette, ChevronDown, Sparkles, MoveHorizontal, CaseUpper, Sun,
} from 'lucide-react';
import type { TextAlign, TextBackground, TextFontFamily, TextStyle } from '@/types';
import { cn } from '@/lib/utils';

// ---- Font catalog -----------------------------------------------------------

interface FontDef {
  id: TextFontFamily;
  label: string;
  css: string;
  weight: number;
  category: 'Classic Serif' | 'Modern Sans' | 'Display & Bold' | 'Handwritten' | 'Monospace';
}

const FONTS: FontDef[] = [
  // Classic Serif
  { id: 'serif',     label: 'Instrument',  css: '"Instrument Serif", ui-serif, serif',     weight: 400, category: 'Classic Serif' },
  { id: 'playfair',  label: 'Playfair',    css: '"Playfair Display", Georgia, serif',      weight: 400, category: 'Classic Serif' },
  { id: 'dmSerif',   label: 'DM Serif',    css: '"DM Serif Display", Georgia, serif',      weight: 400, category: 'Classic Serif' },
  { id: 'cormorant', label: 'Cormorant',   css: '"Cormorant Garamond", Garamond, serif',   weight: 400, category: 'Classic Serif' },
  { id: 'crimson',   label: 'Crimson',     css: '"Crimson Pro", Georgia, serif',           weight: 400, category: 'Classic Serif' },
  { id: 'lora',      label: 'Lora',        css: 'Lora, Georgia, serif',                    weight: 400, category: 'Classic Serif' },
  // Modern Sans
  { id: 'sans',         label: 'Inter',         css: 'Inter, system-ui, sans-serif',                   weight: 400, category: 'Modern Sans' },
  { id: 'spaceGrotesk', label: 'Space Grotesk', css: '"Space Grotesk", system-ui, sans-serif',         weight: 400, category: 'Modern Sans' },
  { id: 'manrope',      label: 'Manrope',       css: 'Manrope, system-ui, sans-serif',                 weight: 400, category: 'Modern Sans' },
  { id: 'outfit',       label: 'Outfit',        css: 'Outfit, system-ui, sans-serif',                  weight: 400, category: 'Modern Sans' },
  // Display & Bold
  { id: 'bebas',        label: 'Bebas Neue',    css: '"Bebas Neue", Impact, sans-serif',               weight: 400, category: 'Display & Bold' },
  { id: 'anton',        label: 'Anton',         css: 'Anton, Impact, sans-serif',                      weight: 400, category: 'Display & Bold' },
  { id: 'archivoBlack', label: 'Archivo Black', css: '"Archivo Black", Impact, sans-serif',            weight: 400, category: 'Display & Bold' },
  // Handwritten
  { id: 'caveat',  label: 'Caveat',  css: 'Caveat, cursive',          weight: 400, category: 'Handwritten' },
  { id: 'dancing', label: 'Dancing', css: '"Dancing Script", cursive', weight: 400, category: 'Handwritten' },
  { id: 'allura',  label: 'Allura',  css: 'Allura, cursive',           weight: 400, category: 'Handwritten' },
  // Monospace
  { id: 'jetbrains', label: 'JetBrains', css: '"JetBrains Mono", ui-monospace, monospace', weight: 400, category: 'Monospace' },
  { id: 'spaceMono', label: 'Space Mono', css: '"Space Mono", ui-monospace, monospace',     weight: 400, category: 'Monospace' },
];

export function fontCss(family?: TextFontFamily): string {
  return (FONTS.find((f) => f.id === (family ?? 'serif')) ?? FONTS[0]).css;
}

// =============================================================================
// Floating popup helper — portals to <body>, fixed-positioned, OPAQUE, and
// **avoidance-aware**: it scores a list of candidate positions (above the
// toolbar, below the toolbar, beside the subject, etc.) and picks the first
// one that (a) stays inside the viewport and (b) doesn't overlap the subject
// being edited. That eliminates the "popup landing on top of my CEO text"
// problem entirely — the popup hops out of the way instead.
// =============================================================================

function FloatingPopup({
  open, anchorRef, avoidId, onClose, width = 240, estimatedHeight = 280, children,
}: {
  open: boolean;
  anchorRef: React.RefObject<HTMLElement>;
  /** data-vision-item id of the element the popup must NOT overlap. */
  avoidId?: string;
  onClose: () => void;
  width?: number;
  /** Used for first-frame collision math before the popup measures itself. */
  estimatedHeight?: number;
  children: React.ReactNode;
}) {
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const ref = useRef<HTMLDivElement | null>(null);

  const place = useCallback(() => {
    if (!anchorRef.current) return;
    const a = anchorRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const PAD = 12;
    const GAP = 8;

    const popupH = ref.current?.offsetHeight || estimatedHeight;
    const popupW = width;

    let avoid: DOMRect | null = null;
    if (avoidId) {
      const el = document.querySelector(`[data-vision-item="${avoidId}"]`) as HTMLElement | null;
      if (el) avoid = el.getBoundingClientRect();
    }

    function fits(top: number, left: number): boolean {
      if (top < PAD || top + popupH > vh - PAD) return false;
      if (left < PAD || left + popupW > vw - PAD) return false;
      if (avoid) {
        const overlaps = !(
          left + popupW <= avoid.left ||
          left >= avoid.right ||
          top + popupH <= avoid.top ||
          top >= avoid.bottom
        );
        if (overlaps) return false;
      }
      return true;
    }

    const anchorCenterX = a.left + a.width / 2;
    // Candidate slots in priority order. The first 4 hug the anchor (the
    // button the user just clicked); the next 4 hug the subject edges so we
    // can flee further if the anchor-anchored slots collide.
    const candidates: Array<{ top: number; left: number; tag: string }> = [
      // 1. Below anchor (Figma-style default)
      { top: a.bottom + GAP,         left: anchorCenterX - popupW / 2, tag: 'below-anchor' },
      // 2. Above anchor
      { top: a.top - popupH - GAP,   left: anchorCenterX - popupW / 2, tag: 'above-anchor' },
    ];
    if (avoid) {
      candidates.push(
        // 3. Right of subject
        { top: Math.max(PAD, avoid.top), left: avoid.right + GAP,             tag: 'right-of-subject' },
        // 4. Left of subject
        { top: Math.max(PAD, avoid.top), left: avoid.left - popupW - GAP,     tag: 'left-of-subject' },
        // 5. Below subject
        { top: avoid.bottom + GAP,       left: anchorCenterX - popupW / 2,    tag: 'below-subject' },
        // 6. Above subject (above toolbar)
        { top: avoid.top - popupH - GAP, left: anchorCenterX - popupW / 2,    tag: 'above-subject' },
      );
    }

    for (const c of candidates) {
      const left = Math.max(PAD, Math.min(vw - popupW - PAD, c.left));
      const top  = Math.max(PAD, Math.min(vh - popupH - PAD, c.top));
      if (fits(top, left)) {
        setCoords({ top, left });
        return;
      }
    }

    // Last-resort fallback — pin to top-right corner so it's at least visible.
    setCoords({ top: PAD, left: Math.max(PAD, vw - popupW - PAD) });
  }, [anchorRef, avoidId, estimatedHeight, width]);

  useLayoutEffect(() => {
    if (!open) return;
    // Initial place using estimated height.
    place();
    // Re-place after the popup has actually mounted and measured itself —
    // catches cases where the real height is much larger or smaller than the
    // estimate (e.g. font picker with categories vs. compact size popup).
    const id = requestAnimationFrame(() => place());
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    function onDocDown(e: MouseEvent) {
      if (ref.current?.contains(e.target as Node)) return;
      if (anchorRef.current?.contains(e.target as Node)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('mousedown', onDocDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, anchorRef, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && coords && (
        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: -4, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
          // Fully opaque background so the subject can't bleed through visually
          // even when the popup happens to overlap.
          className="rounded-xl border border-white/12 shadow-panel p-2"
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            width: width,
            // 2147483646 is just below the max safe int — guarantees nothing
            // in the page (modals, tooltips, fullscreen overlays) can sit
            // above us.
            zIndex: 2147483646,
            background: 'rgb(14 14 21)',
            backdropFilter: 'blur(40px)',
            WebkitBackdropFilter: 'blur(40px)',
          }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

// =============================================================================
// TextStyleEditor — the second row of the SelectionToolbar for text items
// =============================================================================

export function TextStyleEditor({
  value, onChange, avoidId,
}: {
  value: TextStyle | undefined;
  onChange: (next: TextStyle) => void;
  /** data-vision-item id that popups should not overlap (the selected item). */
  avoidId?: string;
}) {
  const s = value ?? {};
  const align: TextAlign = s.align ?? 'center';
  const bg: TextBackground = s.bg ?? 'glass';

  function patch(p: Partial<TextStyle>) { onChange({ ...s, ...p }); }

  // Anchors + open flags for each popup
  const fontBtn  = useRef<HTMLButtonElement | null>(null);
  const colorBtn = useRef<HTMLButtonElement | null>(null);
  const bgBtn    = useRef<HTMLButtonElement | null>(null);
  const sizeBtn  = useRef<HTMLButtonElement | null>(null);
  const trackBtn = useRef<HTMLButtonElement | null>(null);
  const [fontOpen, setFontOpen]   = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [bgOpen, setBgOpen]       = useState(false);
  const [sizeOpen, setSizeOpen]   = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);

  function closeAll() { setFontOpen(false); setColorOpen(false); setBgOpen(false); setSizeOpen(false); setTrackOpen(false); }
  const currentFont = FONTS.find((f) => f.id === (s.fontFamily ?? 'serif')) ?? FONTS[0];

  return (
    <div className="flex items-center gap-0.5 flex-wrap">
      {/* Font family */}
      <button
        ref={fontBtn}
        onClick={(e) => { e.stopPropagation(); closeAll(); setFontOpen((v) => !v); }}
        className="px-2 py-1 rounded-md hover:bg-white/10 transition flex items-center gap-1.5 text-[11px] text-ink-200 min-w-[90px]"
        title="Font"
      >
        <Type size={11} />
        <span className="truncate" style={{ fontFamily: currentFont.css }}>{currentFont.label}</span>
        <ChevronDown size={9} className="opacity-60 ml-auto" />
      </button>
      <FontPicker
        open={fontOpen}
        anchor={fontBtn}
        avoidId={avoidId}
        currentId={s.fontFamily ?? 'serif'}
        onPick={(f) => { patch({ fontFamily: f }); setFontOpen(false); }}
        onClose={() => setFontOpen(false)}
      />

      <Divider />

      <ToggleBtn active={!!s.bold} onClick={() => patch({ bold: !s.bold })} title="Bold"><Bold size={12} /></ToggleBtn>
      <ToggleBtn active={!!s.italic} onClick={() => patch({ italic: !s.italic })} title="Italic"><Italic size={12} /></ToggleBtn>
      <ToggleBtn active={!!s.underline} onClick={() => patch({ underline: !s.underline })} title="Underline"><Underline size={12} /></ToggleBtn>
      <ToggleBtn active={!!s.uppercase} onClick={() => patch({ uppercase: !s.uppercase })} title="Uppercase"><CaseUpper size={12} /></ToggleBtn>

      <Divider />

      <ToggleBtn active={align === 'left'}   onClick={() => patch({ align: 'left' })}   title="Align left"><AlignLeft size={12} /></ToggleBtn>
      <ToggleBtn active={align === 'center'} onClick={() => patch({ align: 'center' })} title="Align center"><AlignCenter size={12} /></ToggleBtn>
      <ToggleBtn active={align === 'right'}  onClick={() => patch({ align: 'right' })}  title="Align right"><AlignRight size={12} /></ToggleBtn>

      <Divider />

      {/* Color */}
      <button
        ref={colorBtn}
        onClick={(e) => { e.stopPropagation(); closeAll(); setColorOpen((v) => !v); }}
        className="p-1.5 rounded-md hover:bg-white/10 transition flex items-center gap-1"
        title="Text color"
      >
        <span className="size-3.5 rounded-sm border border-white/20" style={{ background: s.color ?? '#ffffff' }} />
      </button>
      <ColorPopup
        open={colorOpen}
        anchor={colorBtn}
        avoidId={avoidId}
        value={s.color ?? '#ffffff'}
        onChange={(c) => patch({ color: c })}
        onClose={() => setColorOpen(false)}
      />

      {/* Background */}
      <button
        ref={bgBtn}
        onClick={(e) => { e.stopPropagation(); closeAll(); setBgOpen((v) => !v); }}
        className="p-1.5 rounded-md hover:bg-white/10 transition flex items-center gap-1.5"
        title="Card background"
      >
        <Palette size={12} className="text-ink-300" />
        <span className="text-[10px] uppercase tracking-wider text-ink-300">{bg}</span>
      </button>
      <BgPopup
        open={bgOpen}
        anchor={bgBtn}
        avoidId={avoidId}
        bg={bg}
        bgColor={s.bgColor ?? '#9234ea'}
        onPick={(p) => patch(p)}
        onClose={() => setBgOpen(false)}
      />

      <Divider />

      {/* Font size */}
      <button
        ref={sizeBtn}
        onClick={(e) => { e.stopPropagation(); closeAll(); setSizeOpen((v) => !v); }}
        className="px-2 py-1 rounded-md hover:bg-white/10 transition flex items-center gap-1 text-[11px] text-ink-200 tabular-nums"
        title="Font size"
      >
        <span className="text-[10px] text-ink-400">A</span>
        <span>{Math.round((s.fontScale ?? 1) * 100)}%</span>
      </button>
      <FloatingPopup open={sizeOpen} anchorRef={sizeBtn} avoidId={avoidId} onClose={() => setSizeOpen(false)} width={220} estimatedHeight={120}>
        <SliderRow
          label="Size"
          value={s.fontScale ?? 1}
          min={0.5} max={2.5} step={0.05}
          format={(v) => `${Math.round(v * 100)}%`}
          onChange={(v) => patch({ fontScale: v })}
        />
        <div className="flex gap-1 mt-2">
          {[0.7, 1.0, 1.4, 2.0].map((v) => (
            <button key={v}
              onClick={() => patch({ fontScale: v })}
              className={cn(
                'flex-1 px-2 py-1 rounded-md text-[10px] font-medium transition',
                Math.abs((s.fontScale ?? 1) - v) < 0.01
                  ? 'bg-accent-500/25 text-accent-100'
                  : 'bg-white/5 text-ink-300 hover:bg-white/10',
              )}
            >{Math.round(v * 100)}%</button>
          ))}
        </div>
      </FloatingPopup>

      {/* Letter spacing */}
      <button
        ref={trackBtn}
        onClick={(e) => { e.stopPropagation(); closeAll(); setTrackOpen((v) => !v); }}
        className="p-1.5 rounded-md hover:bg-white/10 transition"
        title="Letter spacing"
      >
        <MoveHorizontal size={12} className="text-ink-300" />
      </button>
      <FloatingPopup open={trackOpen} anchorRef={trackBtn} avoidId={avoidId} onClose={() => setTrackOpen(false)} width={240} estimatedHeight={120}>
        <SliderRow
          label="Tracking"
          value={s.letterSpacing ?? 0}
          min={-0.05} max={0.35} step={0.01}
          format={(v) => `${v.toFixed(2)} em`}
          onChange={(v) => patch({ letterSpacing: v })}
        />
        <div className="flex gap-1 mt-2">
          {[-0.02, 0, 0.05, 0.15].map((v) => (
            <button key={v}
              onClick={() => patch({ letterSpacing: v })}
              className={cn(
                'flex-1 px-2 py-1 rounded-md text-[10px] font-medium transition',
                Math.abs((s.letterSpacing ?? 0) - v) < 0.005
                  ? 'bg-accent-500/25 text-accent-100'
                  : 'bg-white/5 text-ink-300 hover:bg-white/10',
              )}
            >{v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)}</button>
          ))}
        </div>
      </FloatingPopup>

      {/* Shadow */}
      <ToggleBtn active={!!s.shadow} onClick={() => patch({ shadow: !s.shadow })} title="Soft shadow"><Sun size={12} /></ToggleBtn>
    </div>
  );
}

// ---- Subviews ---------------------------------------------------------------

function ToggleBtn({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cn(
        'p-1.5 rounded-md transition',
        active ? 'bg-accent-500/25 text-accent-100' : 'text-ink-300 hover:text-white hover:bg-white/10',
      )}
      title={title}
    >
      {children}
    </button>
  );
}

function Divider() { return <span className="w-px h-4 bg-white/10 mx-0.5" />; }

function SliderRow({
  label, value, min, max, step, onChange, format,
}: {
  label: string;
  value: number;
  min: number; max: number; step: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
}) {
  return (
    <div className="px-1">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-ink-400 mb-1">
        <span>{label}</span>
        <span className="tabular-nums text-ink-200">{format ? format(value) : value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
      />
    </div>
  );
}

// ---- Font picker -----------------------------------------------------------

function FontPicker({
  open, anchor, avoidId, currentId, onPick, onClose,
}: {
  open: boolean;
  anchor: React.RefObject<HTMLElement>;
  avoidId?: string;
  currentId: TextFontFamily;
  onPick: (id: TextFontFamily) => void;
  onClose: () => void;
}) {
  const categories = useRef(
    FONTS.reduce<Record<string, FontDef[]>>((acc, f) => {
      (acc[f.category] = acc[f.category] || []).push(f);
      return acc;
    }, {}),
  ).current;

  return (
    <FloatingPopup open={open} anchorRef={anchor} avoidId={avoidId} onClose={onClose} width={260} estimatedHeight={360}>
      <div className="max-h-[340px] overflow-y-auto pr-1">
        {Object.entries(categories).map(([cat, fonts]) => (
          <div key={cat} className="mb-2 last:mb-0">
            <div className="px-2 pt-1.5 pb-1 text-[9px] uppercase tracking-[0.18em] text-ink-400">
              {cat}
            </div>
            {fonts.map((f) => (
              <button
                key={f.id}
                onClick={() => onPick(f.id)}
                className={cn(
                  'w-full text-left px-2.5 py-1.5 rounded-md transition flex items-center justify-between gap-2',
                  currentId === f.id ? 'bg-white/[0.06] text-accent-200' : 'hover:bg-white/[0.04] text-ink-100',
                )}
              >
                <span className="text-[11px] text-ink-400 shrink-0 w-[80px] truncate">{f.label}</span>
                <span className="text-[15px] truncate" style={{ fontFamily: f.css }}>Aa Bb 1</span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </FloatingPopup>
  );
}

// ---- Color picker -----------------------------------------------------------

const TEXT_COLORS = [
  '#ffffff', '#f5f5f4', '#e7e5e4',
  '#18181b', '#27272a', '#52525b',
  '#a855f7', '#ec4899', '#f43f5e',
  '#3b82f6', '#06b6d4', '#10b981',
  '#84cc16', '#facc15', '#f59e0b',
  '#f97316', '#dc2626', '#a16207',
];

function ColorPopup({
  open, anchor, avoidId, value, onChange, onClose,
}: {
  open: boolean;
  anchor: React.RefObject<HTMLElement>;
  avoidId?: string;
  value: string;
  onChange: (c: string) => void;
  onClose: () => void;
}) {
  return (
    <FloatingPopup open={open} anchorRef={anchor} avoidId={avoidId} onClose={onClose} width={232} estimatedHeight={220}>
      <div className="text-[10px] uppercase tracking-wider text-ink-400 px-1 mb-2">Text color</div>
      <div className="grid grid-cols-6 gap-1.5 mb-2">
        {TEXT_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => onChange(c)}
            className={cn(
              'size-7 rounded-md border-2 transition shadow-soft',
              value.toLowerCase() === c.toLowerCase() ? 'border-white scale-110' : 'border-transparent opacity-90 hover:opacity-100 hover:scale-105',
            )}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2 px-1 pt-1 border-t border-white/[0.06]">
        <span className="text-[10px] uppercase tracking-wider text-ink-400">Custom</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 h-7 rounded cursor-pointer bg-transparent"
        />
        <span className="text-[10px] tabular-nums text-ink-300 font-mono">{value.toUpperCase()}</span>
      </div>
    </FloatingPopup>
  );
}

// ---- BG picker --------------------------------------------------------------

const BG_COLORS = [
  '#9234ea', '#ec4899', '#f43f5e',
  '#3b82f6', '#06b6d4', '#10b981',
  '#facc15', '#f97316', '#18181b',
];

function BgPopup({
  open, anchor, avoidId, bg, bgColor, onPick, onClose,
}: {
  open: boolean;
  anchor: React.RefObject<HTMLElement>;
  avoidId?: string;
  bg: TextBackground;
  bgColor: string;
  onPick: (p: Partial<TextStyle>) => void;
  onClose: () => void;
}) {
  return (
    <FloatingPopup open={open} anchorRef={anchor} avoidId={avoidId} onClose={onClose} width={240} estimatedHeight={bg === 'solid' ? 280 : 140}>
      <div className="text-[10px] uppercase tracking-wider text-ink-400 px-1 mb-1.5">Card style</div>
      <div className="flex gap-1 mb-2">
        {(['none', 'glass', 'solid'] as TextBackground[]).map((opt) => (
          <button
            key={opt}
            onClick={() => onPick({ bg: opt })}
            className={cn(
              'flex-1 px-2 py-1.5 rounded-md text-[11px] font-medium capitalize transition',
              bg === opt ? 'bg-accent-500/25 text-accent-100' : 'bg-white/5 text-ink-200 hover:bg-white/10',
            )}
          >
            {opt}
          </button>
        ))}
      </div>
      {bg === 'solid' && (
        <>
          <div className="text-[10px] uppercase tracking-wider text-ink-400 px-1 mb-1.5">Color</div>
          <div className="grid grid-cols-5 gap-1.5 mb-2">
            {BG_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => onPick({ bgColor: c })}
                className={cn(
                  'size-7 rounded-md border-2 transition shadow-soft',
                  bgColor.toLowerCase() === c.toLowerCase() ? 'border-white scale-110' : 'border-transparent opacity-90 hover:opacity-100 hover:scale-105',
                )}
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 px-1 pt-1 border-t border-white/[0.06]">
            <span className="text-[10px] uppercase tracking-wider text-ink-400">Custom</span>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => onPick({ bgColor: e.target.value })}
              className="flex-1 h-7 rounded cursor-pointer bg-transparent"
            />
          </div>
        </>
      )}
      {bg === 'glass' && (
        <div className="px-1 pt-1 border-t border-white/[0.06] flex items-center gap-1.5">
          <Sparkles size={10} className="text-accent-400" />
          <span className="text-[10px] text-ink-400">Frosted, blurs whatever sits behind it.</span>
        </div>
      )}
    </FloatingPopup>
  );
}
