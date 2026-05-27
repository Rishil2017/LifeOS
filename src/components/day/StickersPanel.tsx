import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { STICKERS } from '@/lib/stickers';
import { cn } from '@/lib/utils';

export function StickersPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const active = new Set(day.stickerIds);

  function toggle(id: string) {
    updateDay(selectedDate, (d) => ({
      ...d,
      stickerIds: active.has(id) ? d.stickerIds.filter((x) => x !== id) : [...d.stickerIds, id],
    }));
  }

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[11px] uppercase tracking-[0.18em] text-ink-400">Stickers</div>
        <div className="text-[11px] text-ink-400">{active.size} active</div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {STICKERS.map((s) => {
          const on = active.has(s.id);
          return (
            <motion.button
              key={s.id}
              onClick={() => toggle(s.id)}
              whileTap={{ scale: 0.92 }}
              className={cn(
                'px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all',
                on ? 'shadow-glow' : 'opacity-70 hover:opacity-100',
              )}
              style={{
                background: on ? `${s.color}28` : 'rgba(255,255,255,0.03)',
                color: on ? s.color : '#c7c7d9',
                borderColor: on ? `${s.color}66` : 'rgba(255,255,255,0.06)',
              }}
            >
              <span className="mr-1">{s.emoji}</span> {s.label}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
