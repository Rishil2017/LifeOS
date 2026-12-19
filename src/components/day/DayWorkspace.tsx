import { motion } from 'framer-motion';
import { useDayStore } from '@/store/DayStore';
import { fromKey, fmtFullDate } from '@/lib/date';
import { X, Pin, Heart, Trash2, ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { NotesEditor } from './NotesEditor';
import { TasksPanel } from './TasksPanel';
import { TargetsPanel } from './TargetsPanel';
import { MediaPanel } from './MediaPanel';
import { LinksPanel } from './LinksPanel';
import { StickersPanel } from './StickersPanel';
import { MoodPanel } from './MoodPanel';
import { TimelinePanel } from './TimelinePanel';
import { SnapshotPanel } from './SnapshotPanel';
import { HabitsRow } from './HabitsRow';
import { ReflectionPanel } from './ReflectionPanel';
import { DrawingPanel } from './DrawingPanel';
import { storage } from '@/lib/storage';
import { askConfirm } from '@/lib/confirm';

type Section = 'notes' | 'tasks' | 'targets' | 'media' | 'links' | 'timeline' | 'reflect' | 'draw';

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'notes',    label: 'Notes' },
  { id: 'tasks',    label: 'Tasks' },
  { id: 'targets',  label: 'Targets' },
  { id: 'media',    label: 'Media' },
  { id: 'links',    label: 'Links' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'reflect',  label: 'Reflection' },
  { id: 'draw',     label: 'Draw' },
];

export function DayWorkspace() {
  const { selectedDate, closeWorkspace, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const dateObj = fromKey(selectedDate);
  const [active, setActive] = useState<Section>('notes');

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, []);

  function togglePin() { updateDay(selectedDate, { pinned: !day.pinned }); }
  function toggleFav() { updateDay(selectedDate, { favorite: !day.favorite }); }
  async function clearDay() {
    if (!(await askConfirm('Clear all entries for this day?', 'Clear'))) return;
    storage.deleteDay(selectedDate);
    updateDay(selectedDate, () => ({
      date: selectedDate,
      notesHtml: '', tasks: [], targets: [], media: [], links: [],
      stickerIds: [], timeline: [], updatedAt: Date.now(),
    }));
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={closeWorkspace}
      />
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 280 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-full md:w-[88vw] lg:w-[1080px] xl:w-[1180px]
                   bg-ink-950/95 backdrop-blur-2xl border-l border-white/[0.06] shadow-panel
                   flex flex-col"
      >
        <header className="sticky top-0 z-10 px-5 md:px-8 py-4 border-b border-white/[0.05]
                         bg-ink-950/85 backdrop-blur-2xl flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-[0.18em] text-accent-300/80">Daily workspace</div>
            <div className="text-xl md:text-2xl font-serif tracking-tight truncate">
              {fmtFullDate(dateObj)}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <IconBtn onClick={togglePin} active={day.pinned} label="Pin day"><Pin size={15} /></IconBtn>
            <IconBtn onClick={toggleFav} active={day.favorite} label="Favorite">
              <Heart size={15} className={day.favorite ? 'fill-current' : ''} />
            </IconBtn>
            <IconBtn onClick={clearDay} label="Clear day"><Trash2 size={15} /></IconBtn>
            <button
              onClick={closeWorkspace}
              className="ml-1 p-2 rounded-lg hover:bg-white/5 text-ink-300 hover:text-white transition"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        <nav className="sticky top-[73px] md:top-[81px] z-[5] px-5 md:px-8 py-2.5 border-b border-white/[0.04]
                       bg-ink-950/80 backdrop-blur-2xl flex items-center gap-1 overflow-x-auto">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setActive(s.id);
                document.getElementById(`section-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className={cn(
                'px-3 py-1.5 text-xs rounded-lg transition-colors whitespace-nowrap',
                active === s.id ? 'bg-white/5 text-white' : 'text-ink-300 hover:text-ink-100 hover:bg-white/[0.03]',
              )}
            >
              {s.label}
            </button>
          ))}
          <div className="ml-auto text-[10px] text-ink-400 hidden md:flex items-center gap-1">
            <ChevronDown size={11} /> auto-saves
          </div>
        </nav>

        <div className="flex-1 overflow-y-auto px-5 md:px-8 py-6 pb-24">
          <div className="grid lg:grid-cols-2 gap-4 mb-6">
            <MoodPanel />
            <StickersPanel />
          </div>

          <div className="mb-6">
            <HabitsRow />
          </div>

          <Section id="notes" title="Notes"><NotesEditor /></Section>
          <Section id="tasks" title="Tasks"><TasksPanel /></Section>
          <Section id="targets" title="Targets & goals"><TargetsPanel /></Section>
          <Section id="media" title="Media"><MediaPanel /></Section>
          <Section id="links" title="Links"><LinksPanel /></Section>
          <Section id="timeline" title="Timeline"><TimelinePanel /></Section>
          <Section id="reflect" title="Daily reflection"><ReflectionPanel /></Section>
          <Section id="draw" title="Sketchbook · handwritten notes"><DrawingPanel /></Section>

          <SnapshotPanel />
        </div>
      </motion.aside>
    </>
  );
}

function IconBtn({
  children, onClick, active, label,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active?: boolean;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'p-2 rounded-lg transition',
        active
          ? 'bg-accent-500/20 text-accent-200 border border-accent-500/30'
          : 'text-ink-300 hover:bg-white/5 hover:text-white border border-transparent',
      )}
    >
      {children}
    </button>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={`section-${id}`} className="mt-8 first:mt-0 scroll-mt-32">
      <h2 className="text-[11px] uppercase tracking-[0.18em] text-ink-400 mb-3">{title}</h2>
      {children}
    </section>
  );
}
