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
  // Optional night-reflection prompts (Future Self alignment).
  movedCloser?: string;
  distracted?: string;
  proud?: string;
  improveTomorrow?: string;
}

// ---- 369 Future Self Alignment System --------------------------------------
//
// A re-imagined take on the classic 369 manifestation method:
//   Morning (3)  — three concrete intentions for today
//   Afternoon (6) — six alignment-check sliders (0-100)
//   Night (9)    — nine guided reflection prompts
//
// Stored per day so streaks, consistency and alignment can be computed across
// any range. Prompts for afternoon + night are fixed (curated, not user-
// authored) so the experience stays focused and never sliding into cliché.

export interface ThreeSixNineIntention {
  id: string;       // matches the slot index ('m-0' / 'm-1' / 'm-2')
  text: string;
  done: boolean;
}

export interface ThreeSixNineCheck {
  id: string;       // 'a-0' .. 'a-5'
  value: number;    // 0-100 — slider position
  answered: boolean;
}

export interface ThreeSixNineReflection {
  id: string;       // 'n-0' .. 'n-8'
  response: string;
}

export interface ThreeSixNineEntry {
  intentions: ThreeSixNineIntention[];
  alignment: ThreeSixNineCheck[];
  reflections: ThreeSixNineReflection[];
  /** Set when all 18 fields are completed. */
  completedAt?: number;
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
  /** Daily 369 alignment ritual entry. */
  threeSixNine?: ThreeSixNineEntry;
  /** tldraw store snapshot (serialized JSON). `any` because tldraw's snapshot
   *  type changes between versions and we want forward compatibility. */
  drawing?: any;
  /** Set on days created by the built-in showcase data, so "Clear demo" can remove only those. */
  isDemo?: boolean;
  updatedAt: number;
}

export type ViewMode = 'dashboard' | 'month' | 'week' | 'agenda' | 'future';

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

// ---- Future Self system ----
// Stored inside AppPrefs.futureSelf as a single JSON blob so it syncs through
// the existing user_prefs row without new tables.

export type MilestoneCategory =
  | 'fitness' | 'financial' | 'business' | 'lifestyle' | 'skill' | 'personal' | 'other';

export type MilestoneStatus = 'pending' | 'active' | 'done';

export interface Milestone {
  id: string;
  title: string;
  description?: string;
  category: MilestoneCategory;
  targetDate: DateKey;
  status: MilestoneStatus;
  progress: number; // 0–100
  proofUrls?: string[];
  createdAt: number;
  completedAt?: number;
}

export interface IdentityStatement {
  id: string;
  text: string;
  pinned?: boolean;
  createdAt: number;
}

export type VisionItemType = 'image' | 'text';

// 17 curated Google-Fonts-backed families, grouped by style.
export type TextFontFamily =
  | 'serif' | 'playfair' | 'dmSerif' | 'cormorant' | 'crimson' | 'lora'
  | 'sans' | 'spaceGrotesk' | 'manrope' | 'outfit'
  | 'bebas' | 'anton' | 'archivoBlack'
  | 'caveat' | 'dancing' | 'allura'
  | 'jetbrains' | 'spaceMono';

export type TextAlign = 'left' | 'center' | 'right';
export type TextBackground = 'none' | 'glass' | 'solid';

export interface TextStyle {
  fontFamily?: TextFontFamily;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  align?: TextAlign;
  color?: string;
  bg?: TextBackground;
  bgColor?: string;
  /** Multiplier on the auto-scaled font size, 0.5–2.5. Default 1. */
  fontScale?: number;
  /** Letter spacing in em, -0.05 to 0.35. Default 0. */
  letterSpacing?: number;
  /** Soft drop shadow toggle for readability over busy backgrounds. */
  shadow?: boolean;
}

export interface VisionItem {
  id: string;
  type: VisionItemType;
  url?: string;        // for images: Supabase Storage URL (or data: URL fallback)
  text?: string;       // for text cards
  label?: string;      // optional caption
  // Position + size in % of the board (0–100). Lets the board scale
  // responsively without losing the user's layout.
  x: number;
  y: number;
  w: number;
  h: number;
  rotation?: number;
  accent?: string;     // optional text-card color
  addedAt: number;

  // ---- Enhancements ----
  /** Background-removed image — render as a free-floating cutout with a soft
   *  drop shadow and no rectangular container. */
  cutout?: boolean;
  /** Stacking order. Larger = on top. Defaults to insertion order. */
  zIndex?: number;
  /** Locked items can't be dragged, resized or rotated until unlocked. */
  locked?: boolean;
  /** Per-item text styling (only meaningful when type === 'text'). */
  textStyle?: TextStyle;
}

export interface ProofMoment {
  id: string;
  title: string;
  description?: string;
  url?: string;             // image URL (optional — text-only proofs allowed)
  category?: MilestoneCategory;
  achievedOn: DateKey;
  createdAt: number;
}

export interface FutureSelfData {
  targetYear?: number;
  identityName?: string;     // e.g. "Future Me", "Disciplined Trader"
  vision?: string;           // 1–2 sentence headline vision
  visionItems: VisionItem[];
  identityStatements: IdentityStatement[];
  milestones: Milestone[];
  proofs: ProofMoment[];
}

// ---- App preferences ----
export type AccentTheme =
  | 'purple' | 'blue' | 'emerald' | 'rose' | 'amber'
  | 'sunset' | 'aurora' | 'midnight' | 'crimson' | 'stealth'
  | 'custom';

export interface CustomAccent {
  mode: 'solid' | 'gradient';
  color1: string;        // hex, e.g. "#a855f7"
  color2?: string;       // hex, only when mode === 'gradient'
}

export type WallpaperType =
  | 'default'   // existing accent radial blobs
  | 'noir'      // pure deep dark, no accent wash
  | 'mesh'      // multi-color mesh gradient (uses accent)
  | 'aurora'    // flowing color streams
  | 'grid'      // subtle dot grid
  | 'stars'     // radial starfield
  | 'custom';   // user-uploaded image

export interface WallpaperConfig {
  type: WallpaperType;
  customUrl?: string;    // when type === 'custom'
  dim: number;           // 0–100 overlay darkness (default 35)
  blur: number;          // 0–24 px image blur (default 0)
}

export interface AppPrefs {
  accent: AccentTheme;
  defaultView: ViewMode;
  futureSelf?: FutureSelfData;
  customAccent?: CustomAccent;
  wallpaper?: WallpaperConfig;
  /** Per-month tldraw sketches overlayed on the Month view. Key = "YYYY-MM". */
  monthDrawings?: Record<string, any>;
}
