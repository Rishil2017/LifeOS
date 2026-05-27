import type { Mood } from '@/types';

export const MOODS: { id: Mood; label: string; emoji: string; color: string }[] = [
  { id: 'amazing', label: 'Amazing', emoji: '🤩', color: '#fbbf24' },
  { id: 'great',   label: 'Great',   emoji: '😄', color: '#22c55e' },
  { id: 'good',    label: 'Good',    emoji: '🙂', color: '#10b981' },
  { id: 'okay',    label: 'Okay',    emoji: '😐', color: '#64748b' },
  { id: 'meh',     label: 'Meh',     emoji: '😕', color: '#a78bfa' },
  { id: 'low',     label: 'Low',     emoji: '😔', color: '#6366f1' },
  { id: 'rough',   label: 'Rough',   emoji: '😣', color: '#ef4444' },
];

export const moodById = (id?: Mood) => MOODS.find((m) => m.id === id);
