import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Palette, ImageIcon, Upload, Loader2, Check } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl, cn } from '@/lib/utils';
import { WALLPAPER_PRESETS } from '@/lib/wallpapers';
import {
  generateGradientPalette, generateSolidPalette, isValidHex,
} from '@/lib/colorMath';

type Section = 'accent' | 'wallpaper';

export function PersonalizeModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { prefs, setCustomAccent, setWallpaper } = useDayStore();

  const [section, setSection] = useState<Section>('accent');

  // ---- Accent draft state ----
  const initial = prefs.customAccent ?? { mode: 'solid' as const, color1: '#a855f7' };
  const [mode, setMode] = useState<'solid' | 'gradient'>(initial.mode);
  const [color1, setColor1] = useState(initial.color1);
  const [color2, setColor2] = useState(initial.color2 ?? '#ec4899');

  useEffect(() => {
    if (open) {
      // Reset drafts to current prefs each time the modal opens.
      const cur = prefs.customAccent ?? { mode: 'solid' as const, color1: '#a855f7' };
      setMode(cur.mode);
      setColor1(cur.color1);
      setColor2(cur.color2 ?? '#ec4899');
    }
  }, [open, prefs.customAccent]);

  function applyAccent() {
    if (!isValidHex(color1)) return;
    if (mode === 'gradient' && !isValidHex(color2)) return;
    setCustomAccent({ mode, color1, color2: mode === 'gradient' ? color2 : undefined });
  }

  // Live preview palette for the modal swatches (does NOT mutate the app).
  const previewPalette = isValidHex(color1)
    ? mode === 'gradient' && isValidHex(color2)
      ? generateGradientPalette(color1, color2)
      : generateSolidPalette(color1)
    : null;

  // ---- Wallpaper draft state ----
  const wp = prefs.wallpaper ?? { type: 'default' as const, dim: 35, blur: 0 };
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function onCustomImage(file: File) {
    setUploading(true);
    const url = (await storage.uploadMedia(file)) ?? (await fileToDataUrl(file));
    setUploading(false);
    setWallpaper({ type: 'custom', customUrl: url, dim: wp.dim ?? 35, blur: wp.blur ?? 0 });
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[58] bg-black/65 backdrop-blur-sm"
            onClick={onClose}
          />
          {/*
            Layout strategy: the *outer* fixed layer is the scroll container.
            The inner flex wrapper is `min-h-full items-start` so the modal
            always pins to the top — meaning its header + tabs are reachable
            on every viewport, and if the body is taller than the viewport
            the user simply scrolls the page itself.

            Sticky `top-0` on the header/tabs keeps them in view as that
            outer scroll progresses, so the Wallpaper tab is always one
            click away.
          */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[59] overflow-y-auto pointer-events-none"
          >
            <div className="flex min-h-full items-start sm:items-center justify-center p-3 sm:p-6">
              <motion.div
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.97 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="card bg-ink-900/95 border-white/10 shadow-panel w-full max-w-[720px] pointer-events-auto my-2 sm:my-0"
              >
                {/* Header — sticks to top of the scrollable outer layer */}
                <div className="sticky top-0 z-10 rounded-t-2xl bg-ink-900/95 backdrop-blur-xl px-5 sm:px-6 py-3.5 border-b border-white/[0.06] flex items-center gap-3">
                  <Palette size={16} className="text-accent-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.22em] text-accent-300/80">Personalize</div>
                    <div className="text-base sm:text-lg font-medium truncate">Theme & background</div>
                  </div>
                  <button
                    onClick={onClose}
                    className="ml-auto p-2 rounded-lg hover:bg-white/10 shrink-0"
                    aria-label="Close"
                  ><X size={18} /></button>
                </div>

                {/* Tabs — also stick so users always see both Accent + Wallpaper */}
                <div className="sticky top-[60px] z-10 bg-ink-900/95 backdrop-blur-xl px-5 sm:px-6 pt-2 flex items-center gap-1 border-b border-white/[0.04]">
                  <TabBtn active={section === 'accent'} onClick={() => setSection('accent')} icon={<Palette size={13} />}>Accent</TabBtn>
                  <TabBtn active={section === 'wallpaper'} onClick={() => setSection('wallpaper')} icon={<ImageIcon size={13} />}>Wallpaper</TabBtn>
                </div>

                {/* Content — no internal scroll; the outer container scrolls */}
                <div className="p-5 sm:p-6 space-y-5">
                {section === 'accent' && (
                  <div className="space-y-5">
                    {/* Mode toggle */}
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-2">Style</div>
                      <div className="flex p-1 rounded-xl glass w-fit gap-1">
                        <ModeBtn active={mode === 'solid'}    onClick={() => setMode('solid')}>Solid</ModeBtn>
                        <ModeBtn active={mode === 'gradient'} onClick={() => setMode('gradient')}>Gradient</ModeBtn>
                      </div>
                    </div>

                    {/* Color pickers */}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <HexInput label="Color"   value={color1} onChange={setColor1} />
                      {mode === 'gradient' && (
                        <HexInput label="Second color" value={color2} onChange={setColor2} />
                      )}
                    </div>

                    {/* Live preview — big swatch + palette ramp */}
                    {previewPalette && (
                      <div className="space-y-3">
                        <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">Preview</div>
                        <div
                          className="h-24 rounded-2xl border border-white/10 shadow-panel"
                          style={{
                            background:
                              mode === 'gradient' && isValidHex(color2)
                                ? `linear-gradient(135deg, ${color1}, ${color2})`
                                : color1,
                          }}
                        />
                        <div className="flex gap-1 h-8">
                          {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((shade) => {
                            const rgb = previewPalette[shade];
                            const css = `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
                            return (
                              <div
                                key={shade}
                                className="flex-1 rounded-md grid place-items-end pb-1 text-[9px] text-white/70 font-medium"
                                style={{ background: css }}
                                title={`accent-${shade}`}
                              >
                                {shade}
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
                               style={{
                                 background: `linear-gradient(180deg, ${color1}, ${mode === 'gradient' ? color2 : color1})`,
                               }}>
                            <span className="text-xs font-medium text-white">Sample button</span>
                          </div>
                          <span className="chip text-[11px]" style={{ borderColor: `${color1}66`, color: color1 }}>
                            ● Sample chip
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Quick suggestions */}
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-2">Quick palettes</div>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_PALETTES.map((q) => (
                          <button
                            key={q.label}
                            onClick={() => {
                              setMode(q.mode);
                              setColor1(q.c1);
                              if (q.mode === 'gradient' && q.c2) setColor2(q.c2);
                            }}
                            className="size-9 rounded-xl border border-white/10 hover:scale-105 transition"
                            style={{
                              background: q.mode === 'gradient' && q.c2
                                ? `linear-gradient(135deg, ${q.c1}, ${q.c2})`
                                : q.c1,
                            }}
                            title={q.label}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button onClick={onClose} className="btn-soft text-xs">Cancel</button>
                      <button onClick={applyAccent} className="btn-primary text-xs"><Check size={13} /> Apply</button>
                    </div>
                  </div>
                )}

                {section === 'wallpaper' && (
                  <div className="space-y-5">
                    {/* Preset grid */}
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-2">Presets</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {WALLPAPER_PRESETS.map((p) => {
                          const active = (wp.type ?? 'default') === p.id;
                          return (
                            <button
                              key={p.id}
                              onClick={() => setWallpaper({
                                type: p.id, dim: wp.dim ?? 35, blur: wp.blur ?? 0,
                                customUrl: p.id === 'custom' ? wp.customUrl : undefined,
                              })}
                              className={cn(
                                'group relative aspect-video rounded-xl overflow-hidden border transition text-left',
                                active ? 'border-accent-500/60 ring-1 ring-accent-500/40' : 'border-white/10 hover:border-white/20',
                              )}
                            >
                              <div className="absolute inset-0"
                                   style={{
                                     backgroundImage: p.bg ?? 'radial-gradient(800px 600px at 0% -10%, rgb(var(--accent-600) / 0.30), transparent 60%), radial-gradient(700px 500px at 100% 100%, rgb(var(--accent-700) / 0.25), transparent 60%)',
                                     backgroundColor: p.color ?? '#0a0a0f',
                                     backgroundSize: p.size ?? 'cover',
                                     backgroundRepeat: p.repeat ?? 'no-repeat',
                                     backgroundPosition: p.position ?? 'center',
                                   }}
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />
                              <div className="absolute left-2 right-2 bottom-1.5">
                                <div className="text-xs font-medium">{p.label}</div>
                                <div className="text-[10px] text-ink-400 line-clamp-1">{p.description}</div>
                              </div>
                              {active && (
                                <div className="absolute top-1.5 right-1.5 size-5 rounded-full bg-accent-500 grid place-items-center">
                                  <Check size={11} />
                                </div>
                              )}
                            </button>
                          );
                        })}

                        {/* Custom image tile */}
                        <button
                          onClick={() => fileRef.current?.click()}
                          className={cn(
                            'group relative aspect-video rounded-xl overflow-hidden border transition',
                            wp.type === 'custom' ? 'border-accent-500/60 ring-1 ring-accent-500/40' : 'border-white/10 hover:border-white/20',
                          )}
                        >
                          {wp.type === 'custom' && wp.customUrl ? (
                            <img src={wp.customUrl} className="object-cover w-full h-full" alt="" />
                          ) : (
                            <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ink-800 to-ink-900">
                              {uploading ? <Loader2 size={20} className="animate-spin text-accent-400" /> : <Upload size={18} className="text-ink-300" />}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />
                          <div className="absolute left-2 right-2 bottom-1.5">
                            <div className="text-xs font-medium">{wp.type === 'custom' && wp.customUrl ? 'Custom · click to change' : 'Upload your own'}</div>
                            <div className="text-[10px] text-ink-400 line-clamp-1">Photo, art, screenshot — anything.</div>
                          </div>
                          {wp.type === 'custom' && (
                            <div className="absolute top-1.5 right-1.5 size-5 rounded-full bg-accent-500 grid place-items-center">
                              <Check size={11} />
                            </div>
                          )}
                          <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => e.target.files?.[0] && onCustomImage(e.target.files[0])}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Sliders */}
                    <div className="space-y-4">
                      <SliderRow
                        label="Dim overlay"
                        hint="Keeps text readable on busy images."
                        value={wp.dim ?? 35}
                        min={0}
                        max={90}
                        onChange={(v) => setWallpaper({ ...wp, type: wp.type ?? 'default', dim: v, blur: wp.blur ?? 0 })}
                      />
                      <SliderRow
                        label="Background blur"
                        hint="Softens detail behind the cards."
                        value={wp.blur ?? 0}
                        min={0}
                        max={24}
                        onChange={(v) => setWallpaper({ ...wp, type: wp.type ?? 'default', dim: wp.dim ?? 35, blur: v })}
                      />
                    </div>

                    <div className="flex justify-end pt-2">
                      <button onClick={onClose} className="btn-primary text-xs">Done</button>
                    </div>
                  </div>
                )}
              </div>
              </motion.div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ---------- bits ----------

function TabBtn({
  active, onClick, icon, children,
}: {
  active: boolean; onClick: () => void; icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-2 text-xs rounded-t-lg flex items-center gap-1.5 transition border-b-2',
        active ? 'text-white border-accent-500' : 'text-ink-300 border-transparent hover:text-ink-100',
      )}
    >
      {icon} {children}
    </button>
  );
}

function ModeBtn({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 text-xs rounded-lg transition font-medium',
        active ? 'bg-white/10 text-white' : 'text-ink-300 hover:text-ink-100',
      )}
    >
      {children}
    </button>
  );
}

function HexInput({
  label, value, onChange,
}: { label: string; value: string; onChange: (v: string) => void }) {
  const valid = isValidHex(value);
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-2">{label}</div>
      <div className="flex items-center gap-2">
        <label className="relative shrink-0 cursor-pointer">
          <span
            className="block size-11 rounded-xl border border-white/10 shadow-panel"
            style={{ background: valid ? value : 'rgba(255,255,255,0.05)' }}
          />
          <input
            type="color"
            value={valid ? value : '#a855f7'}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label={`${label} swatch`}
          />
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#a855f7"
          className={cn('input font-mono text-sm', !valid && 'border-rose-500/40')}
          maxLength={7}
          spellCheck={false}
        />
      </div>
      {!valid && value && (
        <div className="text-[10px] text-rose-300 mt-1">Use a 3- or 6-digit hex (e.g. #a855f7).</div>
      )}
    </div>
  );
}

function SliderRow({
  label, hint, value, min, max, onChange,
}: {
  label: string; hint: string; value: number; min: number; max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">{label}</div>
        <div className="text-[11px] text-ink-300 tabular-nums">{value}</div>
      </div>
      <input
        type="range" min={min} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer"
      />
      <div className="text-[10px] text-ink-400 mt-0.5">{hint}</div>
    </div>
  );
}

// Hand-picked palette starters spanning solid + gradient options.
const QUICK_PALETTES: { label: string; mode: 'solid' | 'gradient'; c1: string; c2?: string }[] = [
  { label: 'Royal violet',  mode: 'solid',    c1: '#a855f7' },
  { label: 'Sky',           mode: 'solid',    c1: '#0ea5e9' },
  { label: 'Forest',        mode: 'solid',    c1: '#10b981' },
  { label: 'Coral',         mode: 'solid',    c1: '#f43f5e' },
  { label: 'Sunset',        mode: 'gradient', c1: '#f97316', c2: '#db2777' },
  { label: 'Aurora',        mode: 'gradient', c1: '#06b6d4', c2: '#0d9488' },
  { label: 'Midnight',      mode: 'gradient', c1: '#6366f1', c2: '#6d28d9' },
  { label: 'Mango',         mode: 'gradient', c1: '#facc15', c2: '#f97316' },
  { label: 'Plum',          mode: 'gradient', c1: '#a855f7', c2: '#ec4899' },
  { label: 'Frost',         mode: 'gradient', c1: '#60a5fa', c2: '#8b5cf6' },
  { label: 'Lime',          mode: 'gradient', c1: '#84cc16', c2: '#06b6d4' },
  { label: 'Ember',         mode: 'gradient', c1: '#dc2626', c2: '#7c2d12' },
];
