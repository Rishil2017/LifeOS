<div align="center">

<img src="public/logo.png" width="120" height="120" alt="Life OS logo" />

# Life OS

### Your calendar, journal and daily planner in one beautiful, private workspace.

Click any day and it opens into a full workspace: notes, tasks, goals, habits, mood, photos, a timeline, a sketchbook and an evening reflection. Everything saves instantly, on your own device.

[![Live demo](https://img.shields.io/badge/Live%20demo-open%20app-a855f7?style=for-the-badge)](https://rishil2017.github.io/LifeOS/)
[![Run locally](https://img.shields.io/badge/Run%20locally-3%20commands-111?style=for-the-badge)](#-run-it-on-your-computer)

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646cff?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-f97316)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-support-ffdd00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/rishil)

<img src="docs/screenshots/dashboard.png" alt="Life OS dashboard" width="100%" />

</div>

---

## ✨ Why Life OS?

Most people keep their life in five apps: a calendar, a notes app, a to-do list, a habit tracker and a journal. None of them talk to each other, so you never see the whole picture of a day.

**Life OS puts every day in one place.** Open any date and see what you planned, what you did, how you felt and what you learned.

| | Benefit |
|---|---|
| 🧠 **One place for every day** | Notes, tasks, goals, photos, links, mood and reflection live together on the date they happened. |
| 🔒 **Private by default** | No account, no server, no tracking. Your data stays in your browser unless you turn on cloud sync. |
| ⚡ **Instant** | Every keystroke saves locally. It works offline and opens in under a second. |
| 🔥 **Builds habits** | Streaks, a year heatmap and a weekly review show your consistency at a glance. |
| 🎯 **Keeps you focused** | Lock-In Mode and a focus timer hide everything except today's priorities. |
| 🌱 **Connects today to your goals** | The Future Self board links your daily actions to the person you want to become. |
| 🆓 **Free and open source** | MIT licensed. Fork it, change it, host it yourself. |

<div align="center">
<img src="docs/screenshots/demo.gif" alt="Life OS in action: dashboard, month view, a day workspace and Future Self" width="100%" />
</div>

---

## 📸 Tour

### Calendar that shows your life, not just your meetings
Month, week and agenda views. Every day cell shows its mood, stickers, task progress and a photo from that day.

<img src="docs/screenshots/month.png" alt="Month view with photos, moods and stickers on each day" width="100%" />

### A full workspace for every day
Click a day to open rich-text notes, tasks with priorities, goals with progress bars, habits, mood and stickers.

<img src="docs/screenshots/day-workspace.png" alt="Day workspace with mood, stickers, habits and notes" width="100%" />

<table>
<tr>
<td width="50%"><b>Photos, files and links</b><br/>Drop in images, videos or PDFs and save links with previews.<br/><br/><img src="docs/screenshots/day-media.png" alt="Media and links panel" /></td>
<td width="50%"><b>Evening reflection</b><br/>Wins, lessons, gratitude and what to improve tomorrow.<br/><br/><img src="docs/screenshots/day-reflection.png" alt="Daily reflection panel" /></td>
</tr>
<tr>
<td width="50%"><b>Weekly review</b><br/>Moods, habit completion, focus minutes and reflections for the whole week.<br/><br/><img src="docs/screenshots/weekly-review.png" alt="Weekly review" /></td>
<td width="50%"><b>Lock-In Mode</b><br/>A distraction-free screen with your identity statement, top priorities and a focus timer.<br/><br/><img src="docs/screenshots/lock-in.png" alt="Lock-In Mode" /></td>
</tr>
<tr>
<td width="50%"><b>Future Self</b><br/>A vision board, identity statements, milestones and a daily 3·6·9 alignment ritual.<br/><br/><img src="docs/screenshots/future-self.png" alt="Future Self view" /></td>
<td width="50%"><b>Works on your phone</b><br/>Fully responsive layout for mobile and tablet.<br/><br/><img src="docs/screenshots/mobile.png" alt="Life OS on a phone" width="60%" /></td>
</tr>
</table>

---

## 🧩 Features

**Calendar**
- Month, week, agenda and "today" dashboard views
- Mini calendar, jump to today with <kbd>T</kbd>
- Sketch directly on the month grid

**Daily workspace**
- Rich-text notes (headings, lists, checklists, highlights, quotes, code)
- Tasks with priorities and a completion bar
- Targets and goals with progress sliders
- 7-point mood tracker and 15 stickers (win, loss, focused, gym, family…)
- Habit check-ins with streaks
- Photos, videos, PDFs and link cards
- Time-stamped timeline of the day
- Sketchbook for handwritten notes and drawings
- Morning and evening reflection prompts

**Dashboard and insights**
- Daily hero with progress ring and streak
- Activity heatmap for the last 12 months
- Habit tracker, upcoming 7 days, 30-day stats
- "On this day" memories
- Weekly review: moods, habits, focus minutes, reflections

**Focus and goals**
- Lock-In Mode and a Pomodoro-style focus timer
- Future Self: vision board, identity statements, milestones, proof gallery, reality-alignment score
- 3·6·9 daily intention ritual and visualization mode

**Comfort**
- <kbd>⌘</kbd><kbd>K</kbd> search across every day, <kbd>⌘</kbd><kbd>N</kbd> quick capture
- 10 theme colors, a custom accent builder and wallpapers
- Built-in sample month so you can explore before writing anything
- Optional cloud sync across devices with Supabase

---

## 🚀 Run it on your computer

You only need **Node.js**. No database, no account, no API keys.

### Quick start (if you already use Node)

```bash
git clone https://github.com/Rishil2017/LifeOS.git
cd LifeOS
npm install
npm run dev
```

Then open **http://localhost:5173** in your browser. That's it.

### Step by step (first time using Node)

1. **Install Node.js**
   Download the **LTS** version from [nodejs.org](https://nodejs.org) and install it like any other app (Node 18 or newer).

2. **Download Life OS**
   Click the green **Code** button at the top of this page → **Download ZIP**, then unzip it.
   *(Or use `git clone` as shown above.)*

3. **Open a terminal in the folder**
   - **Windows:** open the unzipped folder, click the address bar, type `cmd` and press Enter.
   - **Mac:** right-click the folder → **New Terminal at Folder**.

4. **Install and start**
   ```bash
   npm install
   npm run dev
   ```
   The first `npm install` takes a minute or two.

5. **Open the app**
   Go to **http://localhost:5173**. Click **Open today's workspace** and start writing.

> 💡 Your data is saved in the browser you use. Keep using the same browser, or turn on [cloud sync](#%EF%B8%8F-optional-sync-across-devices) to use it on several devices.

To stop the app, press <kbd>Ctrl</kbd> + <kbd>C</kbd> in the terminal. To start it again later, run `npm run dev` in the same folder.

---

## 🌐 Put it online (free)

Build the app once:

```bash
npm run build
```

This creates a `dist/` folder you can host anywhere:

| Host | How |
|---|---|
| **Netlify** | Drag the `dist/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop). `netlify.toml` is included for Git deploys. |
| **Vercel** | Import the repo at [vercel.com/new](https://vercel.com/new). Build command `npm run build`, output `dist`. |
| **GitHub Pages** | Fork the repo, then **Settings → Pages → Source: GitHub Actions**. The included workflow deploys every push to `main`. |

---

## ☁️ Optional: sync across devices

Life OS works fully offline. To sync your days between phone and laptop:

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the contents of [`supabase-schema.sql`](./supabase-schema.sql) and click **Run**.
3. In **Project Settings → API**, copy the project URL and the `anon` public key.
4. Copy `.env.example` to `.env` and fill them in:
   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
5. Restart `npm run dev` (or rebuild and redeploy).

Life OS then shows a sign-in screen: create an account with your email and a password the first time, then sign in on each device. Every change is still saved locally first and synced in the background, so the app stays instant and works offline.

> Never commit your `.env` file. It is already listed in `.gitignore`.

---

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>K</kbd> | Search across every day |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>N</kbd> | Quick capture (note, task, link, sticker, image) |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>F</kbd> | Toggle focus mode |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>L</kbd> | Toggle Lock-In Mode |
| <kbd>T</kbd> | Jump to today |
| <kbd>?</kbd> | Show all shortcuts |
| <kbd>Esc</kbd> | Close any overlay |
| <kbd>Space</kbd> | Pause or resume the focus timer |

---

## 🛠️ Tech stack

| Area | Tools |
|---|---|
| App | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, custom dark glass theme, Framer Motion |
| Editor | TipTap |
| Drawing | tldraw |
| Dates | date-fns |
| Storage | localStorage (local-first), optional Supabase (Postgres + Auth + Storage) |

### Project structure

```
src/
  components/
    calendar/     Month, week and agenda views, day cells
    dashboard/    Hero, heatmap, habits, stats, memories
    day/          The day workspace and its panels
    future/       Future Self, vision board, 3·6·9, Lock-In Mode
    focus/        Focus timer
    settings/     Themes, wallpaper, account
  lib/            Storage, dates, stickers, moods, sample data
  store/          App state (DayStore)
  types/          Shared TypeScript types
public/demo/      Images used by the sample month
supabase-schema.sql   Tables for optional cloud sync
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app at localhost:5173 with live reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built app locally |
| `npm run typecheck` | Type-check only |

---

## 🗺️ Roadmap

- [ ] Export and import all data (JSON / Markdown)
- [ ] Installable app (PWA) with offline icon
- [ ] Reminders and notifications
- [ ] Trade journal module with R-multiple stats
- [ ] Recurring tasks and habits schedule

Ideas are welcome in [Issues](https://github.com/Rishil2017/LifeOS/issues).

---

## 🤝 Contributing

1. Fork the repo and create a branch: `git checkout -b feature/my-idea`
2. Make your change and run `npm run typecheck`
3. Open a pull request with a short description and a screenshot

Bug reports and feature requests are just as welcome.

---

## ☕ Support

Life OS is free, open source and has no ads or tracking. If it helps you plan better days, you can support its development:

<a href="https://buymeacoffee.com/rishil"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-%E2%98%95-ffdd00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy Me a Coffee" /></a>

Starring the repo and sharing it with a friend helps too.

---

## 📄 License

[MIT](./LICENSE). Free for personal and commercial use.

Third-party notes:
- The sketchbook uses [tldraw](https://tldraw.dev) v3, which shows a "made with tldraw" watermark under its own license.
- The vision board's background remover uses [@imgly/background-removal](https://github.com/imgly/background-removal-js) (AGPL-3.0). Check its license before using that feature in a closed-source product.

---

<div align="center">

**If Life OS helps you plan better days, please give it a ⭐. It helps others find it.**

</div>
