import { useEffect, useMemo, useState } from 'react';
import { useDayStore } from '@/store/DayStore';
import { MiniCalendar } from './MiniCalendar';
import { stickerById, STICKERS } from '@/lib/stickers';
import { fromKey, fmtShortDate, dkey } from '@/lib/date';
import {
  Pin, Heart, Image as ImageIcon, FileText, Sparkles, Filter, Circle, Flame, BarChart3, LogOut, Cloud, CloudOff, Compass, Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabaseEnabled } from '@/lib/supabase';
import { getCurrentSession, onAuthStateChange, signOut } from '@/lib/auth';
import { askConfirm } from '@/lib/confirm';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const {
    days, openWorkspace, habits, streakFor, setWeeklyReviewOpen, syncing,
    setViewMode, setLockInOpen,
  } = useDayStore();
  const [filter, setFilter] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!supabaseEnabled) return;
    getCurrentSession().then((s) => setEmail(s?.user?.email ?? null));
    return onAuthStateChange((s) => setEmail(s?.user?.email ?? null));
  }, []);

  const dayList = useMemo(() => Object.values(days), [days]);
  const today = dkey(new Date());

  const pinned = useMemo(
    () => dayList.filter((d) => d.pinned).sort((a, b) => b.date.localeCompare(a.date)),
    [dayList],
  );
  const favorites = useMemo(
    () => dayList.filter((d) => d.favorite).sort((a, b) => b.date.localeCompare(a.date)),
    [dayList],
  );
  const recentUploads = useMemo(() => {
    const all = dayList.flatMap((d) => d.media.map((m) => ({ ...m, date: d.date })));
    return all.sort((a, b) => b.addedAt - a.addedAt).slice(0, 6);
  }, [dayList]);

  return (
    <div className="flex flex-col w-full h-full px-4 py-5 overflow-y-auto">
      <div className="flex items-center gap-2 mb-5">
        <div className="size-8 rounded-lg bg-gradient-to-br from-accent-500 to-accent-700 grid place-items-center shadow-glow">
          <Sparkles size={16} className="text-white" />
        </div>
        <div>
          <div className="text-sm font-semibold tracking-tight">Life OS</div>
          <div className="text-[11px] text-ink-400">Personal Calendar</div>
        </div>
      </div>

      <div className="card p-3 mb-4">
        <MiniCalendar onSelect={() => onNavigate?.()} />
      </div>

      <button
        onClick={() => { setWeeklyReviewOpen(true); onNavigate?.(); }}
        className="card p-3 mb-2 text-left group hover:border-accent-500/40 transition flex items-center gap-3"
      >
        <div className="size-8 rounded-lg bg-accent-500/15 grid place-items-center">
          <BarChart3 size={14} className="text-accent-300" />
        </div>
        <div className="flex-1">
          <div className="text-xs font-medium">Weekly review</div>
          <div className="text-[10px] text-ink-400">Mood · habits · reflections</div>
        </div>
      </button>

      <button
        onClick={() => { setViewMode('future'); onNavigate?.(); }}
        className="card p-3 mb-2 text-left group hover:border-accent-500/40 transition flex items-center gap-3"
      >
        <div className="size-8 rounded-lg bg-accent-500/15 grid place-items-center">
          <Compass size={14} className="text-accent-300" />
        </div>
        <div className="flex-1">
          <div className="text-xs font-medium">Future Self</div>
          <div className="text-[10px] text-ink-400">Vision · identity · alignment</div>
        </div>
      </button>

      <button
        onClick={() => { setLockInOpen(true); onNavigate?.(); }}
        className="card p-3 mb-4 text-left group hover:border-accent-500/40 transition flex items-center gap-3"
      >
        <div className="size-8 rounded-lg bg-accent-500/15 grid place-items-center">
          <Lock size={14} className="text-accent-300" />
        </div>
        <div className="flex-1">
          <div className="text-xs font-medium">Lock-In Mode</div>
          <div className="text-[10px] text-ink-400">Distraction-free execution</div>
        </div>
      </button>

      {habits.length > 0 && (
        <section className="mb-5">
          <SidebarHeader icon={<Flame size={12} />} title="Streaks" />
          <ul className="space-y-0.5">
            {habits.slice(0, 5).map((h) => {
              const s = streakFor(h.id, today);
              return (
                <li key={h.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/5 transition">
                  <span className="text-base">{h.emoji}</span>
                  <span className="text-xs flex-1 truncate">{h.name}</span>
                  <span className={cn('text-[11px] tabular-nums', s > 0 ? 'text-accent-300' : 'text-ink-400')}>
                    {s}d
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mb-5">
        <SidebarHeader icon={<Filter size={12} />} title="Sticker filters" />
        <div className="flex flex-wrap gap-1.5">
          {STICKERS.slice(0, 10).map((s) => {
            const active = filter === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setFilter(active ? null : s.id)}
                className={cn(
                  'chip transition-all',
                  active && 'border-accent-500/60 bg-accent-500/15 text-accent-100',
                )}
              >
                <span style={{ color: s.color }}>●</span>
                <span className="text-[10px]">{s.label}</span>
              </button>
            );
          })}
        </div>
        {filter && (
          <div className="mt-3 text-[11px] text-ink-300 max-h-32 overflow-y-auto">
            {dayList
              .filter((d) => d.stickerIds.includes(filter))
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 8)
              .map((d) => (
                <button
                  key={d.date}
                  onClick={() => { openWorkspace(d.date); onNavigate?.(); }}
                  className="block w-full text-left py-1 px-2 rounded-md hover:bg-white/5"
                >
                  {fmtShortDate(fromKey(d.date))}
                </button>
              ))}
          </div>
        )}
      </section>

      <ListSection
        icon={<Pin size={12} />}
        title="Pinned days"
        empty="Pin a day from its workspace"
        items={pinned.slice(0, 5).map((d) => ({
          key: d.date,
          label: fmtShortDate(fromKey(d.date)),
          sub: d.stickerIds.slice(0, 3).map((id) => stickerById(id)?.emoji).join(' '),
          onClick: () => { openWorkspace(d.date); onNavigate?.(); },
        }))}
      />

      <ListSection
        icon={<Heart size={12} />}
        title="Favorites"
        empty="Mark days you want to revisit"
        items={favorites.slice(0, 5).map((d) => ({
          key: d.date,
          label: fmtShortDate(fromKey(d.date)),
          sub: d.stickerIds.slice(0, 3).map((id) => stickerById(id)?.emoji).join(' '),
          onClick: () => { openWorkspace(d.date); onNavigate?.(); },
        }))}
      />

      <section className="mb-5">
        <SidebarHeader icon={<ImageIcon size={12} />} title="Recent uploads" />
        {recentUploads.length === 0 ? (
          <EmptyHint>Upload images, videos, PDFs</EmptyHint>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {recentUploads.map((m) => (
              <button
                key={m.id}
                onClick={() => { openWorkspace(m.date); onNavigate?.(); }}
                className="relative aspect-square rounded-lg overflow-hidden bg-ink-800 border border-white/5 hover:border-accent-500/40 transition group"
                title={m.name}
              >
                {m.kind === 'image' && (
                  <img src={m.dataUrl || m.url} alt="" className="object-cover w-full h-full group-hover:scale-105 transition" />
                )}
                {m.kind === 'video' && (
                  <div className="grid place-items-center h-full text-[10px] text-ink-300">🎬</div>
                )}
                {m.kind === 'pdf' && (
                  <div className="grid place-items-center h-full text-[10px] text-ink-300">
                    <FileText size={16} />
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="mt-auto pt-4 space-y-2">
        {supabaseEnabled && email && (
          <div className="p-2.5 rounded-xl bg-white/[0.025] border border-white/[0.05] flex items-center gap-2">
            <div className="size-7 rounded-lg bg-accent-500/15 grid place-items-center text-[11px] font-semibold text-accent-200 uppercase shrink-0">
              {email[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-ink-100 truncate">{email}</div>
              <div className="text-[9px] text-ink-400 flex items-center gap-1">
                {syncing ? (
                  <><Cloud size={9} className="animate-pulse text-accent-400" /> syncing…</>
                ) : (
                  <><Cloud size={9} className="text-accent-400" /> synced</>
                )}
              </div>
            </div>
            <button
              onClick={async () => {
                if (!(await askConfirm('Sign out from this device?', 'Sign out'))) return;
                await signOut();
                onNavigate?.();
              }}
              className="p-1.5 rounded-lg hover:bg-white/10 text-ink-300 hover:text-white transition shrink-0"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut size={13} />
            </button>
          </div>
        )}
        <div className="text-[10px] text-ink-400 flex items-center gap-1.5 px-1">
          {supabaseEnabled ? (
            <><Cloud size={9} className="text-accent-400" /> Cloud sync · end-to-end private</>
          ) : (
            <><CloudOff size={9} /> Local-only · no cloud configured</>
          )}
        </div>
      </div>
    </div>
  );
}

function SidebarHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-ink-400 mb-2">
      {icon} <span>{title}</span>
    </div>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] text-ink-400 italic px-1">{children}</div>;
}

function ListSection({
  icon, title, items, empty,
}: {
  icon: React.ReactNode;
  title: string;
  empty: string;
  items: { key: string; label: string; sub?: string; onClick: () => void }[];
}) {
  return (
    <section className="mb-5">
      <SidebarHeader icon={icon} title={title} />
      {items.length === 0 ? (
        <EmptyHint>{empty}</EmptyHint>
      ) : (
        <ul className="space-y-0.5">
          {items.map((it) => (
            <li key={it.key}>
              <button
                onClick={it.onClick}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/5 text-left transition"
              >
                <span className="text-xs text-ink-100">{it.label}</span>
                {it.sub && <span className="text-[11px] opacity-80">{it.sub}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
