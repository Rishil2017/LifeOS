import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { presetById } from '@/lib/wallpapers';

/**
 * Fixed background layer rendered behind the entire app. Reads from
 * prefs.wallpaper and renders either:
 *   - nothing (default → body CSS handles it),
 *   - a CSS-only preset background,
 *   - or a user-uploaded custom image with optional blur + a dimming scrim.
 *
 * Sits at z-index -1 with pointer-events:none so it never blocks anything.
 */
export function Wallpaper() {
  const { prefs } = useDayStore();
  const wp = prefs.wallpaper;

  const style = useMemo(() => {
    if (!wp || wp.type === 'default') return null;
    if (wp.type === 'custom') return null; // rendered via <img> below
    const preset = presetById(wp.type);
    if (!preset || !preset.bg) return null;
    return {
      backgroundImage: preset.bg,
      backgroundColor: preset.color ?? '#0a0a0f',
      backgroundSize: preset.size ?? 'cover',
      backgroundPosition: preset.position ?? 'center',
      backgroundRepeat: preset.repeat ?? 'no-repeat',
    } as React.CSSProperties;
  }, [wp]);

  if (!wp || wp.type === 'default') return null;

  const dim = (wp.dim ?? 35) / 100;
  const blur = wp.blur ?? 0;

  return (
    <div
      aria-hidden
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: -1 }}
    >
      {wp.type === 'custom' && wp.customUrl ? (
        <motion.img
          key={wp.customUrl}
          src={wp.customUrl}
          alt=""
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: blur > 0 ? `blur(${blur}px) saturate(1.05)` : undefined }}
        />
      ) : (
        style && (
          <motion.div
            key={wp.type}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0"
            style={style}
          />
        )
      )}

      {/* Dim scrim — keeps cards readable over any image/preset. */}
      <div className="absolute inset-0 bg-ink-950" style={{ opacity: dim }} />
    </div>
  );
}
