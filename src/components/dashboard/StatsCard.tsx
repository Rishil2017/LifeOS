import { useMemo } from 'react';
import { useDayStore } from '@/store/DayStore';
import { addDays, dkey } from '@/lib/date';
import { Activity, CheckCircle2, Image as ImageIcon, Sparkles } from 'lucide-react';
import { stripHtml } from '@/lib/utils';

export function StatsCard() {
  const { days } = useDayStore();

  const stats = useMemo(() => {
    const today = new Date();
    const last30 = Array.from({ length: 30 }, (_, i) => dkey(addDays(today, -i)));
    let tasksDone = 0;
    let mediaCount = 0;
    let activeDays = 0;
    let words = 0;
    for (const k of last30) {
      const d = days[k];
      if (!d) continue;
      tasksDone += d.tasks.filter((t) => t.done).length;
      mediaCount += d.media.length;
      words += stripHtml(d.notesHtml).split(/\s+/).filter(Boolean).length;
      const hasActivity =
        d.tasks.length || d.media.length || d.links.length || d.stickerIds.length || stripHtml(d.notesHtml);
      if (hasActivity) activeDays++;
    }
    return { tasksDone, mediaCount, activeDays, words };
  }, [days]);

  return (
    <div className="card p-5">
      <div className="text-[10px] uppercase tracking-[0.2em] text-ink-400 mb-3">Last 30 days</div>
      <div className="grid grid-cols-2 gap-3">
        <Tile icon={<CheckCircle2 size={14} />} label="Tasks done" value={stats.tasksDone} />
        <Tile icon={<Activity size={14} />} label="Active days" value={stats.activeDays} />
        <Tile icon={<ImageIcon size={14} />} label="Media" value={stats.mediaCount} />
        <Tile icon={<Sparkles size={14} />} label="Words" value={stats.words} />
      </div>
    </div>
  );
}

function Tile({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-400">
        {icon} {label}
      </div>
      <div className="mt-1 text-2xl font-serif tracking-tight tabular-nums">{value}</div>
    </div>
  );
}
