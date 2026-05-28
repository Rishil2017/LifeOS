import type { WallpaperType } from '@/types';

/**
 * Each preset is a CSS background-image string. They use accent CSS vars so
 * they automatically inherit whatever accent the user has picked.
 *
 * `default` returns null because the existing body gradient handles it.
 */

export interface WallpaperPreset {
  id: WallpaperType;
  label: string;
  description: string;
  /** CSS background-image value (or null for "use body default"). */
  bg: string | null;
  /** CSS background-color fallback. */
  color?: string;
  /** Whether the preset needs background-size: cover / repeat. */
  size?: string;
  position?: string;
  repeat?: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'default',
    label: 'Aurora glow',
    description: 'Soft accent blobs over deep ink — the original.',
    bg: null,
  },
  {
    id: 'noir',
    label: 'Noir',
    description: 'Pure deep dark. Zero accent wash. Maximum focus.',
    bg: 'radial-gradient(800px 600px at 50% 50%, rgba(255,255,255,0.012), transparent 70%)',
    color: '#06060a',
  },
  {
    id: 'mesh',
    label: 'Mesh',
    description: 'Multi-spot mesh — fluid, painterly accents.',
    bg: [
      'radial-gradient(600px 500px at 12% 18%, rgb(var(--accent-500) / 0.28), transparent 60%)',
      'radial-gradient(700px 600px at 88% 12%, rgb(var(--accent-700) / 0.25), transparent 60%)',
      'radial-gradient(700px 700px at 22% 88%, rgb(var(--accent-600) / 0.22), transparent 65%)',
      'radial-gradient(900px 600px at 78% 90%, rgb(var(--accent-400) / 0.18), transparent 60%)',
      'radial-gradient(600px 800px at 50% 50%, rgb(var(--accent-800) / 0.15), transparent 70%)',
    ].join(', '),
    color: '#0a0a0f',
  },
  {
    id: 'aurora',
    label: 'Aurora streams',
    description: 'Slow vertical light streams. Cinematic.',
    bg: [
      'linear-gradient(180deg, rgb(var(--accent-700) / 0.10) 0%, transparent 40%, transparent 60%, rgb(var(--accent-500) / 0.12) 100%)',
      'radial-gradient(70% 90% at 30% 100%, rgb(var(--accent-600) / 0.32), transparent 70%)',
      'radial-gradient(60% 80% at 80% 0%, rgb(var(--accent-400) / 0.24), transparent 70%)',
    ].join(', '),
    color: '#08080d',
  },
  {
    id: 'grid',
    label: 'Grid',
    description: 'Subtle dot grid. Minimal & calm.',
    bg: [
      'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.045) 1px, transparent 0)',
      'radial-gradient(800px 600px at 50% 0%, rgb(var(--accent-600) / 0.10), transparent 60%)',
    ].join(', '),
    color: '#0a0a0f',
    size: '22px 22px, 100% 100%',
    repeat: 'repeat, no-repeat',
    position: '0 0, 0 0',
  },
  {
    id: 'stars',
    label: 'Starfield',
    description: 'Quiet stars + deep accent halo.',
    bg: [
      'radial-gradient(1.2px 1.2px at 20% 30%, rgba(255,255,255,0.6), transparent 50%)',
      'radial-gradient(1.5px 1.5px at 70% 20%, rgba(255,255,255,0.5), transparent 50%)',
      'radial-gradient(1px 1px at 40% 70%, rgba(255,255,255,0.4), transparent 50%)',
      'radial-gradient(1.5px 1.5px at 85% 60%, rgba(255,255,255,0.55), transparent 50%)',
      'radial-gradient(1px 1px at 10% 85%, rgba(255,255,255,0.35), transparent 50%)',
      'radial-gradient(1.2px 1.2px at 60% 40%, rgba(255,255,255,0.45), transparent 50%)',
      'radial-gradient(2px 2px at 90% 15%, rgba(255,255,255,0.7), transparent 50%)',
      'radial-gradient(1000px 700px at 50% 100%, rgb(var(--accent-700) / 0.30), transparent 60%)',
    ].join(', '),
    color: '#05050a',
  },
];

export const presetById = (id: WallpaperType) =>
  WALLPAPER_PRESETS.find((p) => p.id === id);
