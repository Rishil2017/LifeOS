import type {
  DateKey, DayData, FutureSelfData, Habit, HabitLogs, Mood, Priority,
  ThreeSixNineEntry, VisionItem,
} from '@/types';
import { AFTERNOON_PROMPTS, NIGHT_PROMPTS } from './threeSixNine';

// =============================================================================
// April 2026 showcase data. Designed to look like a power user who has been
// using the app daily, with every field populated across all 30 days.
// =============================================================================

export const APRIL_2026_PREFIX = '2026-04';
// Bump this string whenever we want every device to re-run the seed (e.g.
// after adding new fields to the demo). v4 adds Sketchbook indicator markers
// on a handful of days so the new Drawing system shows in calendar cells.
export const DEMO_SEED_KEY = 'lifeos.demo.april2026.v4.seeded';

// Days that should display the drawing indicator (no real snapshot — opens a
// fresh canvas when clicked).
const DEMO_DRAWING_DAYS = new Set([3, 7, 10, 14, 18, 22, 25, 28]);

export function isAprilDemoDate(dateKey: string): boolean {
  return dateKey.startsWith(APRIL_2026_PREFIX);
}

// ----- Deterministic pseudo-random (same output every time) ------------------
function rand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
function pick<T>(arr: T[], seed: number): T {
  return arr[Math.floor(rand(seed) * arr.length)];
}
function pickN<T>(arr: T[], n: number, seed: number): T[] {
  const out: T[] = [];
  const used = new Set<number>();
  let s = seed;
  while (out.length < Math.min(n, arr.length)) {
    const i = Math.floor(rand(s++) * arr.length);
    if (!used.has(i)) { used.add(i); out.push(arr[i]); }
  }
  return out;
}

// ----- Photo pool (public Unsplash hotlinks) --------------------------------
const PHOTOS = {
  workout: [
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80&auto=format',
  ],
  read: [
    'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=800&q=80&auto=format',
  ],
  coffee: [
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&q=80&auto=format',
  ],
  workspace: [
    'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80&auto=format',
  ],
  sunset: [
    'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1419833173245-f59e1b93f9ee?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80&auto=format',
  ],
  travel: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80&auto=format',
  ],
  food: [
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=800&q=80&auto=format',
  ],
  nature: [
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80&auto=format',
  ],
  car: [
    'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&q=80&auto=format',
  ],
  watch: [
    'https://images.unsplash.com/photo-1547036346-7baa9d61c4ee?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&q=80&auto=format',
  ],
};

// ----- Note templates (varied per day) ---------------------------------------
const NOTE_TEMPLATES: string[] = [
  '<h2>Locked in.</h2><p>Started the day with a 6 AM walk + cold shower. Wrote 800 words on the new chapter before opening Slack — that single rule changes everything.</p><p>Shipped the dashboard redesign to staging. Two reviewers gave it the green light by lunch. Small win but the kind that compounds.</p><blockquote>The version of me that finishes is the only one that matters.</blockquote>',
  '<h2>Deep work day.</h2><p>3.5 hours uninterrupted on the auth flow. Phone in the other room. No tabs except docs. The cleanest session I have had this month.</p><ul><li>Migrated the session store</li><li>Wrote unit tests for the magic link path</li><li>Pair review with Aman in the afternoon</li></ul><p>Evening: 30 minutes of Almanack of Naval. <mark>"Earn with your mind, not your time."</mark></p>',
  '<h2>Gym morning · easy build.</h2><p>Upper body. Bench at 87.5kg × 5 — first time hitting it for the full set. Recovery feels good, sleep last night was 7h45m.</p><p>Afternoon was admin-heavy: investor email, two product reviews, payroll check. Nothing exciting, all necessary. Cleared inbox to zero by 6.</p><p>Reading: <em>The Almanack of Naval Ravikant</em> — 18 pages.</p>',
  '<h2>Reset Sunday.</h2><p>Long walk with Mom in the morning, coffee at the new place near the lake. No laptop until 4 PM. Surprisingly clear thinking afterwards.</p><p>Reviewed the week. Three highlights:</p><ol><li>Closed the design system PR</li><li>First $1k cohort cohort member</li><li>Bench PR</li></ol>',
  '<h2>Founder mode.</h2><p>Customer call at 10 AM revealed the third request for the same feature this week. That is signal. Sketched the spec on the wall, sent the rough plan to the team, kicked off design exploration.</p><p>Lunch was rushed. Need to fix that — eating well is leverage.</p><p>Evening: chess for 25 min, sleep by 10:30.</p>',
  '<h2>Slow day, but not lost.</h2><p>Body felt off from yesterday. Skipped morning workout, did a 20 min walk instead. Used the freed time for reading + an honest journal entry.</p><p>Lesson: rest is not failure. Energy is a budget.</p>',
  '<h2>Ship day.</h2><p>v1.4 went live at 4:13 PM. No bugs reported in the first hour. The team celebrated with kombucha and stupid jokes.</p><p>Wrote the changelog. Updated the marketing page. Tomorrow: outreach push.</p><p>Mood: <strong>finished</strong>.</p>',
  '<h2>Reading + walking.</h2><p>Took the meeting on foot. Got 4.2 km in while talking through the funnel numbers with Priya. Productive double-up.</p><p>Finished chapter 7 of <em>Same as Ever</em> by Morgan Housel. The bit on incentives hit hard.</p><p>Bed by 10. Bag packed for tomorrow.</p>',
  '<h2>Tough morning.</h2><p>Woke up at 5:50 to a deluge of Slack from the overnight push. Bug in the email worker, no critical impact but visible. Rolled fix by 6:45, postmortem note before standup.</p><p>Recovered the day with two deep blocks. Felt back in control by 6 PM.</p>',
  '<h2>Pacing well.</h2><p>This week is my best in a while. Habits stacking, sleep consistent, nothing skipped two days in a row.</p><p>Notes to future self:</p><ul><li>Do not break the chain after a win — that is when complacency sneaks in</li><li>Plan Friday afternoon for "loose ends" not new work</li></ul>',
  '<h2>Studio day.</h2><p>Filmed two segments for the new course module. Lighting was off in the first take, fixed for the second. Audio: cleaner than ever — new mic was worth the upgrade.</p><p>Editing tomorrow. Aiming for a Friday cut.</p>',
  '<h2>Family lunch.</h2><p>Took the whole afternoon off — Dad turned 60. Phone in airplane mode the entire time. Best decision of the week.</p><p>Reminder: relationships compound the same way money does. Time invested today, paid back forever.</p>',
  '<h2>Reading day.</h2><p>2 hours with <em>Hyperion</em>. The Priest&apos;s tale always gets me.</p><p>Office in the evening — handled three reviews, wrote a tight spec for the import feature.</p>',
  '<h2>Travel light.</h2><p>Flight to Bangalore for the team off-site. Worked through draft slides on the way. Landed, taxi, hotel, prepped the first session.</p><p>Tomorrow: 9 AM kick-off, full day of strategy + a long dinner.</p>',
  '<h2>Off-site day 1.</h2><p>Whiteboards. Whiteboards everywhere. Three really good ideas surfaced — the kind that change the roadmap.</p><p>Walked back to the hotel with the team. Best company in a long time.</p>',
  '<h2>Off-site day 2.</h2><p>Cleared the backlog, set Q3 OKRs, picked the launch date. Felt the cohesion forming.</p><p>Late dinner. Sleep deprived but happy.</p>',
  '<h2>Travel home.</h2><p>Slept on the flight. Got back to the desk by 4. Caught up on Slack, archived a hundred emails, wrote a thank-you to the team for the off-site.</p>',
  '<h2>Building.</h2><p>Pure execution day. Five tickets closed, two new tests, one perf win (-180ms on the home query). Linear felt like a flywheel today.</p>',
  '<h2>Slow build, steady wins.</h2><p>Wrote the spec for the V2 onboarding. Reviewed designs with Anika. Settled on the path forward.</p><p>Took a walk at 5 to clear the head. Cold air, no music, just thinking.</p>',
  '<h2>Energy day.</h2><p>Slept 8h15m and you can feel it in everything. Workout was a PR. Calls were sharper. Wrote 1,200 words after dinner.</p><p>Sleep is a competitive advantage.</p>',
  '<h2>Mid-month review.</h2><p>15 days in. Habits at 92% completion. Workouts: 11/14. Deep work hours: ~38. Reading: 6 books in progress, 1 finished. Income: ahead of plan by 9%.</p><p>The streaks are doing the work — I just have to keep showing up.</p>',
  '<h2>Customer love.</h2><p>Got the kind of email that you screenshot and pin. A user said the app "changed his Sundays." That is the metric I care about.</p><p>Replied personally. Asked for a 15 min call next week.</p>',
  '<h2>Reset.</h2><p>Took the morning slow. Slept till 7. Read the paper with coffee. Walked.</p><p>By noon I was at the desk and the afternoon was excellent. Sometimes you have to step off the wheel to spin it better.</p>',
  '<h2>Course launch prep.</h2><p>Recorded module 3 + 4. Sound was perfect this time. Editor is going to have a good week.</p><p>Marketing draft ready for review. Mailed it to Aman.</p>',
  '<h2>Heavy lift.</h2><p>Deadlift PR: 142.5kg × 3. Felt the bar fight back. Held the position. Won.</p><p>Recovery walk, big lunch, nap. Built for builders.</p>',
  '<h2>Family dinner.</h2><p>Mom cooked her dal. Talked about plans for Diwali. Phone in the kitchen drawer. Best night of the week.</p>',
  '<h2>Heads-down ship day.</h2><p>Closed three medium features, fixed the perf regression from last week, wrote the changelog. Cleanest commit history of the month.</p><p>Tomorrow: outreach + a couple of demos.</p>',
  '<h2>Demo day.</h2><p>Two product demos. The second one converted on the spot. Sent the contract by 5.</p><p>This is the part of the work I love most — the moment someone gets it.</p>',
  '<h2>Wind down.</h2><p>April closing strong. Last big push tomorrow then end-of-month review.</p><p>Tonight: easy reading, early sleep, no screens after 9.</p>',
  '<h2>End of month.</h2><p>Closed the month with the best metrics of the year so far. Habits 90%+, workouts 22/30, deep work ~76h, books 2 finished + 3 in flight, MRR +18%.</p><p>April was a chapter. May will be the next one.</p>',
];

// ----- Task pools (rotated per day) -----------------------------------------
const TASK_POOLS: string[][] = [
  ['Ship dashboard redesign', 'Review investor email', 'Deep work · 2 hours', 'Walk · 30 min', 'Read · 30 min', 'Inbox to zero', 'Plan tomorrow'],
  ['Pair review with Aman', 'Migrate session store', 'Write unit tests', 'Gym · upper body', 'Reply to Sam', 'Sketch onboarding spec', 'Bed by 10:30'],
  ['Bench press · 5 sets', 'Cohort office hours', 'Outreach · 10 emails', 'Edit module 3', 'Walk after lunch', 'Read 20 pages', 'Sleep 8h'],
  ['Customer call · 10 AM', 'Spec the import feature', 'Push to staging', 'Long walk', 'Pay vendors', 'Plan the week', 'Family time'],
  ['Filming · 2 segments', 'Edit yesterday\'s clips', 'Cardio · 30 min', 'Reply to investor', 'Update landing page', 'Read', 'Cold shower'],
  ['Demo prep', 'Product demo · 11 AM', 'Send contract', 'Stretch session', 'Walk + call with Priya', 'Plan tomorrow', 'Sleep'],
  ['Deep work · 3 hours', 'Fix perf regression', 'Write changelog', 'Coffee with Riya', 'Read', 'Walk', 'Bed by 10'],
];

// ----- Targets pool ----------------------------------------------------------
const TARGET_POOLS: { label: string; progress: number; done: boolean }[][] = [
  [
    { label: 'Gym', progress: 100, done: true },
    { label: 'Deep work 3h', progress: 100, done: true },
    { label: 'Read 30m', progress: 100, done: true },
  ],
  [
    { label: 'Workout', progress: 100, done: true },
    { label: 'Inbox zero', progress: 100, done: true },
    { label: '5 calls', progress: 80, done: false },
    { label: 'Read 30m', progress: 60, done: false },
  ],
  [
    { label: 'Deep work 4h', progress: 100, done: true },
    { label: 'Walk 5km', progress: 100, done: true },
    { label: 'Sleep 8h', progress: 100, done: true },
    { label: 'Journal', progress: 100, done: true },
  ],
  [
    { label: 'Ship feature', progress: 100, done: true },
    { label: 'Gym', progress: 100, done: true },
    { label: 'Read', progress: 50, done: false },
  ],
];

// ----- Timeline pools --------------------------------------------------------
const TIMELINE_POOLS: { time: string; title: string }[][] = [
  [
    { time: '06:00', title: 'Morning walk + cold shower' },
    { time: '07:30', title: 'Deep work block' },
    { time: '11:00', title: 'Standup' },
    { time: '15:00', title: 'Customer call' },
    { time: '19:00', title: 'Reading' },
    { time: '22:00', title: 'Sleep' },
  ],
  [
    { time: '06:30', title: 'Gym · upper body' },
    { time: '09:00', title: 'Deep work · auth flow' },
    { time: '13:00', title: 'Lunch + walk' },
    { time: '17:00', title: 'Team review' },
    { time: '20:00', title: 'Family dinner' },
  ],
  [
    { time: '07:00', title: 'Run · 5 km' },
    { time: '09:30', title: 'Deep work · spec' },
    { time: '12:00', title: 'Product demo' },
    { time: '15:00', title: 'Editing module' },
    { time: '21:00', title: 'Reading' },
  ],
  [
    { time: '08:00', title: 'Coffee + planning' },
    { time: '10:00', title: 'Deep work block' },
    { time: '14:00', title: 'Walk + call' },
    { time: '17:00', title: 'Workout' },
    { time: '20:30', title: 'Slow dinner' },
  ],
];

// ----- Reflections -----------------------------------------------------------
const WINS = [
  'Shipped the dashboard ahead of plan.',
  'Bench PR — 87.5 kg × 5.',
  'Closed first $1k cohort member.',
  'Wrote 1,200 words before noon.',
  'Cleared inbox to zero without distraction.',
  'Had the kind of conversation with the team I will remember in a year.',
  'Said no to a meeting that would have eaten the morning.',
  'Long walk with Dad. Phone was elsewhere.',
];
const LEARNED = [
  'Sleep is the multiplier. Treat it like work.',
  'When I batch admin tasks, the rest of the day frees up.',
  'Customer language is the spec — listen, do not interpret.',
  'A walk solves more problems than a meeting.',
  'The friction is in starting. Five minutes always becomes thirty.',
  'I am best at writing before 10 AM. Protect that window.',
];
const GRATEFUL = [
  'Mom\'s call at lunch.',
  'A team that gets the work.',
  'Coffee with Aman.',
  'The lake near the apartment.',
  'A clean inbox and a quiet evening.',
  'The hour I get back when I do not pick up the phone.',
  'Sleep that feels earned.',
];
const MOVED_CLOSER = [
  'Two hours of pure work on the launch.',
  'Said no to scope creep on the new feature.',
  'Sent the cold email I had been sitting on.',
  'Booked the studio time for next month.',
  'Wrote down what success looks like for Q3.',
];
const DISTRACTED = [
  'Twitter at 3 PM — 22 minutes I cannot get back.',
  'Slack DMs that should have been a Loom.',
  'A 30 min "quick chat" that ran 75.',
  'YouTube rabbit hole after dinner.',
];
const PROUD = [
  'Held the deadlift even when I wanted to drop the bar.',
  'Wrote the reply I almost did not.',
  'Walked when I wanted to scroll.',
  'Asked the hard question on the call.',
];
const IMPROVE = [
  'Tomorrow: phone in the kitchen by 9 PM.',
  'Block 90 min for writing before any meeting.',
  'Skip the second coffee — sleep last night was solid.',
  'Plan tomorrow tonight, not in the morning.',
];

// ----- Mood rotation (mostly good/great for a power user) -------------------
const MOODS: Mood[] = ['great', 'great', 'good', 'great', 'amazing', 'good', 'great', 'okay', 'good', 'great'];

// ----- Sticker pool (existing IDs from lib/stickers.ts) ---------------------
const STICKERS_DAY = ['locked-in', 'focused', 'discipline', 'win', 'success', 'gym', 'reading', 'study', 'content', 'family'];

// ----- Photo categories per day type -----------------------------------------
function photosForDay(day: number): string[] {
  // Rotate categories so the gallery feels varied across the month.
  const cats = Object.values(PHOTOS);
  const a = cats[day % cats.length];
  const b = cats[(day + 3) % cats.length];
  // Most days get 1-2 photos; some days get 3.
  const count = day % 5 === 0 ? 3 : (day % 2 === 0 ? 2 : 1);
  const all = [...a, ...b];
  return pickN(all, count, day * 7);
}

// ----- Link templates --------------------------------------------------------
const LINK_POOL = [
  { url: 'https://www.naval.ai/principles', title: 'naval.ai · Principles' },
  { url: 'https://lennysnewsletter.com', title: 'Lenny\'s Newsletter' },
  { url: 'https://stratechery.com', title: 'Stratechery' },
  { url: 'https://every.to', title: 'every.to' },
  { url: 'https://signalvnoise.com', title: 'Signal v. Noise' },
  { url: 'https://essays.paulgraham.com', title: 'Paul Graham · Essays' },
  { url: 'https://hbr.org/2023/01/the-real-secret-of-thriving-cities', title: 'HBR · The Real Secret of Thriving Cities' },
];

// =============================================================================
// Day generator
// =============================================================================

function dateKey(day: number): DateKey {
  return `2026-04-${day.toString().padStart(2, '0')}`;
}

// ----- 369 demo content ------------------------------------------------------
const DEMO_INTENTIONS: string[][] = [
  ['Ship the dashboard redesign to staging', 'Walk for 30 minutes after lunch', 'Read for 30 minutes before bed'],
  ['Close the auth flow PR', 'Workout · upper body', 'Reply to the 5 oldest emails'],
  ['Write the launch email draft', 'Deep work block · 3 hours', 'Cold shower'],
  ['Record course module 3', 'Run 5 km', 'Family call before 9'],
  ['Two product demos', 'Inbox to zero', 'Sleep before 11'],
  ['Spec the import feature', 'Stretch session', 'Plan tomorrow tonight'],
  ['Customer interviews · 3 calls', 'Workout · legs', 'No phone after 9'],
];

const DEMO_NIGHT_RESPONSES: string[][] = [
  [
    'Wrote the chapter before opening Slack — that single rule changes everything.',
    'Said no to the 5 PM "quick chat" that would have eaten the writing window.',
    'I work better when the phone is in another room — confirmed today.',
    'I am the kind of person who walks toward the hard conversation, not around it.',
    'Booked the studio time for next month — future me will not have to scramble.',
    'Acted: shipped the PR. Avoided: the perf benchmark I keep pushing.',
    'Held the squat at the bottom when I wanted to bail — the rep that matters.',
    'A team that gets the work, and a kitchen that smells like coffee.',
    'Cold draft to the partner I admire. One paragraph. Send it.',
  ],
  [
    'Two hours of pure work on the launch funnel — no tab-switching.',
    'Skipped the second coffee because last night\'s sleep was solid.',
    'Twitter ate 22 minutes I cannot get back. Tomorrow: phone in a drawer.',
    'I underestimate how much energy a tidy desk gives me.',
    'Recorded module 3 — future me will release this course on time.',
    'Acted: customer interviews. Avoided: writing the SOP I keep deferring.',
    'Held the conversation with Aman when it got uncomfortable.',
    'A long walk by the lake, no phone, no destination.',
    'Tomorrow demands the launch email — the rest is noise.',
  ],
  [
    'Wrote 1,200 words before any meeting — the day stayed mine after that.',
    'Walked instead of scrolled when I had 15 minutes to fill.',
    'Slack DMs that should have been a Loom — three of them.',
    'I underestimate compound effort. Three pages a day is a book a season.',
    'Saved the spec to the wiki properly — future me will find it.',
    'Acted: the deadlift PR. Avoided: the inbox review.',
    'Asked the hard question on the customer call.',
    'Mom\'s call at lunch. Unexpected, perfect.',
    'Tomorrow: ship v1.4 before 4 PM, then close the laptop.',
  ],
];

function generate369(day: number): ThreeSixNineEntry {
  const seed = day * 17;
  // Most days fully complete; a few intentionally not (more believable).
  const skipMorning = day === 11 || day === 22;
  const skipAfternoon = day === 5;
  const skipNight = day === 13 || day === 28;

  const intentionsBank = DEMO_INTENTIONS[day % DEMO_INTENTIONS.length];
  const intentions = intentionsBank.map((text, i) => ({
    id: `m-${i}`,
    text: skipMorning && i === 2 ? '' : text,
    done: rand(seed + i) > 0.2,
  }));

  const alignment = AFTERNOON_PROMPTS.map((p, i) => {
    if (skipAfternoon) return { id: p.id, value: 50, answered: false };
    const baseline = 70 + (rand(seed * 31 + i) * 28); // 70..98 mostly
    const value = Math.min(98, Math.max(10, Math.round(baseline)));
    return { id: p.id, value, answered: true };
  });

  const responses = DEMO_NIGHT_RESPONSES[day % DEMO_NIGHT_RESPONSES.length];
  const reflections = NIGHT_PROMPTS.map((p, i) => ({
    id: p.id,
    response: skipNight ? '' : responses[i],
  }));

  const totalFilled =
    intentions.filter((x) => x.text.trim()).length +
    alignment.filter((x) => x.answered).length +
    reflections.filter((x) => x.response.trim()).length;
  const completed = totalFilled === 18;

  return {
    intentions,
    alignment,
    reflections,
    completedAt: completed ? 1743379200000 + day * 86400000 + 80000000 : undefined,
  };
}

function generateDay(day: number): DayData {
  const seed = day;
  const notesHtml = NOTE_TEMPLATES[(day - 1) % NOTE_TEMPLATES.length];

  // Tasks — 4-7 per day, ~75% done.
  const taskTexts = TASK_POOLS[day % TASK_POOLS.length];
  const tasks = taskTexts.map((text, idx) => {
    const done = rand(seed * 10 + idx) > 0.25;
    const priorityRoll = rand(seed * 20 + idx);
    const priority: Priority = priorityRoll < 0.2 ? 'high' : priorityRoll < 0.65 ? 'med' : 'low';
    return {
      id: `t-${day}-${idx}`,
      text,
      done,
      priority,
      createdAt: 1743379200000 + day * 86400000 + idx * 60000,
    };
  });

  // Targets
  const targets = TARGET_POOLS[day % TARGET_POOLS.length].map((t, idx) => ({
    id: `tg-${day}-${idx}`,
    label: t.label,
    progress: t.progress,
    done: t.done,
  }));

  // Stickers
  const stickerIds = pickN(STICKERS_DAY, 2 + (day % 3), seed * 3);

  // Mood
  const mood = MOODS[day % MOODS.length];

  // Timeline
  const timeline = TIMELINE_POOLS[day % TIMELINE_POOLS.length].map((e, idx) => ({
    id: `tl-${day}-${idx}`,
    time: e.time,
    title: e.title,
  }));

  // Media
  const photoUrls = photosForDay(day);
  const media = photoUrls.map((url, idx) => ({
    id: `m-${day}-${idx}`,
    kind: 'image' as const,
    name: `photo-${day}-${idx + 1}.jpg`,
    url,
    size: 240000,
    mime: 'image/jpeg',
    addedAt: 1743379200000 + day * 86400000 + idx * 3600000,
  }));

  // Links — most days get 1, some days 2.
  const linkCount = day % 4 === 0 ? 2 : day % 3 === 0 ? 1 : 0;
  const links = pickN(LINK_POOL, linkCount, seed * 11).map((l, idx) => ({
    id: `l-${day}-${idx}`,
    url: l.url,
    title: l.title,
    addedAt: 1743379200000 + day * 86400000 + idx * 7200000,
  }));

  // Reflection — every day has the day reflection, ~2/3 have night reflection too.
  const reflection: DayData['reflection'] = {
    wins: pick(WINS, seed),
    learned: pick(LEARNED, seed * 2),
    grateful: pick(GRATEFUL, seed * 3),
  };
  if (rand(seed * 4) > 0.33) {
    reflection.movedCloser = pick(MOVED_CLOSER, seed * 5);
    reflection.distracted = pick(DISTRACTED, seed * 6);
    reflection.proud = pick(PROUD, seed * 7);
    reflection.improveTomorrow = pick(IMPROVE, seed * 8);
  }

  // Focus minutes — 50 to 220, leaning higher on weekdays.
  const dow = new Date(dateKey(day)).getDay(); // 0=Sun, 6=Sat
  const baseFocus = dow === 0 ? 45 : dow === 6 ? 60 : 110;
  const focusMinutes = baseFocus + Math.floor(rand(seed * 13) * 90);

  // Pin / favorite a few notable days.
  const pinned = [1, 11, 21, 30].includes(day);
  const favorite = [7, 14, 22, 25, 28].includes(day);

  return {
    date: dateKey(day),
    notesHtml,
    tasks,
    targets,
    media,
    links,
    stickerIds,
    mood,
    timeline,
    pinned,
    favorite,
    reflection,
    focusMinutes,
    threeSixNine: generate369(day),
    // Demo-only marker so a few days show the ✏️ indicator on the calendar.
    // Real tldraw snapshots are far too heavy to mock; the canvas opens
    // fresh when clicked.
    drawing: DEMO_DRAWING_DAYS.has(day) ? { _demo: true } : undefined,
    updatedAt: 1743379200000 + day * 86400000,
  };
}

// =============================================================================
// Habits + logs
// =============================================================================

const DEMO_HABITS: Habit[] = [
  { id: 'h-gym',     name: 'Workout',       emoji: '🏋️',  color: '#f97316', createdAt: 1740000000000 },
  { id: 'h-read',    name: 'Read 30m',      emoji: '📚',  color: '#10b981', createdAt: 1740000000000 },
  { id: 'h-deep',    name: 'Deep work 2h',  emoji: '🎯',  color: '#a855f7', createdAt: 1740000000000 },
  { id: 'h-meditate', name: 'Meditate',     emoji: '🧘',  color: '#3b82f6', createdAt: 1740000000000 },
  { id: 'h-no-phone', name: 'No phone AM',  emoji: '📵',  color: '#f43f5e', createdAt: 1740000000000 },
];

function generateHabitLogs(): HabitLogs {
  // 30 days × 5 habits = 150 slots. Power-user consistency ~88%.
  const logs: HabitLogs = {};
  for (let day = 1; day <= 30; day++) {
    const k = dateKey(day);
    DEMO_HABITS.forEach((h, idx) => {
      // Skip-pattern: each habit skips ~3-4 days in the month, distributed.
      const seed = day * 100 + idx;
      const skip = rand(seed) < 0.12;
      if (!skip) logs[`${h.id}:${k}`] = true;
    });
  }
  return logs;
}

// =============================================================================
// Future Self
// =============================================================================

function generateFutureSelf(): FutureSelfData {
  const visionItems: VisionItem[] = [
    // Image cards
    { id: 'v-1', type: 'image', url: PHOTOS.car[0],       x: 6,  y: 8,   w: 28, h: 32, addedAt: 1740000000000 },
    { id: 'v-2', type: 'image', url: PHOTOS.watch[0],     x: 36, y: 12,  w: 18, h: 26, addedAt: 1740000000001 },
    { id: 'v-3', type: 'image', url: PHOTOS.travel[0],    x: 58, y: 6,   w: 36, h: 38, addedAt: 1740000000002 },
    { id: 'v-4', type: 'image', url: PHOTOS.workspace[0], x: 4,  y: 52,  w: 30, h: 36, addedAt: 1740000000003 },
    { id: 'v-5', type: 'image', url: PHOTOS.sunset[0],    x: 64, y: 56,  w: 30, h: 32, addedAt: 1740000000004 },
    // Text cards
    {
      id: 'v-6', type: 'text', text: '$50k MRR', x: 38, y: 46, w: 22, h: 12,
      textStyle: { fontFamily: 'bebas', bold: true, align: 'center', color: '#ffffff', bg: 'solid', bgColor: '#9234ea', uppercase: true, fontScale: 1.6, letterSpacing: 0.08 },
      addedAt: 1740000000005,
    },
    {
      id: 'v-7', type: 'text', text: 'Sub-2:50 marathon', x: 36, y: 62, w: 28, h: 14,
      textStyle: { fontFamily: 'playfair', italic: true, align: 'center', color: '#f97316', bg: 'glass', fontScale: 1.2 },
      addedAt: 1740000000006,
    },
    {
      id: 'v-8', type: 'text', text: 'Founder mode.', x: 38, y: 80, w: 22, h: 10,
      textStyle: { fontFamily: 'dmSerif', align: 'center', color: '#ffffff', bg: 'none', italic: true, fontScale: 1.4 },
      addedAt: 1740000000007,
    },
  ];

  return {
    targetYear: 2027,
    identityName: 'Founder Rishil',
    vision: 'Building the company that defines my decade. Health, work, family — all aligned, all compounding.',
    visionItems,
    identityStatements: [
      { id: 'id-1', text: 'I execute with discipline daily.',        pinned: true,  createdAt: 1740000000000 },
      { id: 'id-2', text: 'I protect my focus.',                     pinned: true,  createdAt: 1740000001000 },
      { id: 'id-3', text: 'I finish what I start.',                                createdAt: 1740000002000 },
      { id: 'id-4', text: 'I keep promises I make to myself.',                     createdAt: 1740000003000 },
      { id: 'id-5', text: 'I choose effort over comfort.',                         createdAt: 1740000004000 },
      { id: 'id-6', text: 'I act on plans, not feelings.',                         createdAt: 1740000005000 },
    ],
    milestones: [
      { id: 'ms-1', title: 'Hit $50k MRR',           category: 'financial', targetDate: '2026-12-31', status: 'active',  progress: 42, createdAt: 1740000000000 },
      { id: 'ms-2', title: 'Bench 100 kg',           category: 'fitness',   targetDate: '2026-09-30', status: 'active',  progress: 78, createdAt: 1740000001000 },
      { id: 'ms-3', title: 'Read 24 books in 2026',  category: 'skill',     targetDate: '2026-12-31', status: 'active',  progress: 41, createdAt: 1740000002000 },
      { id: 'ms-4', title: 'Ship v2 onboarding',     category: 'business',  targetDate: '2026-05-31', status: 'active',  progress: 88, createdAt: 1740000003000 },
      { id: 'ms-5', title: 'Sub-2:50 marathon',      category: 'fitness',   targetDate: '2027-04-30', status: 'active',  progress: 22, createdAt: 1740000004000 },
      { id: 'ms-6', title: 'Two weeks in Japan',     category: 'lifestyle', targetDate: '2026-11-15', status: 'pending', progress: 10, createdAt: 1740000005000 },
      { id: 'ms-7', title: 'First $1k cohort',       category: 'business',  targetDate: '2026-04-15', status: 'done',    progress: 100, completedAt: 1744675200000, createdAt: 1740000006000 },
    ],
    proofs: [
      {
        id: 'pr-1',
        title: 'First $1k month',
        description: 'Three customers signed in the same week. The line crossed.',
        url: PHOTOS.workspace[2],
        category: 'financial',
        achievedOn: '2026-04-09',
        createdAt: 1744156800000,
      },
      {
        id: 'pr-2',
        title: '140 kg deadlift PR',
        description: 'Six months of patience finally on the bar.',
        url: PHOTOS.workout[1],
        category: 'fitness',
        achievedOn: '2026-04-17',
        createdAt: 1744848000000,
      },
      {
        id: 'pr-3',
        title: 'Featured by the newsletter',
        description: 'A community I respect put us on their list. Inbound was wild.',
        url: PHOTOS.workspace[0],
        category: 'business',
        achievedOn: '2026-04-23',
        createdAt: 1745366400000,
      },
      {
        id: 'pr-4',
        title: '100-day journal streak',
        description: 'Every single day in 2026. The streak became the identity.',
        url: PHOTOS.read[0],
        category: 'personal',
        achievedOn: '2026-04-10',
        createdAt: 1744243200000,
      },
    ],
  };
}

// =============================================================================
// Public API
// =============================================================================

export interface DemoBundle {
  days: Record<DateKey, DayData>;
  habits: Habit[];
  habitLogs: HabitLogs;
  futureSelf: FutureSelfData;
}

export function generateAprilDemo(): DemoBundle {
  const days: Record<DateKey, DayData> = {};
  for (let day = 1; day <= 30; day++) {
    const d = generateDay(day);
    days[d.date] = d;
  }
  return {
    days,
    habits: DEMO_HABITS,
    habitLogs: generateHabitLogs(),
    futureSelf: generateFutureSelf(),
  };
}
