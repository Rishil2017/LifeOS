import { useDayStore } from '@/store/DayStore';
import { Sparkles, Lightbulb, Heart } from 'lucide-react';

const PROMPTS = [
  { key: 'wins',     icon: Sparkles,  label: 'Wins today',     placeholder: 'What went well, no matter how small?' },
  { key: 'learned',  icon: Lightbulb, label: 'What I learned', placeholder: 'A lesson, an insight, a surprise…' },
  { key: 'grateful', icon: Heart,     label: 'Grateful for',   placeholder: 'Anything — a person, a moment, a sip of coffee.' },
] as const;

export function ReflectionPanel() {
  const { selectedDate, getDay, updateDay } = useDayStore();
  const day = getDay(selectedDate);
  const r = day.reflection ?? { wins: '', learned: '', grateful: '' };

  function patch(key: keyof typeof r, value: string) {
    updateDay(selectedDate, (d) => ({
      ...d,
      reflection: { ...(d.reflection ?? { wins: '', learned: '', grateful: '' }), [key]: value },
    }));
  }

  return (
    <div className="grid md:grid-cols-3 gap-3">
      {PROMPTS.map((p) => {
        const Icon = p.icon;
        return (
          <div key={p.key} className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Icon size={13} className="text-accent-400" />
              <div className="text-[10px] uppercase tracking-[0.18em] text-ink-400">{p.label}</div>
            </div>
            <textarea
              value={r[p.key]}
              onChange={(e) => patch(p.key, e.target.value)}
              placeholder={p.placeholder}
              rows={3}
              className="w-full bg-transparent resize-none outline-none text-sm placeholder:text-ink-400/70 leading-relaxed"
            />
          </div>
        );
      })}
    </div>
  );
}
