// Single-user personal Life OS. Dates use ISO YYYY-MM-DD strings everywhere.
export type DateKey = string;

export type Priority = 'low' | 'med' | 'high';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  priority: Priority;
  createdAt: number;
}

export interface Target {
  id: string;
  label: string;
  progress: number; // 0-100
  unit?: string;
  done: boolean;
}

export type MediaKind = 'image' | 'video' | 'pdf' | 'file';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  name: string;
  url: string;
  size?: number;
  mime?: string;
  addedAt: number;
  dataUrl?: string;
}

export interface LinkItem {
  id: string;
  url: string;
  title?: string;
  description?: string;
  favicon?: string;
  addedAt: number;
}

export interface Sticker {
  id: string;
  label: string;
  color: string;
  emoji?: string;
}

export type Mood =
  | 'amazing'
  | 'great'
  | 'good'
  | 'okay'
  | 'meh'
  | 'low'
  | 'rough';

export interface TimelineEvent {
  id: string;
  time: string;
  title: string;
  note?: string;
}

export interface Reflection {
  wins: string;
  learned: string;
  grateful: string;
}

export interface DayData {
  date: DateKey;
  notesHtml: string;
  tasks: Task[];
  targets: Target[];
  media: MediaItem[];
  links: LinkItem[];
  stickerIds: string[];
  mood?: Mood;
  timeline: TimelineEvent[];
  pinned?: boolean;
  favorite?: boolean;
  reflection?: Reflection;
  focusMinutes?: number;
  updatedAt: number;
}

export type ViewMode = 'dashboard' | 'month' | 'week' | 'agenda';

// ---- Habits ----
export interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  createdAt: number;
  archived?: boolean;
}

// Key format: `${habitId}:${date}` — presence in the record means "done".
export type HabitLogs = Record<string, true>;

// ---- App preferences ----
export type AccentTheme = 'purple' | 'blue' | 'emerald' | 'rose' | 'amber';

export interface AppPrefs {
  accent: AccentTheme;
  defaultView: ViewMode;
}
