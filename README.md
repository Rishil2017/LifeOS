# Life OS — Personal Calendar.

A premium, single-user "Life Operating System": calendar + journal + daily planner in one elegant dark-themed web app. Click any day to open a full workspace with rich-text notes, tasks, targets, media, links, stickers, mood, and a timeline. Everything auto-saves.

> **Personal use only.** This is not a SaaS or multi-user app. Just for you.

---

## Tech

- **Vite + React + TypeScript** (static SPA, no backend)
- **TailwindCSS** with a custom matte-dark theme & glassmorphism
- **Framer Motion** for transitions and micro-interactions
- **TipTap** for the rich-text editor
- **Supabase** (optional) for cross-device sync, falling back to `localStorage`

---

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`). The app runs entirely on the client; no setup needed to start using it.

---

## Build & deploy to Netlify (drag-and-drop)

```bash
npm install
npm run build
```

Then:

1. Open <https://app.netlify.com/drop>
2. Drag the generated **`dist/`** folder onto the page
3. Your Life OS is live in seconds

The included `netlify.toml` also lets Netlify build automatically if you connect a Git repo (`npm run build` → publishes `dist/`).

---

## Optional: Supabase cloud sync

The app works fully offline. If you want your days synced across devices:

1. Create a project at <https://supabase.com>.
2. In the SQL editor, run the contents of [`supabase-schema.sql`](./supabase-schema.sql).
3. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Rebuild (`npm run build`) and redeploy.

When env vars are set, every write to a day also upserts to a `days` table; reads hydrate the local cache from the cloud on app start.

> Local-first stays the default — every interaction is instant; cloud sync happens in the background and survives offline edits.

---

## Project layout

```
src/
  App.tsx                  App entry, wraps store
  main.tsx                 Vite bootstrap
  index.css                Theme, scrollbars, glass utilities, TipTap styles
  types/                   Shared TypeScript types
  lib/
    date.ts                Calendar / date helpers
    storage.ts             Local-first storage with Supabase mirror
    supabase.ts            Lazy Supabase client (null when env unset)
    stickers.ts            Sticker catalog
    mood.ts                Mood catalog
    utils.ts               cn(), formatBytes(), fileToDataUrl(), debounce
  store/DayStore.tsx       React context + actions, keyboard shortcuts
  components/
    AppShell.tsx           Layout (sidebar + main + workspace + overlays)
    Topbar.tsx             Month nav, view switcher, search/capture buttons
    Sidebar.tsx            Mini calendar, sticker filters, pinned, favorites, uploads
    MiniCalendar.tsx       Compact month picker
    SearchPalette.tsx      ⌘K cross-day search
    QuickCapture.tsx       ⌘N fast capture (note / task / link / sticker / image)
    calendar/
      MonthView.tsx        Animated month grid
      WeekView.tsx         7-card week view
      AgendaView.tsx       Chronological list of populated days
      DayCell.tsx          Single-cell tile with stickers, mood, completion bar
    day/
      DayWorkspace.tsx     Sliding workspace shell
      NotesEditor.tsx      TipTap editor + toolbar
      TasksPanel.tsx       Tasks with priority & progress
      TargetsPanel.tsx     Targets / goals with progress sliders
      MediaPanel.tsx       Drag-drop images / videos / PDFs + fullscreen preview
      LinksPanel.tsx       Link cards with favicons
      StickersPanel.tsx    Toggleable sticker palette
      MoodPanel.tsx        7-point mood picker
      TimelinePanel.tsx    Time-stamped events
      SnapshotPanel.tsx    Auto daily summary
```

---

## Keyboard shortcuts

| Shortcut | Action |
| -------- | ------ |
| `⌘K` / `Ctrl K` | Open global search |
| `⌘N` / `Ctrl N` | Open quick capture |
| `Esc` | Close any overlay |
| `↑ ↓ ↵` | Navigate search results |

---

## Design system

- **Background:** layered radial gradients on `#0a0a0f`
- **Surfaces:** translucent white over background + `backdrop-blur-2xl`
- **Accent:** `#9234ea` (purple-600) with `#a855f7` highlights
- **Typography:** Inter for UI, Instrument Serif for date titles
- **Motion:** spring + cubic-bezier `[0.16, 1, 0.3, 1]` for premium ease-out

---

## Implementation notes

- **Custom calendar grid** instead of FullCalendar — purpose-built for the look-and-feel and dramatically more polished. The grid uses `date-fns` and is fully responsive.
- **Local-first storage** — every edit writes to `localStorage` immediately; Supabase upserts run in the background and are safely skipped when env vars are unset.
- **Media uploads** are persisted as data URLs so they survive reloads even without Supabase storage. For large media collections, plug in a Supabase storage bucket in `MediaPanel.tsx`.
- **Future-ready hooks** — the `DayData` schema includes optional fields (mood, timeline, pinned, favorite) that downstream features (AI summaries, OCR, voice notes, analytics, reminders) can layer on without breaking persistence.

Enjoy your Life OS. ✦
