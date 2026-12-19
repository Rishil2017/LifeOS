import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Settings, Palette, User, Info, X, Check, Upload, Loader2, Cloud, LogOut, Github, ImageIcon, Sliders, Coffee } from 'lucide-react';
import { useDayStore } from '@/store/DayStore';
import { storage } from '@/lib/storage';
import { fileToDataUrl, cn } from '@/lib/utils';
import { WALLPAPER_PRESETS } from '@/lib/wallpapers';
import { generateGradientPalette, generateSolidPalette, isValidHex } from '@/lib/colorMath';
import { supabaseEnabled } from '@/lib/supabase';
import { getCurrentSession, onAuthStateChange, signOut } from '@/lib/auth';
import type { AccentTheme } from '@/types';
import { askConfirm } from '@/lib/confirm';
import { Logo } from '@/components/Logo';

type Section = 'appearance' | 'account' | 'about';

/**
 * Single-source-of-truth Settings sheet. Owns the theme presets, the custom
 * accent builder, the wallpaper system and a small account/about area.
 * Replaces the old palette dropdown + Personalize modal.
 */
export function SettingsModal() {
  const { settingsOpen, setSettingsOpen } = useDayStore();
  const [section, setSection] = useState<Section>('appearance');

  return (
    <AnimatePresence>
      {settingsOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[58] bg-black/65 backdrop-blur-sm"
            onClick={() => setSettingsOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed left-1/2 -translate-x-1/2 top-4 sm:top-10 z-[59]
                       w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-3rem)] max-w-[760px]
                       max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-5rem)]
                       overflow-y-auto rounded-2xl border border-white/10
                       bg-ink-900/95 backdrop-blur-2xl shadow-panel"
          >
            {/* Header */}
            <div className="sticky top-0 z-20 bg-ink-900/98 backdrop-blur-xl px-5 sm:px-6 py-3.5
                            border-b border-white/[0.06] flex items-center gap-3">
              <Settings size={16} className="text-accent-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.22em] text-accent-300/80">Settings</div>
                <div className="text-base sm:text-lg font-medium truncate">Personalize · account · about</div>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="ml-auto p-2 rounded-lg hover:bg-white/10 shrink-0"
                aria-label="Close"
              ><X size={18} /></button>
            </div>

            {/* Section tabs */}
            <div className="sticky top-[57px] z-10 bg-ink-900/98 backdrop-blur-xl
                            px-5 sm:px-6 pt-2 flex items-center gap-1 border-b border-white/[0.04]">
              <TabBtn active={section === 'appearance'} onClick={() => setSection('appearance')} icon={<Palette size={13} />}>Appearance</TabBtn>
              <TabBtn active={section === 'account'}    onClick={() => setSection('account')}    icon={<User size={13} />}>Account</TabBtn>
              <TabBtn active={section === 'about'}      onClick={() => setSection('about')}      icon={<Info size={13} />}>About</TabBtn>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6">
              {section === 'appearance' && <AppearanceSection />}
              {section === 'account'    && <AccountSection />}
              {section === 'about'      && <AboutSection />}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// =============================================================================
// Appearance — theme presets + custom accent + wallpaper, all in one place.
// =============================================================================

interface ThemeEntry {
  id: AccentTheme;
  label: string;
  preview: string;
}

const PRESETS: ThemeEntry[] = [
  { id: 'purple',   label: 'Violet',   preview: '#a855f7' },
  { id: 'blue',     label: 'Ocean',    preview: '#3b82f6' },
  { id: 'aurora',   label: 'Aurora',   preview: 'linear-gradient(135deg, #06b6d4, #0d9488)' },
  { id: 'emerald',  label: 'Forest',   preview: '#10b981' },
  { id: 'sunset',   label: 'Sunset',   preview: 'linear-gradient(135deg, #f97316, #db2777)' },
  { id: 'amber',    label: 'Amber',    preview: '#f59e0b' },
  { id: 'rose',     label: 'Rose',     preview: '#f43f5e' },
  { id: 'crimson',  label: 'Crimson',  preview: '#dc2626' },
  { id: 'midnight', label: 'Midnight', preview: 'linear-gradient(135deg, #6366f1, #6d28d9)' },
  { id: 'stealth',  label: 'Stealth',  preview: 'linear-gradient(135deg, #52525b, #18181b)' },
];

function AppearanceSection() {
  const { prefs, setAccent, setCustomAccent, setWallpaper } = useDayStore();

  // ---- Custom accent ----
  const initial = prefs.customAccent ?? { mode: 'solid' as const, color1: '#a855f7' };
  const [mode, setMode] = useState<'solid' | 'gradient'>(initial.mode);
  const [color1, setColor1] = useState(initial.color1);
  const [color2, setColor2] = useState(initial.color2 ?? '#ec4899');

  function applyCustom() {
    if (!isValidHex(color1)) return;
    if (mode === 'gradient' && !isValidHex(color2)) return;
    setCustomAccent({ mode, color1, color2: mode === 'gradient' ? color2 : undefined });
  }

  const previewPalette = isValidHex(color1)
    ? mode === 'gradient' && isValidHex(color2)
      ? generateGradientPalette(color1, color2)
      : generateSolidPalette(color1)
    : null;

  // ---- Wallpaper ----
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
    <div className="space-y-7">
      {/* ============================================ THEME PRESETS ===== */}
      <section>
        <SectionHeader icon={<Palette size={12} />} title="Theme color">
          Pick a curated preset or build your own.
        </SectionHeader>
        <div className="grid grid-cols-5 gap-2">
          {PRESETS.map((t) => {
            const active = prefs.accent === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setAccent(t.id)}
                className={cn(
                  'group flex flex-col items-center gap-1.5 p-2 rounded-xl transition',
                  active ? 'bg-white/[0.05] ring-1 ring-accent-500/50' : 'hover:bg-white/[0.04]',
                )}
              >
                <span
                  className="size-9 rounded-full"
                  style={{
                    background: t.preview,
                    boxShadow: '0 0 0 1.5px rgba(255,255,255,0.10), 0 4px 12px rgba(0,0,0,0.4)',
                  }}
                />
                <span className="text-[11px] text-ink-200">{t.label}</span>
                {active && <span className="size-1 rounded-full bg-accent-400 shadow-glow" />}
              </button>
            );
          })}
          {/* Your custom */}
          <button
            onClick={() => setAccent('custom')}
            className={cn(
              'group flex flex-col items-center gap-1.5 p-2 rounded-xl transition',
              prefs.accent === 'custom' ? 'bg-white/[0.05] ring-1 ring-accent-500/50' : 'hover:bg-white/[0.04]',
            )}
          >
            <span
              className="size-9 rounded-full"
              style={{
                background: prefs.customAccent
                  ? prefs.customAccent.mode === 'gradient' && prefs.customAccent.color2
                    ? `linear-gradient(135deg, ${prefs.customAccent.color1}, ${prefs.customAccent.color2})`
                    : prefs.customAccent.color1
                  : 'conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #a855f7, #f43f5e)',
                boxShadow: '0 0 0 1.5px rgba(255,255,255,0.10), 0 4px 12px rgba(0,0,0,0.4)',
              }}
            />
            <span className="text-[11px] text-ink-200">Custom</span>
            {prefs.accent === 'custom' && <span className="size-1 rounded-full bg-accent-400 shadow-glow" />}
          </button>
        </div>
      </section>

      {/* ============================================ CUSTOM BUILDER ===== */}
      <section>
        <SectionHeader icon={<Sliders size={12} />} title="Build a custom accent">
          Solid or two-tone gradient. The full 100→900 palette is generated automatically.
        </SectionHeader>

        <div className="flex p-1 rounded-xl bg-white/[0.04] border border-white/[0.06] w-fit gap-1 mb-3">
          <ModeBtn active={mode === 'solid'}    onClick={() => setMode('solid')}>Solid</ModeBtn>
          <ModeBtn active={mode === 'gradient'} onClick={() => setMode('gradient')}>Gradient</ModeBtn>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <HexInput label="Color"        value={color1} onChange={setColor1} />
          {mode === 'gradient' && (
            <HexInput label="Second color" value={color2} onChange={setColor2} />
          )}
        </div>

        {previewPalette && (
          <div className="space-y-3 mb-4">
            <div
              className="h-20 rounded-xl border border-white/10 shadow-panel"
              style={{
                background: mode === 'gradient' && isValidHex(color2)
                  ? `linear-gradient(135deg, ${color1}, ${color2})`
                  : color1,
              }}
            />
            <div className="flex gap-1 h-7">
              {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((shade) => {
                const rgb = previewPalette[shade];
                return (
                  <div
                    key={shade}
                    className="flex-1 rounded-md grid place-items-end pb-0.5 text-[8px] text-white/70 font-medium"
                    style={{ background: `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})` }}
                  >{shade}</div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button onClick={applyCustom} className="btn-primary text-xs">
            <Check size={13} /> Apply custom accent
          </button>
        </div>
      </section>

      {/* ============================================ WALLPAPER ===== */}
      <section>
        <SectionHeader icon={<ImageIcon size={12} />} title="Wallpaper">
          Choose a CSS-only preset or upload your own image. Adjust dim + blur for readability.
        </SectionHeader>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mb-4">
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
                <div
                  className="absolute inset-0"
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

          {/* Custom upload */}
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
              <div className="text-xs font-medium">
                {wp.type === 'custom' && wp.customUrl ? 'Custom · click to change' : 'Upload your own'}
              </div>
              <div className="text-[10px] text-ink-400 line-clamp-1">Photo, art, anything.</div>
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

        <div className="space-y-4">
          <SliderRow
            label="Dim overlay" hint="Keeps text readable on busy images."
            value={wp.dim ?? 35} min={0} max={90}
            onChange={(v) => setWallpaper({ ...wp, type: wp.type ?? 'default', dim: v, blur: wp.blur ?? 0 })}
          />
          <SliderRow
            label="Background blur" hint="Softens detail behind the cards."
            value={wp.blur ?? 0} min={0} max={24}
            onChange={(v) => setWallpaper({ ...wp, type: wp.type ?? 'default', dim: wp.dim ?? 35, blur: v })}
          />
        </div>
      </section>
    </div>
  );
}

// =============================================================================
// Account
// =============================================================================

function AccountSection() {
  const { syncing } = useDayStore();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseEnabled) return;
    getCurrentSession().then((s) => setEmail(s?.user?.email ?? null));
    return onAuthStateChange((s) => setEmail(s?.user?.email ?? null));
  }, []);

  if (!supabaseEnabled) {
    return (
      <div className="card p-5 text-center">
        <Cloud size={20} className="mx-auto mb-2 text-ink-400" />
        <div className="text-sm font-medium">Local-only mode</div>
        <div className="text-xs text-ink-400 mt-1 max-w-xs mx-auto">
          Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable cloud sync, accounts and cross-device storage.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader icon={<User size={12} />} title="Signed in as">
        Your private, end-to-end account-scoped workspace.
      </SectionHeader>

      <div className="card p-4 flex items-center gap-3">
        {email ? (
          <>
            <div className="size-10 rounded-xl bg-accent-500/15 grid place-items-center text-base font-semibold text-accent-200 uppercase shrink-0">
              {email[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-ink-100 truncate">{email}</div>
              <div className="text-[11px] text-ink-400 flex items-center gap-1.5 mt-0.5">
                <Cloud size={10} className={syncing ? 'animate-pulse text-accent-400' : 'text-accent-400'} />
                {syncing ? 'Syncing…' : 'All changes synced'}
              </div>
            </div>
            <button
              onClick={async () => {
                if (!(await askConfirm('Sign out from this device?', 'Sign out'))) return;
                await signOut();
              }}
              className="btn-soft text-xs"
            >
              <LogOut size={12} /> Sign out
            </button>
          </>
        ) : (
          <div className="text-sm text-ink-300">Loading account…</div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// About
// =============================================================================

function AboutSection() {
  return (
    <div className="space-y-4">
      <div className="card p-5 text-center">
        <Logo className="size-16 mx-auto" />
        <div className="mt-3 font-serif text-2xl tracking-tight">Life OS</div>
        <div className="text-[11px] text-ink-400">Personal calendar · journal · planner</div>
      </div>
      <div className="card p-4 flex items-center gap-3">
        <Github size={16} className="text-ink-300" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">Source on GitHub</div>
          <div className="text-[11px] text-ink-400 truncate">github.com/Rishil2017/LifeOS</div>
        </div>
        <a
          href="https://github.com/Rishil2017/LifeOS"
          target="_blank" rel="noreferrer noopener"
          className="btn-soft text-xs"
        >Open</a>
      </div>
      <div className="card p-4 flex items-center gap-3">
        <Coffee size={16} className="text-amber-300" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">Support Life OS</div>
          <div className="text-[11px] text-ink-400 truncate">Free, open source, no ads. A coffee keeps it growing.</div>
        </div>
        <a
          href="https://buymeacoffee.com/rishil"
          target="_blank" rel="noreferrer noopener"
          className="btn-soft text-xs"
        >☕ Buy me a coffee</a>
      </div>
      <div className="text-center text-[11px] text-ink-400">
        Free and open source · your data stays yours.
      </div>
    </div>
  );
}

// =============================================================================
// Reusable bits
// =============================================================================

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

function ModeBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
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

function SectionHeader({
  icon, title, children,
}: {
  icon: React.ReactNode; title: string; children?: React.ReactNode;
}) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-ink-400">
        {icon} {title}
      </div>
      <div className="text-sm font-medium mt-1">{title}</div>
      {children && <div className="text-[11px] text-ink-400 mt-0.5 max-w-md">{children}</div>}
    </div>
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
            className="block size-10 rounded-xl border border-white/10 shadow-panel"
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
          type="text" value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="#a855f7"
          className={cn('input font-mono text-sm', !valid && 'border-rose-500/40')}
          maxLength={7} spellCheck={false}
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
