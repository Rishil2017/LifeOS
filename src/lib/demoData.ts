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
export const MAY_2026_PREFIX   = '2026-05';
// Bump this string whenever we want every device to re-run the seed. v5
// layers in 31 trading-themed days for May 2026 + replaces the Future Self
// with a trading-focused identity / vision board / milestones / proofs.
export const DEMO_SEED_KEY = 'lifeos.demo.v6.seeded';

// Days that should display the drawing indicator (no real snapshot — opens a
// fresh canvas when clicked).
const DEMO_DRAWING_DAYS_APRIL = new Set([3, 7, 10, 14, 18, 22, 25, 28]);
const DEMO_DRAWING_DAYS_MAY   = new Set([4, 9, 15, 19, 24, 29]);

export function isAprilDemoDate(dateKey: string): boolean {
  return dateKey.startsWith(APRIL_2026_PREFIX);
}
export function isMayDemoDate(dateKey: string): boolean {
  return dateKey.startsWith(MAY_2026_PREFIX);
}
export function isAnyDemoDate(dateKey: string): boolean {
  return isAprilDemoDate(dateKey) || isMayDemoDate(dateKey);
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
    drawing: DEMO_DRAWING_DAYS_APRIL.has(day) ? { _demo: true } : undefined,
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
    identityName: 'Future Founder',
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

// =============================================================================
// MAY 2026 — Trading-only demo (forex / crypto / equities focus).
// =============================================================================

// ----- Curated trading photo pool (Unsplash hotlinks) ----------------------
const TRADING_PHOTOS = {
  charts: [
    'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1640340434855-6084b1f4901c?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1518186285589-2f7649de83e0?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=800&q=80&auto=format',
  ],
  crypto: [
    'https://images.unsplash.com/photo-1518546305927-5a555bb7020d?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1621761191319-c6fb62004040?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1614851099175-e5b30eb872bd?w=800&q=80&auto=format',
  ],
  desk: [
    'https://images.unsplash.com/photo-1547036967-23d11aacaee0?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1554260570-9140fd3b7614?w=800&q=80&auto=format',
  ],
  market: [
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1611324597123-65a4f636af26?w=800&q=80&auto=format',
  ],
  success: [
    'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80&auto=format',
    'https://images.unsplash.com/photo-1633158829585-23ba8f7c8caf?w=800&q=80&auto=format',
  ],
};

// ----- Trading journal entries (HTML rich text) -----------------------------
const TRADING_NOTES: string[] = [
  '<h2>May 1 · Clean open.</h2><p>Two A+ setups on EURUSD this morning. Both followed the plan: 1:2 R, both winners. Sat on hands after that — the third setup was forced and I knew it. Discipline over FOMO.</p><blockquote>The traders who survive are the ones who can do nothing.</blockquote>',
  '<h2>BTC long played out.</h2><p>4H demand zone held at $63,820. Entered long with stop below the wick, target the prior structure high. +2.1R in under three hours. Took partial at 1R, runner for the rest.</p><p>Risk this trade: 0.8% of account. Reward: 1.6%. The math compounds.</p>',
  '<h2>Lost on GBPJPY.</h2><p>False breakout, took out my stop, then reversed clean. -1R. Walked away from the desk for an hour. <strong>No revenge trade.</strong> Came back, no setup, closed the screen.</p><p>The market does not owe me anything. The journal owes me honesty.</p>',
  '<h2>Strategy review.</h2><p>Pulled the last 50 trades into the spreadsheet. Win rate: 58 %. Avg R:R: 1:1.8. Expectancy: 0.45. The NY-open momentum on majors is doing all the heavy lifting — 71 % win rate.</p><p>Cutting the asia chop trades — they are 23 % WR and dragging the curve.</p>',
  '<h2>NO TRADE day.</h2><p>Markets chopped. No clean structure, no follow-through, no real volume. Closed MT5 by 11 AM. Spent the afternoon backtesting the new reversal setup on H4 — 220 trades, expectancy 0.51. Adding to the playbook.</p>',
  '<h2>ETH break + retest.</h2><p>$3,420 broke clean, retested as support, took the long with tight stop. +2.3R. Position sizing exactly per the rules. This is the system working when I let it work.</p><p>Note: closed too early at 1.5R. The runner would have hit 3R. Patience is still my weakest muscle.</p>',
  '<h2>Backtest complete.</h2><p>Asia-session reversal across 120 trades over 2 years. WR 64 %, R:R 1:1.6, expectancy 1.42. Promoted to live with half size starting next week. The data leads the decision, not the gut.</p>',
  '<h2>Re-read Trading in the Zone.</h2><p>Chapter 3 again. The probability mindset is the entire game. I am the casino, not the gambler. Each trade is one outcome of a thousand — its individual result tells me nothing.</p>',
  '<h2>USDJPY clean short.</h2><p>4H supply + daily trendline + NY-session momentum. All three lined up. +2R hit before lunch. Best entry of the week.</p><p>Filed the chart under "high-conviction setups" — will use as a template for the next one.</p>',
  '<h2>Hit weekly target.</h2><p>+6.4R for the week. Cutting trading early on Friday. The win-stop is as important as the loss-stop — compounding beats heroics every single time.</p>',
  '<h2>Cohort session.</h2><p>Three of us flagged the same EURJPY level pre-London. Confluence matters. Took the entry with the group, +1.8R clean. Discord call after for the post-mortem.</p>',
  '<h2>Altseason whispers.</h2><p>Alts breaking out against BTC. Adjusted position sizing down 25 % to account for higher vol. Won small on SOL, broke even on AVAX. Survival mode in choppy water.</p>',
  '<h2>FOMC day.</h2><p>Stayed flat through the announcement. Took the post-news momentum break on DXY for a quick scalp — +0.8R. Patience around news = capital preservation. Avoidance is an edge.</p>',
  '<h2>Coaching call.</h2><p>Walked through all five trades this week with the coach. Two unforced errors: held a loser past my SL twice. Setting hard stops in MT5 from now on. No exceptions, no overrides.</p>',
  '<h2>BTC weekly close strong.</h2><p>Bull flag on the weekly. Plan: scale in on the next 4H pullback to the 21 EMA. Bigger position if it lines up with the daily demand zone at $62,400.</p>',
  '<h2>London tight spreads.</h2><p>Three setups, took two: GBPUSD long +1.2R, EURGBP short +0.9R. Skipped USDCHF — no edge, no entry. The skipped trades pay too.</p>',
  '<h2>Rewrote the rules.</h2><p>Stripped my trading rules back to five. (1) 1 % risk max. (2) 1:2 minimum R:R. (3) Only A+ setups. (4) Journal every trade. (5) Walk away after two losses. Pinned to the monitor.</p>',
  '<h2>AUDUSD daily breakout.</h2><p>Backtested across 200 trades. WR 51 %, R:R 1:2.1, expectancy 0.55. Solid edge if I size right and execute consistently. Going live with quarter size for ten trades to validate.</p>',
  '<h2>Bad stop placement.</h2><p>-2R on NZDUSD. Setup was clean but I tightened the stop trying to "improve R:R". Wicked out, then went straight to TP. Painful lesson on respecting volatility.</p>',
  '<h2>SOL clean play.</h2><p>4H demand held with a strong rejection wick. Loaded long $148, target $156, stop $145. +2R landed by NY close. Position sizing 1 %.</p>',
  '<h2>Over-trading audit.</h2><p>Counted 8 unnecessary entries this month. The leak is in slow markets — I get bored and find setups that are not really there. Solution: three setups max per session rule starts tomorrow.</p>',
  '<h2>Mid-month review.</h2><p>+12.8R for May so far. On track for the monthly target. Last week of the month is when I usually slip — need to stay sharp. Discipline > target.</p>',
  '<h2>Entry checklist v2.</h2><p>Eight points: (1) market structure, (2) HTF bias, (3) confluence zone, (4) trigger candle, (5) R:R 1:2 min, (6) risk &lt; 1 %, (7) session active, (8) no news in 30 min. 7/8 to enter. Printed and signed.</p>',
  '<h2>Did not interfere.</h2><p>Hand was on the close button at -0.5R twice today. Held both. Both hit TP. The plan works when I do not interfere with the plan. This is the lesson I keep relearning.</p>',
  '<h2>BTC -4 % flash dump.</h2><p>15 minutes of carnage during NY. I was NOT in a trade. Watched and learned. Volatility is opportunity for the prepared, disaster for the guessing. Sat it out.</p>',
  '<h2>Solid Tuesday.</h2><p>EURUSD long +1.3R, USDCAD short +1.5R, AUDJPY -1R. Net +1.8R. Three trades, plan followed, journal complete. Execution day.</p>',
  '<h2>Mark Douglas again.</h2><p>"The market is neutral. My emotions are not. The job is to remove the gap between the two." Pinned that one to the wall.</p>',
  '<h2>Two months of consistency.</h2><p>Running the same system since April. Results are consistent. Time to lock in the rules and stop second-guessing. Strategy iteration is for the weekend review, not mid-trade.</p>',
  '<h2>Watched the chaos.</h2><p>Big news, big moves, I was not in. Watched the chaos, journaled the levels, planned tomorrow. Capital preservation is the oxygen of this craft.</p>',
  '<h2>End-of-month review.</h2><p>+18.4R closed for May. Best month of the year. Adherence to the plan: 87 %. Three rules broken on bad days — all on revenge entries after losses. Fixing the post-loss cool-down ritual.</p>',
  '<h2>May closed.</h2><p>The system works. The system needs me to follow the system. Compounding works. Discipline compounds faster than skill. Onward to June.</p>',
];

// ----- Trading task pools (rotated per day) ---------------------------------
const TRADING_TASK_POOLS: string[][] = [
  ['Pre-market analysis · 7 AM', 'Mark daily/weekly levels', 'Check economic calendar', 'Two A+ setups max', 'Journal every trade', 'Review yesterday\'s trades', 'Bed by 11'],
  ['Backtest H4 reversal · 50 trades', 'Trade only NY open', 'Risk 0.5 % per trade', 'Log entry checklist 7/8+', 'Walk after 2 losses', 'Read 15 min · Trading Zone', 'Sleep 8h'],
  ['Coaching call · 10 AM', 'Review week P&L', 'Update playbook', 'No trade in chop', 'Mark Asia + London opens', 'Cohort discord post', 'Plan tomorrow'],
  ['London-session focus', 'Two pairs only · EURUSD + GBPUSD', 'Hard stop in MT5', 'No moving stops', 'Take partials at 1R', 'Walk after FOMC', 'Cold shower'],
  ['BTC + ETH only today', 'Wait for 4H confirmation', 'Position size 0.75 %', 'TP at structure', 'Screenshot setup pre-entry', 'Log emotions on entry/exit', 'Sleep before midnight'],
  ['NO TRADE day · only review', 'Re-read trading rules', 'Update equity curve', 'Plan next week\'s bias', 'Stretch + walk', 'Family dinner', 'Read'],
  ['Three pairs · majors only', 'Skip Tokyo session', 'Risk 1 % max', 'Log adherence score', 'Coffee with the cohort', 'Walk + journal', 'Bed early'],
];

// ----- Trading target pools -------------------------------------------------
const TRADING_TARGET_POOLS: { label: string; progress: number; done: boolean }[][] = [
  [
    { label: 'Pre-market plan',     progress: 100, done: true },
    { label: 'Risk &lt; 1 % / trade',  progress: 100, done: true },
    { label: '2 A+ setups',         progress: 100, done: true },
    { label: 'Journal complete',    progress: 100, done: true },
  ],
  [
    { label: 'Adherence ≥ 90 %',    progress: 100, done: true },
    { label: 'No revenge trade',    progress: 100, done: true },
    { label: 'Hit +2R target',      progress: 50,  done: false },
    { label: 'Backtest 50 trades',  progress: 70,  done: false },
  ],
  [
    { label: 'Stick to checklist',  progress: 100, done: true },
    { label: 'Risk 0.5 % per trade',progress: 100, done: true },
    { label: 'No trade after -2R',  progress: 100, done: true },
  ],
  [
    { label: 'Read 30m · Mark Douglas', progress: 100, done: true },
    { label: 'Weekly review done',  progress: 100, done: true },
    { label: 'P&L target +5R',      progress: 80,  done: false },
  ],
];

// ----- Trading timeline pools ----------------------------------------------
const TRADING_TIMELINE_POOLS: { time: string; title: string }[][] = [
  [
    { time: '06:30', title: 'Pre-market analysis' },
    { time: '08:00', title: 'London open · setups' },
    { time: '13:30', title: 'NY open · momentum block' },
    { time: '16:00', title: 'Post-session journal' },
    { time: '19:00', title: 'Backtest session' },
    { time: '22:00', title: 'Read · trading psychology' },
  ],
  [
    { time: '07:00', title: 'Mark daily/weekly levels' },
    { time: '09:00', title: 'Cohort call · setup share' },
    { time: '12:00', title: 'EURUSD long executed' },
    { time: '15:00', title: 'BTC 4H retest entry' },
    { time: '17:30', title: 'Equity curve update' },
    { time: '21:00', title: 'Plan tomorrow\'s pairs' },
  ],
  [
    { time: '06:00', title: 'Workout' },
    { time: '08:30', title: 'Pre-market checklist' },
    { time: '11:00', title: 'GBPUSD short · +1.5R' },
    { time: '14:30', title: 'FOMC release · sit out' },
    { time: '18:00', title: 'Trade journal entry' },
    { time: '22:00', title: 'Coach review call' },
  ],
];

// ----- Trading reflections --------------------------------------------------
const TRADING_WINS = [
  'Two A+ setups, both winners. Plan followed end-to-end.',
  'Held both trades through -0.5R drawdown. Both hit TP.',
  'Hit weekly target +6.4R and shut the laptop.',
  'Skipped the forced 3rd setup. Discipline pays in capital preserved.',
  'Coached the cohort through the GBPJPY level — three of us caught the move.',
  'Backtest of 200 trades complete. New edge identified.',
  'Stuck to 0.75 % risk on a high-conviction setup. Result-agnostic execution.',
];
const TRADING_LEARNED = [
  'My biggest leak is over-trading slow markets. Setting a max-3 rule.',
  'Tight stops cost me 2R today. Volatility deserves respect.',
  'The NY open is my edge. The Asia chop is my drag. Trade what works.',
  'I close runners too early. The journal proves it 14 of the last 20 trades.',
  'When I journal pre-entry, my adherence jumps from 78 % to 94 %.',
  'Confluence beats intuition. Three signals on one level = high conviction.',
];
const TRADING_GRATEFUL = [
  'A cohort that calls out my excuses before I do.',
  'A market that lets me practice patience for a living.',
  'A spreadsheet that does not lie.',
  'Five minutes of silence before the bell.',
  'A profitable week that came from following the plan, not from getting lucky.',
];
const TRADING_MOVED_CLOSER = [
  'Skipped two non-A setups. That is two saved bullets.',
  'Wrote and signed the new entry checklist.',
  'Reviewed the last 50 trades honestly, even the embarrassing ones.',
  'Sized down on a volatile alt rather than skipping. Right call.',
  'Logged emotional state on every entry for the first time.',
];
const TRADING_DISTRACTED = [
  'Twitter at lunch — 25 min of nothing useful.',
  'Watched a YouTube guru for an hour. He had no edge. Should have backtested instead.',
  'Refreshed the P&L tab too many times during a live trade.',
  'Considered moving a stop. Did not. But the consideration alone was a leak.',
];
const TRADING_PROUD = [
  'Held the runner past my 1R itch all the way to 2.4R.',
  'Took the loss at full SL without flinching.',
  'Walked away after 2 losses — exactly as the rules say.',
  'Did not enter the FOMO setup the discord was hyping.',
];
const TRADING_IMPROVE = [
  'Tomorrow: no trades before the NY open. Asia and London chop are not for me.',
  'Pre-mark daily/weekly levels by 7 AM, no exceptions.',
  'Cool-down ritual after any loss: 10-min walk before next chart.',
  'Print and sign the new checklist before market open.',
];

// ----- Trading 369 content ---------------------------------------------------
const TRADING_INTENTIONS: string[][] = [
  ['Pre-mark daily/weekly levels by 7 AM', 'Take only 2 A+ setups', 'Journal every trade within 5 min of close'],
  ['Risk 0.5 % per trade today', 'No trade in Asia chop', 'Walk away after 2 consecutive losses'],
  ['Backtest 25 trades of the new reversal', 'Stick to majors only', 'Read 15 min · Mark Douglas before sleep'],
  ['Hard stop in MT5 on every entry', 'No moving stops', 'Take partial at 1R · runner to structure'],
  ['Sit out FOMC · post-news momentum only', 'Update equity curve by EOD', 'Plan tomorrow\'s pairs tonight'],
];

const TRADING_NIGHT_RESPONSES: string[][] = [
  [
    'Took two A+ EURUSD setups exactly per the plan. Both winners.',
    'Skipped the third setup that did not pass the checklist. Saved capital.',
    'Held the runner past my 1R itch — kept the discipline.',
    'I am calmer the longer I stay in the seat. Patience is a muscle, and it is growing.',
    'Logged my pre-entry emotional state for the first time. Will keep doing this.',
    'Acted: pre-market plan + two clean executions. Avoided: the FOMO 3rd setup.',
    'The 4H demand entry on BTC — clean, on-plan, full conviction.',
    'A market that rewards patience and a process that has my back.',
    'Tomorrow: pre-mark levels before 7 AM and trade only the NY open.',
  ],
  [
    'Stuck to majors only — exactly as the plan called for.',
    'Sized down on the volatile alt rather than skipping it entirely.',
    'Twitter at lunch ate 25 minutes of focus. Phone in the drawer tomorrow.',
    'I close runners too early because of the P&L feel-good. Need to anchor to structure, not feelings.',
    'Wrote out the new entry checklist and signed it. Future me will execute it.',
    'Acted: two clean entries on majors. Avoided: the alt that did not meet the rules.',
    'Took the full-SL loss without flinching. That is the muscle.',
    'A coach who calls out my excuses faster than I can finish them.',
    'Tomorrow: cool-down ritual after any loss. 10-min walk before next chart.',
  ],
  [
    'Hit weekly target +6.4R and shut the laptop. The win-stop matters.',
    'Walked away after two losses — exactly per the rules. Did not search for a third.',
    'Refreshed the P&L tab during a live trade. Small leak but real.',
    'My edge is the NY open. The Asia session drags my expectancy. The data is clear.',
    'Promoted the H4 reversal to live with half size based on 220-trade backtest.',
    'Acted: walked away after the second loss. Avoided: the post-loss revenge entry.',
    'Did not enter the cohort-hyped FOMO setup. That was the trade of the day.',
    'A spreadsheet that does not lie, and the courage to read it honestly.',
    'Tomorrow: only A+ setups on majors. Pre-market plan by 7 AM.',
  ],
];

// ----- Mood + stickers ------------------------------------------------------
const TRADING_MOODS: Mood[] = ['great', 'good', 'amazing', 'okay', 'great', 'good', 'great', 'good'];
const TRADING_STICKERS = ['locked-in', 'focused', 'discipline', 'win', 'loss', 'no-trade', 'success', 'study'];

// ----- Trading link pool ----------------------------------------------------
const TRADING_LINK_POOL = [
  { url: 'https://www.babypips.com',           title: 'BabyPips · School of Pipsology' },
  { url: 'https://www.tradingview.com',        title: 'TradingView' },
  { url: 'https://www.forexfactory.com/calendar', title: 'Forex Factory · Calendar' },
  { url: 'https://www.investing.com/economic-calendar', title: 'Investing.com · Economic Calendar' },
  { url: 'https://www.coingecko.com',          title: 'CoinGecko' },
  { url: 'https://twitter.com/IGSquawk',       title: 'IG Squawk · live FX' },
];

// ----- Helpers --------------------------------------------------------------
function mayDateKey(day: number): DateKey {
  return `2026-05-${day.toString().padStart(2, '0')}`;
}

function tradingPhotosForDay(day: number): string[] {
  const cats = Object.values(TRADING_PHOTOS);
  const a = cats[day % cats.length];
  const b = cats[(day + 2) % cats.length];
  const count = day % 5 === 0 ? 3 : (day % 2 === 0 ? 2 : 1);
  return pickN([...a, ...b], count, day * 13);
}

function generateMay369(day: number): ThreeSixNineEntry {
  const seed = day * 23;
  const skipMorning   = day === 12 || day === 25;
  const skipAfternoon = day === 8;
  const skipNight     = day === 17 || day === 30;

  const intentions = TRADING_INTENTIONS[day % TRADING_INTENTIONS.length].map((text, i) => ({
    id: `m-${i}`,
    text: skipMorning && i === 2 ? '' : text,
    done: rand(seed + i) > 0.15,
  }));

  const alignment = AFTERNOON_PROMPTS.map((p, i) => {
    if (skipAfternoon) return { id: p.id, value: 50, answered: false };
    const baseline = 72 + (rand(seed * 19 + i) * 26); // 72..98
    return { id: p.id, value: Math.min(98, Math.max(20, Math.round(baseline))), answered: true };
  });

  const responses = TRADING_NIGHT_RESPONSES[day % TRADING_NIGHT_RESPONSES.length];
  const reflections = NIGHT_PROMPTS.map((p, i) => ({
    id: p.id,
    response: skipNight ? '' : responses[i],
  }));

  const total =
    intentions.filter((x) => x.text.trim()).length +
    alignment.filter((x) => x.answered).length +
    reflections.filter((x) => x.response.trim()).length;

  return {
    intentions,
    alignment,
    reflections,
    completedAt: total === 18 ? 1746057600000 + day * 86400000 + 80000000 : undefined,
  };
}

function generateMayDay(day: number): DayData {
  const seed = day * 11;
  const notesHtml = TRADING_NOTES[(day - 1) % TRADING_NOTES.length];

  // Tasks
  const taskTexts = TRADING_TASK_POOLS[day % TRADING_TASK_POOLS.length];
  const tasks = taskTexts.map((text, idx) => {
    const done = rand(seed * 7 + idx) > 0.2;
    const priorityRoll = rand(seed * 17 + idx);
    const priority: Priority = priorityRoll < 0.25 ? 'high' : priorityRoll < 0.7 ? 'med' : 'low';
    return {
      id: `mt-${day}-${idx}`,
      text,
      done,
      priority,
      createdAt: 1746057600000 + day * 86400000 + idx * 60000,
    };
  });

  // Targets
  const targets = TRADING_TARGET_POOLS[day % TRADING_TARGET_POOLS.length].map((t, idx) => ({
    id: `mtg-${day}-${idx}`,
    label: t.label,
    progress: t.progress,
    done: t.done,
  }));

  // Stickers, mood, timeline
  const stickerIds = pickN(TRADING_STICKERS, 2 + (day % 3), seed * 5);
  const mood = TRADING_MOODS[day % TRADING_MOODS.length];
  const timeline = TRADING_TIMELINE_POOLS[day % TRADING_TIMELINE_POOLS.length].map((e, idx) => ({
    id: `mtl-${day}-${idx}`,
    time: e.time,
    title: e.title,
  }));

  // Media
  const photoUrls = tradingPhotosForDay(day);
  const media = photoUrls.map((url, idx) => ({
    id: `mm-${day}-${idx}`,
    kind: 'image' as const,
    name: `trade-${day}-${idx + 1}.jpg`,
    url,
    size: 240000,
    mime: 'image/jpeg',
    addedAt: 1746057600000 + day * 86400000 + idx * 3600000,
  }));

  // Links
  const linkCount = day % 3 === 0 ? 2 : day % 2 === 0 ? 1 : 0;
  const links = pickN(TRADING_LINK_POOL, linkCount, seed * 13).map((l, idx) => ({
    id: `ml-${day}-${idx}`,
    url: l.url,
    title: l.title,
    addedAt: 1746057600000 + day * 86400000 + idx * 7200000,
  }));

  // Reflection (day + night, all trading-focused)
  const reflection: DayData['reflection'] = {
    wins: pick(TRADING_WINS, seed),
    learned: pick(TRADING_LEARNED, seed * 2),
    grateful: pick(TRADING_GRATEFUL, seed * 3),
  };
  if (rand(seed * 4) > 0.25) {
    reflection.movedCloser = pick(TRADING_MOVED_CLOSER, seed * 5);
    reflection.distracted = pick(TRADING_DISTRACTED, seed * 6);
    reflection.proud = pick(TRADING_PROUD, seed * 7);
    reflection.improveTomorrow = pick(TRADING_IMPROVE, seed * 8);
  }

  // Focus minutes (traders typically less than founders, focused execution)
  const focusMinutes = 60 + Math.floor(rand(seed * 19) * 110);

  // Pinned / favorited landmark trading days
  const pinned = [1, 10, 20, 31].includes(day);
  const favorite = [6, 14, 22, 25, 30].includes(day);

  return {
    date: mayDateKey(day),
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
    threeSixNine: generateMay369(day),
    drawing: DEMO_DRAWING_DAYS_MAY.has(day) ? { _demo: true } : undefined,
    updatedAt: 1746057600000 + day * 86400000,
  };
}

// ----- Trading-themed Future Self (overwrite for v5) -----------------------
function generateTradingFutureSelf(): FutureSelfData {
  const visionItems: VisionItem[] = [
    // Trading visual references
    { id: 'tv-1', type: 'image', url: TRADING_PHOTOS.charts[0],  x: 4,  y: 6,  w: 32, h: 36, addedAt: 1745000000000 },
    { id: 'tv-2', type: 'image', url: TRADING_PHOTOS.desk[0],    x: 38, y: 10, w: 30, h: 34, addedAt: 1745000000001 },
    { id: 'tv-3', type: 'image', url: TRADING_PHOTOS.market[0],  x: 70, y: 6,  w: 26, h: 32, addedAt: 1745000000002 },
    { id: 'tv-4', type: 'image', url: TRADING_PHOTOS.crypto[0],  x: 4,  y: 56, w: 28, h: 34, addedAt: 1745000000003 },
    { id: 'tv-5', type: 'image', url: TRADING_PHOTOS.success[0], x: 64, y: 58, w: 32, h: 32, addedAt: 1745000000004 },
    // Trading-themed text cards
    {
      id: 'tv-6', type: 'text', text: '$1M ACCOUNT', x: 36, y: 50, w: 28, h: 12,
      textStyle: { fontFamily: 'bebas', bold: true, align: 'center', color: '#ffffff', bg: 'solid', bgColor: '#10b981', uppercase: true, fontScale: 1.5, letterSpacing: 0.1 },
      addedAt: 1745000000005,
    },
    {
      id: 'tv-7', type: 'text', text: 'Sub-2% drawdown · always', x: 36, y: 66, w: 28, h: 11,
      textStyle: { fontFamily: 'playfair', italic: true, align: 'center', color: '#facc15', bg: 'glass', fontScale: 1.05 },
      addedAt: 1745000000006,
    },
    {
      id: 'tv-8', type: 'text', text: 'Calm. Patient. Compounding.', x: 34, y: 82, w: 32, h: 10,
      textStyle: { fontFamily: 'dmSerif', align: 'center', color: '#ffffff', bg: 'none', italic: true, fontScale: 1.15 },
      addedAt: 1745000000007,
    },
  ];

  return {
    targetYear: 2028,
    identityName: 'Disciplined Trader',
    vision: 'Trading is my craft and my edge. I compound capital, skill and discipline. The market pays the patient operator — and that is who I am.',
    visionItems,
    identityStatements: [
      { id: 't-id-1', text: 'I follow my trading plan, not my feelings.',           pinned: true,  createdAt: 1745000000000 },
      { id: 't-id-2', text: 'I cut losses fast and let winners run.',               pinned: true,  createdAt: 1745000001000 },
      { id: 't-id-3', text: 'I am a probability operator, not a fortune teller.',                  createdAt: 1745000002000 },
      { id: 't-id-4', text: 'I respect the market. I respect the process.',                        createdAt: 1745000003000 },
      { id: 't-id-5', text: 'I journal every trade — win, loss or breakeven.',                     createdAt: 1745000004000 },
      { id: 't-id-6', text: 'I do not trade to entertain. I trade to compound.',                   createdAt: 1745000005000 },
    ],
    milestones: [
      { id: 't-ms-1', title: 'Hit $100k account',                category: 'financial', targetDate: '2026-12-31', status: 'active',  progress: 64, createdAt: 1745000000000 },
      { id: 't-ms-2', title: '6 consecutive green months',       category: 'personal',  targetDate: '2026-12-31', status: 'active',  progress: 50, createdAt: 1745000001000 },
      { id: 't-ms-3', title: 'Win-rate 60 % over 200 trades',    category: 'skill',     targetDate: '2026-12-31', status: 'active',  progress: 82, createdAt: 1745000002000 },
      { id: 't-ms-4', title: 'Publish my trading playbook',      category: 'skill',     targetDate: '2026-09-30', status: 'active',  progress: 70, createdAt: 1745000003000 },
      { id: 't-ms-5', title: 'Backtest the algo · 5,000 trades', category: 'skill',     targetDate: '2026-06-30', status: 'done',    progress: 100, completedAt: 1748736000000, createdAt: 1745000004000 },
      { id: 't-ms-6', title: 'Sub-2 % monthly drawdown · 12 mo', category: 'personal',  targetDate: '2027-04-30', status: 'active',  progress: 38, createdAt: 1745000005000 },
      { id: 't-ms-7', title: 'Move to NYC · trading floor',      category: 'lifestyle', targetDate: '2027-06-30', status: 'pending', progress: 18, createdAt: 1745000006000 },
    ],
    proofs: [
      {
        id: 't-pr-1',
        title: '+18.4R · best month of the year',
        description: 'May 2026 closed at +18.4R with 87 % plan adherence. The system rewarded patience.',
        url: TRADING_PHOTOS.charts[1],
        category: 'financial',
        achievedOn: '2026-05-31',
        createdAt: 1748736000000,
      },
      {
        id: 't-pr-2',
        title: 'Prop firm payout #3',
        description: 'Third consecutive payout cleared. Withdrawal hit the bank in 48 hrs.',
        url: TRADING_PHOTOS.success[0],
        category: 'financial',
        achievedOn: '2026-05-22',
        createdAt: 1747900000000,
      },
      {
        id: 't-pr-3',
        title: '100-day journaling streak',
        description: 'Logged every trade — win, loss, breakeven — for 100 days straight.',
        url: TRADING_PHOTOS.desk[1],
        category: 'personal',
        achievedOn: '2026-05-14',
        createdAt: 1747200000000,
      },
      {
        id: 't-pr-4',
        title: 'Algo backtest · 5,000 trades cleared',
        description: 'Strategy validated across multiple regimes. Going live with quarter size.',
        url: TRADING_PHOTOS.charts[2],
        category: 'skill',
        achievedOn: '2026-05-08',
        createdAt: 1746700000000,
      },
    ],
  };
}

/** Generates the full v5 demo bundle: April productivity + May trading. */
export function generateFullDemo(): DemoBundle {
  const days: Record<DateKey, DayData> = {};
  // April (productivity)
  for (let d = 1; d <= 30; d++) {
    const entry = generateDay(d);
    days[entry.date] = entry;
  }
  // May (trading)
  for (let d = 1; d <= 31; d++) {
    const entry = generateMayDay(d);
    days[entry.date] = entry;
  }
  // Add a few trading habit logs for May too, so the streak chart looks alive.
  const habitLogs = generateHabitLogs();
  for (let d = 1; d <= 31; d++) {
    const key = mayDateKey(d);
    DEMO_HABITS.forEach((h, idx) => {
      const seed = d * 91 + idx;
      if (rand(seed) > 0.14) habitLogs[`${h.id}:${key}`] = true;
    });
  }
  return {
    days,
    habits: DEMO_HABITS,
    habitLogs,
    futureSelf: generateTradingFutureSelf(),
  };
}

// =============================================================================
// DECEMBER 2026 — "lived-in" month: indices trading + daily life in winter.
// Past days are fully filled, today is half-done, later days hold plans only.
// Photos are bundled with the app under /demo/dec so they load anywhere.
// =============================================================================

export const DECEMBER_2026_PREFIX = '2026-12';

const DEC_IMG = (name: string) => `${import.meta.env.BASE_URL}demo/dec/${name}`;
const DEC_CHARTS = Array.from({ length: 12 }, (_, i) => `chart-${String(i + 1).padStart(2, '0')}.jpg`);
const DEC_SCENES = ['scene-coffee.jpg', 'scene-desk.jpg', 'scene-gym.jpg', 'scene-books.jpg', 'scene-skyline.jpg', 'scene-winter-walk.jpg'];

function decKey(day: number): DateKey {
  return `2026-12-${day.toString().padStart(2, '0')}`;
}
function decTs(day: number, hour = 9, min = 0): number {
  return new Date(2026, 11, day, hour, min).getTime();
}

// Day-by-day story (Dec 1, 2026 is a Tuesday; markets are closed on weekends).
interface DecDaySpec { note: string; mood: Mood; stickers: string[]; charts: number[]; scenes: string[]; weekend?: boolean }
const DEC_DAYS: Record<number, DecDaySpec> = {
  1: { mood: 'great', stickers: ['win', 'locked-in', 'focused'], charts: [0], scenes: ['scene-desk.jpg'],
    note: '<h2>Dec 1 · New month, same rules.</h2><p>Wrote the December goals on the whiteboard: <strong>+15R</strong>, max 2 trades a day, no trading after two losses. NAS100 opened with a clean gap fill. Took the long at the 5m demand, +2.1R.</p><blockquote>Boring execution is the goal.</blockquote>' },
  2: { mood: 'great', stickers: ['win', 'discipline'], charts: [1], scenes: [],
    note: '<h2>US30 short worked.</h2><p>Waited for the 9:45 retest of the overnight high. Short with stop above the wick, target prior day low. +1.8R by 10:30. Laptop closed by 11.</p><ul><li>Entry checklist 8/8</li><li>No second trade, nothing clean</li></ul>' },
  3: { mood: 'okay', stickers: ['loss', 'discipline'], charts: [2], scenes: ['scene-winter-walk.jpg'],
    note: '<h2>Took the loss properly.</h2><p>NAS100 long at 21,390 looked good, then the market rolled over hard. Full stop, -1R. Walked for 20 minutes in the snow. Came back, no revenge.</p><p>The loss was in the plan. The walk is now in the plan too.</p>' },
  4: { mood: 'amazing', stickers: ['win', 'success', 'locked-in'], charts: [4], scenes: ['scene-coffee.jpg'],
    note: '<h2>Best trade of the week.</h2><p>NAS100 opening drive. Bias was long from the daily, 5m flag broke at 21,620. Held the runner past my 1R itch: <mark>+3.0R</mark>. This is the trade I want to repeat 100 times.</p>' },
  5: { mood: 'good', stickers: ['study', 'reading'], charts: [], scenes: ['pnl-week-1.jpg', 'scene-books.jpg'], weekend: true,
    note: '<h2>Saturday · weekly review.</h2><p>Week 1 numbers:</p><ol><li>4 trades, 3 wins, <strong>+5.9R</strong></li><li>Adherence: 92%</li><li>One slip: checked P&amp;L during a live trade</li></ol><p>Backtested 30 more opening-drive samples in the afternoon.</p>' },
  6: { mood: 'good', stickers: ['family', 'reading'], charts: [], scenes: ['scene-winter-walk.jpg'], weekend: true,
    note: '<h2>Sunday reset.</h2><p>No charts. Long winter walk, groceries, meal prep for the week. Long call with family in the evening. Levels for Monday marked in 15 minutes, then laptop closed.</p>' },
  7: { mood: 'good', stickers: ['win', 'study'], charts: [5], scenes: [],
    note: '<h2>Slow Monday.</h2><p>US30 long at the 15m demand, +1.5R. Market went dead after 11. Spent the afternoon backtesting the opening-drive setup: 40 more samples logged.</p>' },
  8: { mood: 'great', stickers: ['win', 'focused'], charts: [8], scenes: [],
    note: '<h2>Fed eve.</h2><p>US30 short in the morning, +2.0R. Flat into the afternoon on purpose: no positions into Fed day. Marked levels for tomorrow and slept early.</p>' },
  9: { mood: 'amazing', stickers: ['win', 'success', 'discipline'], charts: [9], scenes: ['scene-skyline.jpg'],
    note: '<h2>Fed day · sat out the news.</h2><p>Zero trades before the release. Watched NAS100 swing 300 points in ten minutes. Took one post-news continuation long at 21,540 after the dust settled: <mark>+2.6R</mark>.</p><p>Patience around news is an edge, not a weakness.</p>' },
  10: { mood: 'meh', stickers: ['loss', 'tired'], charts: [6], scenes: [],
    note: '<h2>GBPUSD stopped out.</h2><p>Broke my own rule: took a pair that is not on the December list. -1R. Not a disaster, but a sloppy one. Pinned the watchlist to the monitor: <strong>NAS100, US30, EURUSD</strong>. That is it.</p>' },
  11: { mood: 'great', stickers: ['win', 'gym'], charts: [7], scenes: ['scene-gym.jpg'],
    note: '<h2>Quick scalp, then done.</h2><p>NAS100 1m short at the opening rejection, +1.2R in 6 minutes. Felt the urge to keep going. Didn\'t. Gym at noon instead.</p>' },
  12: { mood: 'good', stickers: ['study', 'discipline'], charts: [], scenes: ['pnl-week-2.jpg', 'scene-desk.jpg'], weekend: true,
    note: '<h2>Saturday · week 2 review.</h2><p>5 trades, 4 wins, <strong>+6.3R</strong>. Two weeks in: +12.2R. The job now is to not give it back. Cleaned up the chart layout and rewrote the entry checklist.</p>' },
  13: { mood: 'great', stickers: ['reading', 'family'], charts: [], scenes: ['scene-books.jpg'], weekend: true,
    note: '<h2>Sunday · rest.</h2><p>Hot chocolate, two chapters of <em>Trading in the Zone</em>, and a long family call. No screens after 6 PM.</p>' },
  14: { mood: 'good', stickers: ['loss', 'discipline'], charts: [11], scenes: [],
    note: '<h2>Small loss, good process.</h2><p>NAS100 short at 21,810, cut it at -0.5R when structure changed. Old me would have held to the full stop and hoped. New me reads the tape.</p>' },
  15: { mood: 'okay', stickers: ['no-trade', 'study'], charts: [], scenes: ['scene-desk.jpg'],
    note: '<h2>No trade day.</h2><p>Chop all morning, no clean structure. Closed the platform at 10:15. Spent the time on the 2027 plan: funded account target, bigger size after 3 green months.</p>' },
  16: { mood: 'great', stickers: ['win', 'locked-in', 'gym'], charts: [3, 0], scenes: ['scene-gym.jpg'],
    note: '<h2>Two winners.</h2><p>EURUSD London short +2.4R, then NAS100 long +2.1R at the open. Both straight from the playbook. Journal done by 2 PM, evening free.</p>' },
  17: { mood: 'okay', stickers: ['win', 'focused'], charts: [10], scenes: ['pnl-week-3.jpg'],
    note: '<h2>Uncomfortable win.</h2><p>XAUUSD long hit TP for +1.9R, but gold is not on my list and the entry was late. A win that breaks the rules is still a mistake. Logged it honestly. Week so far: +5.9R.</p>' },
};
const DEC_FALLBACK: DecDaySpec = DEC_DAYS[16];

const DEC_PLAN_NOTES: Record<number, string> = {
  18: '<h2>Today · plan.</h2><p>NY open only. Bias neutral after yesterday\'s range. Watch 21,600 on NAS100. Max 2 trades.</p><p><em>Evening: weekly review draft.</em></p>',
  19: '<h2>Saturday plan.</h2><p>Weekly review, backtest 30 opening-drive samples, long walk.</p>',
  20: '<h2>Sunday plan.</h2><p>Rest day. Meal prep, family call, read.</p>',
  21: '<h2>Week 4 plan.</h2><p>Light holiday volume expected. Half size all week.</p>',
  24: '<h2>Christmas Eve.</h2><p>No trading. Family dinner.</p>',
  25: '<h2>Christmas.</h2><p>Markets closed. Phone off.</p>',
  31: '<h2>Year-end review.</h2><p>Full 2026 review: P&amp;L, adherence, biggest lessons, 2027 rules.</p>',
};

const DEC_FUTURE_TASKS: string[][] = [
  ['Mark daily levels by 8 AM', 'NY open only · max 2 trades', 'Journal every trade', 'Workout'],
  ['Weekly review', 'Backtest 30 samples', 'Clean desk + charts layout', 'Long walk'],
  ['Half size this week', 'Check holiday market hours', 'Read 30 min', 'Plan gifts'],
  ['Year-end review draft', 'Export December trades', 'Write 2027 rules', 'Book dentist'],
];
const DEC_FUTURE_TIMELINE: { time: string; title: string }[][] = [
  [{ time: '08:00', title: 'Pre-market levels' }, { time: '09:30', title: 'NY open block' }, { time: '12:00', title: 'Gym' }, { time: '20:00', title: 'Plan tomorrow' }],
  [{ time: '10:00', title: 'Weekly review' }, { time: '14:00', title: 'Backtest session' }, { time: '17:00', title: 'Winter walk' }],
];

function decMedia(day: number) {
  const spec = DEC_DAYS[day] ?? DEC_FALLBACK;
  const names = [...spec.charts.map((i) => DEC_CHARTS[i]), ...spec.scenes];
  return names.map((name, idx) => ({
    id: `dm-${day}-${idx}`,
    kind: 'image' as const,
    name,
    url: DEC_IMG(name),
    size: 60000,
    mime: 'image/jpeg',
    addedAt: decTs(day, 11 + idx),
  }));
}

function decFullDay(day: number, partial: boolean): DayData {
  const seed = day * 31;
  const spec = DEC_DAYS[day] ?? DEC_FALLBACK;
  const weekend = new Date(2026, 11, day).getDay() % 6 === 0;
  const taskTexts = weekend ? TRADING_TASK_POOLS[5] : TRADING_TASK_POOLS[day % TRADING_TASK_POOLS.length];
  const tasks = taskTexts.map((text, idx) => {
    const priorityRoll = rand(seed * 17 + idx);
    const priority: Priority = priorityRoll < 0.25 ? 'high' : priorityRoll < 0.7 ? 'med' : 'low';
    return {
      id: `dt-${day}-${idx}`,
      text,
      done: partial ? idx < 3 : rand(seed * 7 + idx) > 0.15,
      priority,
      createdAt: decTs(day, 7, idx),
    };
  });
  const targets = TRADING_TARGET_POOLS[day % TRADING_TARGET_POOLS.length].map((t, idx) => ({
    id: `dtg-${day}-${idx}`,
    label: t.label.replace('&lt;', '<'),
    progress: partial ? Math.min(t.progress, 40) : t.progress,
    done: partial ? false : t.done,
  }));
  const timeline = (weekend ? DEC_FUTURE_TIMELINE[1] : TRADING_TIMELINE_POOLS[day % TRADING_TIMELINE_POOLS.length]).map((e, idx) => ({
    id: `dtl-${day}-${idx}`,
    time: e.time,
    title: e.title,
  }));
  const linkCount = day % 3 === 0 ? 2 : day % 2 === 0 ? 1 : 0;
  const links = pickN(TRADING_LINK_POOL, linkCount, seed * 13).map((l, idx) => ({
    id: `dl-${day}-${idx}`,
    url: l.url,
    title: l.title,
    addedAt: decTs(day, 15, idx),
  }));
  const reflection: DayData['reflection'] = partial ? undefined : {
    wins: pick(TRADING_WINS, seed),
    learned: pick(TRADING_LEARNED, seed * 2),
    grateful: pick(TRADING_GRATEFUL, seed * 3),
    movedCloser: pick(TRADING_MOVED_CLOSER, seed * 5),
    distracted: pick(TRADING_DISTRACTED, seed * 6),
    proud: pick(TRADING_PROUD, seed * 7),
    improveTomorrow: pick(TRADING_IMPROVE, seed * 8),
  };
  const nine = generateMay369(day);
  const threeSixNine: ThreeSixNineEntry = partial
    ? { intentions: nine.intentions.map((x) => ({ ...x, done: false })), alignment: nine.alignment.map((a) => ({ ...a, answered: false, value: 50 })), reflections: nine.reflections.map((r) => ({ ...r, response: '' })) }
    : { ...nine, completedAt: nine.completedAt ? decTs(day, 22) : undefined };

  return {
    date: decKey(day),
    notesHtml: partial ? (DEC_PLAN_NOTES[day] ?? '<h2>Today · plan.</h2><p>NY open only. Max 2 trades.</p>') : spec.note,
    tasks,
    targets,
    media: partial ? decMedia(1).slice(0, 1).map((m) => ({ ...m, id: `dm-${day}-0`, name: 'scene-coffee.jpg', url: DEC_IMG('scene-coffee.jpg') })) : decMedia(day),
    links,
    stickerIds: partial ? ['focused'] : spec.stickers,
    mood: partial ? 'good' : spec.mood,
    timeline,
    pinned: [1, 4, 9].includes(day),
    favorite: [4, 9, 16].includes(day),
    reflection,
    focusMinutes: partial ? 45 : 70 + Math.floor(rand(seed * 19) * 120),
    threeSixNine,
    drawing: [5, 12, 15].includes(day) ? { _demo: true } : undefined,
    isDemo: true,
    updatedAt: decTs(day, 22),
  };
}

function decPlannedDay(day: number): DayData {
  const holiday = day === 24 || day === 25;
  const weekend = [19, 20, 26, 27].includes(day);
  const tasks = holiday ? [] : DEC_FUTURE_TASKS[day % DEC_FUTURE_TASKS.length].map((text, idx) => ({
    id: `dt-${day}-${idx}`,
    text,
    done: false,
    priority: (idx === 1 ? 'high' : 'med') as Priority,
    createdAt: decTs(18, 21, idx),
  }));
  const timeline = holiday
    ? [{ id: `dtl-${day}-0`, time: '18:00', title: day === 24 ? 'Family dinner' : 'Christmas lunch' }]
    : (weekend ? DEC_FUTURE_TIMELINE[1] : DEC_FUTURE_TIMELINE[0]).map((e, idx) => ({ id: `dtl-${day}-${idx}`, ...e }));
  return {
    date: decKey(day),
    notesHtml: DEC_PLAN_NOTES[day] ?? '',
    tasks,
    targets: holiday || weekend ? [] : [
      { id: `dtg-${day}-0`, label: 'Max 2 trades', progress: 0, done: false },
      { id: `dtg-${day}-1`, label: 'Journal complete', progress: 0, done: false },
    ],
    media: [],
    links: [],
    stickerIds: holiday ? ['family'] : [],
    timeline,
    isDemo: true,
    updatedAt: decTs(18, 21),
  };
}

/** December 2026 demo days, relative to today's date on this device. */
export function generateDecemberDemo(now = new Date()): { days: Record<DateKey, DayData>; habitLogs: HabitLogs } {
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const days: Record<DateKey, DayData> = {};
  const habitLogs: HabitLogs = {};
  for (let d = 1; d <= 31; d++) {
    const key = decKey(d);
    const entry = key < todayKey ? decFullDay(d, false) : key === todayKey ? decFullDay(d, true) : decPlannedDay(d);
    days[key] = entry;
    if (key < todayKey) {
      DEMO_HABITS.forEach((h, idx) => {
        if (rand(d * 53 + idx) > 0.16) habitLogs[`${h.id}:${key}`] = true;
      });
    } else if (key === todayKey) {
      habitLogs[`h-gym:${key}`] = true;
      habitLogs[`h-no-phone:${key}`] = true;
    }
  }
  return { days, habitLogs };
}
