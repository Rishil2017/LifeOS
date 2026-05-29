import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bold, Italic, AlignLeft, AlignCenter, AlignRight, Type, Palette, X } from 'lucide-react';
import type { TextAlign, TextBackground, TextFontFamily, TextStyle } from '@/types';
import { cn } from '@/lib/utils';

const FONTS: { id: TextFontFamily; label: string; css: string }[] = [
  { id: 'serif',   label: 'Serif',   css: '"Instrument Serif", ui-serif, serif' },
  { id: 'sans',    label: 'Sans',    css: 'Inter, system-ui, sans-serif' },
  { id: 'display', label: 'Display', css: '"Instrument Serif", Georgia, serif' },
  { id: 'mono',    label: 'Mono',    css: 'ui-monospace, "JetBrains Mono", monospace' },
];

export function fontCss(family?: TextFontFamily) {
  return FONTS.find((f) => f.id === (family ?? 'serif'))!.css;
}

export function TextStyleEditor({
  value,
  onChange,
}: {
  value: TextStyle | undefined;
  onChange: (next: TextStyle) => void;
}) {
  const s = value ?? {};
  const align: TextAlign = s.align ?? 'center';
  const bg: TextBackground = s.bg ?? 'glass';
  const [colorOpen, setColorOpen] = useState(false);
  const [bgOpen, setBgOpen] = useState(false);

  function patch(p: Partial<TextStyle>) { onChange({ ...s, ...p }); }

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {/* Font family */}
      <FontDropdown current={s.fontFamily ?? 'serif'} onPick={(f) => patch({ fontFamily: f })} />

      <Divider />

      {/* Bold / Italic */}
      <Btn active={!!s.bold}   onClick={() => patch({ bold: !s.bold })}     title="Bold"><Bold size={12} /></Btn>
      <Btn active={!!s.italic} onClick={() => patch({ italic: !s.italic })} title="Italic"><Italic size={12} /></Btn>

      <Divider />

      {/* Alignment */}
      <Btn active={align === 'left'}   onClick={() => patch({ align: 'left' })}   title="Align left"><AlignLeft size={12} /></Btn>
      <Btn active={align === 'center'} onClick={() => patch({ align: 'center' })} title="Align center"><AlignCenter size={12} /></Btn>
      <Btn active={align === 'right'}  onClick={() => patch({ align: 'right' })}  title="Align right"><AlignRight size={12} /></Btn>

      <Divider />

      {/* Color */}
      <div className="relative">
        <button
          onClick={() => { setColorOpen((v) => !v); setBgOpen(false); }}
          className="p-1.5 rounded-md hover:bg-white/10 transition flex items-center gap-1"
          title="Text color"
        >
          <span className="size-3 rounded-sm border border-white/20" style={{ background: s.color ?? '#ffffff' }} />
        </button>
        <ColorPopup
          open={colorOpen}
          value={s.color ?? '#ffffff'}
          onChange={(c) => patch({ color: c })}
          onClose={() => setColorOpen(false)}
        />
      </div>

      <Divider />

      {/* Background */}
      <div className="relative">
        <button
          onClick={() => { setBgOpen((v) => !v); setColorOpen(false); }}
          className="p-1.5 rounded-md hover:bg-white/10 transition flex items-center gap-1"
          title="Card background"
        >
          <Palette size={12} className="text-ink-300" />
          <span className="text-[10px] uppercase tracking-wider text-ink-300">{bg}</span>
        </button>
        <BgPopup
          open={bgOpen}
          bg={bg}
          bgColor={s.bgColor ?? '#9234ea'}
          onPick={(p) => patch(p)}
          onClose={() => setBgOpen(false)}
        />
      </div>
    </div>
  );
}

function Btn({ active, onClick, children, title }: { active?: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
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

function FontDropdown({ current, onPick }: { current: TextFontFamily; onPick: (f: TextFontFamily) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        className="px-2 py-1 rounded-md hover:bg-white/10 transition flex items-center gap-1 text-[11px] text-ink-200"
        title="Font"
      >
        <Type size={11} />
        <span>{FONTS.find((f) => f.id === current)!.label}</span>
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-[80]" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute top-full mt-1 left-0 z-[81] glass-strong rounded-lg p-1 border border-white/10 shadow-panel w-[140px]"
            >
              {FONTS.map((f) => (
                <button
                  key={f.id}
                  onClick={(e) => { e.stopPropagation(); onPick(f.id); setOpen(false); }}
                  className={cn(
                    'w-full text-left px-2.5 py-1.5 rounded-md text-sm hover:bg-white/[0.04]',
                    current === f.id && 'bg-white/[0.04] text-accent-200',
                  )}
                  style={{ fontFamily: f.css }}
                >
                  {f.label}
                </button>
              ))}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

const TEXT_COLORS = ['#ffffff', '#a855f7', '#3b82f6', '#10b981', '#f43f5e', '#f59e0b', '#06b6d4', '#ec4899', '#18181b'];

function ColorPopup({ open, value, onChange, onClose }: { open: boolean; value: string; onChange: (c: string) => void; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[80]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute top-full mt-1 left-0 z-[81] glass-strong rounded-lg p-2 border border-white/10 shadow-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="grid grid-cols-5 gap-1.5 mb-2">
              {TEXT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onChange(c)}
                  className={cn(
                    'size-6 rounded-md border-2 transition',
                    value === c ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100',
                  )}
                  style={{ background: c }}
                />
              ))}
            </div>
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="w-full h-6 rounded cursor-pointer"
            />
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function BgPopup({
  open, bg, bgColor, onPick, onClose,
}: {
  open: boolean;
  bg: TextBackground;
  bgColor: string;
  onPick: (p: Partial<TextStyle>) => void;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[80]" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="absolute top-full mt-1 right-0 z-[81] glass-strong rounded-lg p-2 border border-white/10 shadow-panel w-[200px]"
            onClick={(e) => e.stopPropagation()}
          >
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
              <div>
                <div className="text-[10px] uppercase tracking-wider text-ink-400 px-1 mb-1.5">Color</div>
                <div className="grid grid-cols-5 gap-1.5 mb-2">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => onPick({ bgColor: c })}
                      className={cn(
                        'size-6 rounded-md border-2 transition',
                        bgColor === c ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100',
                      )}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => onPick({ bgColor: e.target.value })}
                  className="w-full h-6 rounded cursor-pointer"
                />
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
