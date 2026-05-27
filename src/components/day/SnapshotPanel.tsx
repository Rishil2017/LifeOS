import { useMemo } from 'react';
import { useDayStore } from '@/store/DayStore';
import { stripHtml } from '@/lib/utils';
import { moodById } from '@/lib/mood';
import { stickerById } from '@/lib/stickers';
import { CheckCircle2, Image as ImageIcon, Link2, Flag, Clock } from 'lucide-react';

export function SnapshotPanel() {
  const { selectedDate, getDay } = useDayStore();
  const day = getDay(selectedDate);

  const summary = useMemo(() => {
    const done = day.tasks.filter((t) => t.done).length;
    const total = day.tasks.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const targetsDone = day.targets.filter((t) => t.done).length;
    const wordCount = stripHtml(day.notesHtml).split(/\s+/).filter(Boolean).length;
    return { done, total, pct, targetsDone, wordCount };
  }, [day]);

  const mood = moodById(day.mood);

  return (
    <section className="mt-10">
      <h2 className="text-[11px] uppercase tracking-[0.18em] text-ink-400 mb-3">Daily snapshot</h2>
      <div className="card p-5">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Stat icon={<CheckCircle2 size={14} />} label="Tasks done" value={`${summary.done}/${summary.total}`} sub={`${summary.pct}%`} />
          <Stat icon={<Flag size={14} />} label="Targets done" value={`${summary.targetsDone}/${day.targets.length}`} />
          <Stat icon={<ImageIcon size={14} />} label="Media" value={`${day.media.length}`} />
          <Stat icon={<Link2 size={14} />} label="Links" value={`${day.links.length}`} />
          <Stat icon={<Clock size={14} />} label="Events" value={`${day.timeline.length}`} />
        </div>

        <div className="mt-5 grid md:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-1">Mood</div>
            <div className="text-ink-100">{mood ? `${mood.emoji} ${mood.label}` : '—'}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-1">Stickers</div>
            <div className="text-ink-100 truncate">
              {day.stickerIds.length === 0 ? '—' : day.stickerIds.map((id) => stickerById(id)?.label).join(' · ')}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-ink-400 mb-1">Note words</div>
            <div className="text-ink-100">{summary.wordCount}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.05]">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-ink-400">
        {icon} {label}
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <div className="text-xl font-semibold tracking-tight">{value}</div>
        {sub && <div className="text-[11px] text-ink-400">{sub}</div>}
      </div>
    </div>
  );
}
