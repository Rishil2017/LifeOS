import { useDayStore } from '@/store/DayStore';
import { Sparkles, Lightbulb, Heart, Target, Shield, Star, Sunrise, Moon } from 'lucide-react';

type ReflectionKey = 'wins' | 'learned' | 'grateful' | 'movedCloser' | 'distracted' | 'proud' | 'improveTomorrow';

const DAY_PROMPTS: { key: ReflectionKey; icon: typeof Sparkles; label: string; placeholder: string }[] = [
  { key: 'wins',     icon: Sparkles,  label: 'Wins today',     placeholder: 'What went well, no matter how small?' },
  { key: 'learned',  icon: Lightbulb, label: 'What I learned', placeholder: 'A lesson, an insight, a surprise…' },
  { key: 'grateful', icon: Heart,     label: 'Grateful for',   placeholder: 'Anything — a person, a moment, a sip of coffee.' },
];

const NIGHT_PROMPTS: { key: ReflectionKey; icon: typeof Sparkles; label: string; placeholder: string }[] = [
  { key: 'movedCloser',     icon: Target, label: 'Moved me closer',     placeholder: 'What action today actually pulled you toward your future self?' },
  { key: 'distracted',      icon: Shield, label: 'Distracted me',       placeholder: 'What pulled you off track? Name it to defuse it.' },
  { key: 'proud',           icon: Star,   label: 'Made me proud',       placeholder: 'A moment of effort, restraint, or follow-through worth remembering.' },
  { key: 'improveTomorrow', icon: Sunrise, label: 'Improve tomorrow',   placeholder: 'One specific thing you’ll do differently. Concrete, not abstract.' },
];

function emptyReflection() {
  return { wins: '', learned: '', grateful: '' };
}

export function ReflectionPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const r = { ...emptyReflection(), ...(day.reflection ?? {}) } as Record<ReflectionKey, string>;

  function patch(key: ReflectionKey, value: string) {
    updateDay(selectedDate, (d) => ({
      ...d,
      reflection: { ...emptyReflection(), ...(d.reflection ?? {}), [key]: value },
    }));
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400 mb-2 flex items-center gap-1.5">
          <Sunrise size={11} /> Day reflection
        </div>
        <div className="grid md:grid-cols-3 gap-3">
          {DAY_PROMPTS.map((p) => (
            <PromptCard key={p.key} prompt={p} value={r[p.key] ?? ''} onChange={(v) => patch(p.key, v)} />
          ))}
        </div>
      </div>

      <div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-accent-300/80 mb-2 flex items-center gap-1.5">
          <Moon size={11} /> Night reflection · Future-self alignment
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          {NIGHT_PROMPTS.map((p) => (
            <PromptCard key={p.key} prompt={p} value={r[p.key] ?? ''} onChange={(v) => patch(p.key, v)} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PromptCard({
  prompt,
  value,
  onChange,
}: {
  prompt: { icon: typeof Sparkles; label: string; placeholder: string };
  value: string;
  onChange: (v: string) => void;
}) {
  const Icon = prompt.icon;
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={13} className="text-accent-400" />
        <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">{prompt.label}</div>
      </div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={prompt.placeholder}
        rows={3}
        className="w-full bg-transparent resize-none outline-none text-sm placeholder:text-ink-400/70 leading-relaxed"
      />
    </div>
  );
}
