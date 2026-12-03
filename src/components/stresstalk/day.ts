// One simulated day with Alex, the scenario used in the StressTalk paper and video.
// Every signal is synthetic and deterministic, so server-rendered SVG and the
// client scripts draw exactly the same curves.

export const START = 8; // 8 AM
export const END = 21; // 9 PM
export const THRESH = 0.6; // Alex's personal threshold on stress probability

export type Tone = 'stress' | 'calm' | 'unsure' | 'quiet' | 'info';

// ---------------------------------------------------------------- signals
const noise = (x: number, seed = 1) =>
  Math.sin(x * 1.7 + seed) * 0.5 + Math.sin(x * 3.9 + seed * 2.3) * 0.3 + Math.sin(x * 9.1 + seed * 4.1) * 0.2;
const gauss = (x: number, mu: number, sigma: number) => Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2));

export const stressAt = (t: number) =>
  Math.min(
    0.98,
    Math.max(
      0.04,
      0.24 +
        0.05 * noise(t * 2.2, 3) +
        0.53 * gauss(t, 8.78, 0.1) + // brisk walk to the lab
        0.62 * gauss(t, 14.58, 0.13) + // 2:35 PM, right before the Q&A
        0.44 * gauss(t, 19.1, 0.14) - // dinner with a friend
        0.06 * gauss(t, 12.5, 1.2), // the quiet stretch looks calm
    ),
  );

export const hrAt = (t: number) =>
  66 +
  5 * noise(t * 3, 1) +
  2.2 * noise(t * 31, 7) +
  32 * gauss(t, 8.8, 0.13) +
  12 * gauss(t, 18.3, 0.12) +
  17 * gauss(t, 14.58, 0.13) +
  13 * gauss(t, 19.1, 0.16) -
  4 * gauss(t, 20.8, 0.5);

/** SVG path of f over [t0, t1] inside a w×h box, values mapped from [min, max]. */
export function curve(f: (t: number) => number, t0: number, t1: number, w: number, h: number, min: number, max: number, pad = 0, n = 400) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const t = t0 + (i / n) * (t1 - t0);
    const y = pad + (1 - (f(t) - min) / (max - min)) * (h - 2 * pad);
    d += `${i ? 'L' : 'M'}${((i / n) * w).toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}

export const pct = (t: number) => ((t - START) / (END - START)) * 100;

export function fmt(t: number) {
  let h = Math.floor(t);
  let m = Math.round((t - h) * 60);
  if (m === 60) {
    h += 1;
    m = 0;
  }
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

/** A small stress-probability sparkline around a moment, with the moment boxed in a dashed band. */
export function spark(from: number, to: number, tone: Tone) {
  const t0 = Math.max(START, from - 1.1);
  const t1 = Math.min(END, to + 1.1);
  const W = 260;
  const H = 70;
  const x = (t: number) => ((t - t0) / (t1 - t0)) * W;
  const ty = 6 + (1 - THRESH) * (H - 12);
  const color = tone === 'quiet' ? 'var(--st-amber)' : 'var(--st-stress)';
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
    <rect x="${x(from).toFixed(1)}" y="1" width="${(x(to) - x(from)).toFixed(1)}" height="${H - 2}" rx="5" fill="${color}" fill-opacity="0.08" stroke="${color}" stroke-dasharray="4 3" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    <line x1="0" x2="${W}" y1="${ty.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="var(--st-stress)" stroke-opacity="0.55" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>
    <path d="${curve(stressAt, t0, t1, W, H, 0, 1, 6, 160)}" fill="none" stroke="var(--st-brand)" stroke-width="2" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

// ---------------------------------------------------------------- the day
export const contexts = [
  { from: 8, to: 8.6, name: 'Home' },
  { from: 8.6, to: 9.03, name: 'Commute' },
  { from: 9.03, to: 18, name: 'Lab' },
  { from: 18, to: 18.6, name: 'Commute' },
  { from: 18.6, to: 20.2, name: 'Dinner' },
  { from: 20.2, to: 21, name: 'Home' },
];

export type Moment = {
  key: string;
  t: number;
  from?: number;
  to?: number;
  time: string;
  kind: string;
  tone: Tone;
  icon: string;
  text: string;
  label?: string; // classification for potential stress episodes
  evidence: { icon: string; text: string }[];
  tonight?: string; // the evening question, if StressTalk asks about it
  skip?: string; // why it is not asked
};

// What the sensemaking pipeline infers about Alex's day, in order
export const moments: Moment[] = [
  {
    key: 'commute', t: 8.63, time: '8:38 AM', kind: 'Commuting', tone: 'info', icon: 'walk',
    text: 'Heading to the lab, mostly on foot.',
    evidence: [{ icon: 'walk', text: 'Steps rising' }, { icon: 'pin', text: 'Left home' }],
    skip: 'Context only. It helps explain what happens next.',
  },
  {
    key: 'walk', t: 8.78, from: 8.62, to: 8.95, time: '8:47 AM', kind: 'Possible stress', label: 'Likely not stressed', tone: 'calm', icon: 'activity',
    text: 'Heart rate rose with every step. Probably just a brisk walk.',
    evidence: [{ icon: 'heart', text: 'Heart rate up' }, { icon: 'walk', text: 'Walking fast' }, { icon: 'pin', text: 'On the way to the lab' }],
    skip: 'Not asked tonight. Moments that are likely not stress are only asked about now and then.',
  },
  {
    key: 'arrive', t: 9.03, time: '9:02 AM', kind: 'Arrived at the lab', tone: 'info', icon: 'flask',
    text: 'Starting the workday at a familiar place.',
    evidence: [{ icon: 'pin', text: 'Known place: lab' }],
    skip: 'Context only. It helps explain what happens next.',
  },
  {
    key: 'quiet', t: 12.5, from: 11, to: 14, time: '11 AM – 2 PM', kind: 'Quiet period', tone: 'quiet', icon: 'clock',
    text: 'Three hours at the lab and no spikes. Worth asking about anyway.',
    evidence: [{ icon: 'heart', text: 'No spikes for 3 hrs' }, { icon: 'pin', text: 'Same place the whole time' }, { icon: 'sun', text: 'Morning: slides running behind' }],
    tonight: 'Between 11 AM and 2 PM, you seemed to be working in the lab. Did anything stressful happen then?',
  },
  {
    key: 'talk', t: 14.58, from: 14.35, to: 14.82, time: '2:35 PM', kind: 'Possible stress', label: 'Likely stressed', tone: 'stress', icon: 'activity',
    text: 'Sitting still at the lab, right around the 2 PM presentation from the morning chat.',
    evidence: [{ icon: 'heart', text: 'Heart rate up' }, { icon: 'user', text: 'Barely moving' }, { icon: 'pin', text: 'At the lab' }, { icon: 'calendar', text: 'Morning: 2 PM presentation' }],
    tonight: 'Around 2:35 PM, you were still at the lab around the time of your presentation. What was that time like for you?',
  },
  {
    key: 'leave', t: 18, time: '6:00 PM', kind: 'Left the lab', tone: 'info', icon: 'walk',
    text: 'Walking toward downtown.',
    evidence: [{ icon: 'walk', text: 'Steps rising' }, { icon: 'pin', text: 'Left the lab' }],
    skip: 'Context only. It helps explain what happens next.',
  },
  {
    key: 'dinner', t: 19.1, from: 18.85, to: 19.38, time: '7:06 PM', kind: 'Possible stress', label: 'Uncertain', tone: 'unsure', icon: 'food',
    text: 'Heart rate up while sitting at a restaurant. Stress, or just excitement?',
    evidence: [{ icon: 'heart', text: 'Heart rate up' }, { icon: 'user', text: 'Sitting' }, { icon: 'pin', text: 'At a restaurant' }, { icon: 'sun', text: 'Morning: dinner with a friend' }],
    tonight: 'Around 7 PM, it looks like you were at a restaurant, maybe the dinner with a friend you mentioned this morning. How was that time for you?',
  },
];

export const moment = (key: string) => moments.find((m) => m.key === key)!;

// ---------------------------------------------------------------- check-ins
export type Option = { text: string; slot?: string; value: string; tone?: Tone };
export type Turn = { agent: string; ctx?: string; map?: boolean; options: Option[] };

export const morningSlots = [
  { key: 'vibe', label: 'How the day feels', icon: 'sun' },
  { key: 'calendar', label: 'On the calendar', icon: 'calendar', known: '2:00 PM · Lab presentation' },
  { key: 'feeling', label: 'Feelings about it', icon: 'heart' },
  { key: 'plans', label: 'Other plans', icon: 'pin' },
];

export const morning: { turns: Turn[]; end: string } = {
  turns: [
    {
      agent: 'Good morning, Alex! Is today feeling more like a busy day or a relaxed one?',
      options: [
        { text: 'Pretty busy, honestly.', slot: 'vibe', value: 'Busy' },
        { text: 'Fairly relaxed, actually.', slot: 'vibe', value: 'Relaxed' },
      ],
    },
    {
      agent: 'I see you have a lab presentation at 2 PM today. Is that still on?',
      options: [
        { text: 'Yeah, still on. Running a bit behind on my slides though.', slot: 'calendar', value: 'Still on · slides behind' },
        { text: 'Yes, still on. My slides are ready.', slot: 'calendar', value: 'Still on · slides ready' },
      ],
    },
    {
      agent: 'How are you feeling about the presentation overall?',
      options: [
        { text: 'A bit nervous, especially about the Q&A.', slot: 'feeling', value: 'Nervous about the Q&A' },
        { text: 'Pretty confident. I’ve practiced a lot.', slot: 'feeling', value: 'Confident' },
      ],
    },
    {
      agent: 'Any plans for yourself later, like meeting up with friends?',
      options: [
        { text: 'Dinner with a friend tonight. Looking forward to it!', slot: 'plans', value: 'Dinner with a friend · excited' },
        { text: 'Not really, just a quiet night in.', slot: 'plans', value: 'Quiet night at home' },
      ],
    },
  ],
  end: 'Thanks, Alex! Good luck at 2. I’ll check in with you tonight.',
};

export const evening: { turns: Turn[]; end: string } = {
  turns: [
    {
      agent: 'This morning you mentioned your lab presentation at 2 PM. How did it turn out?',
      ctx: 'plan',
      options: [
        { text: 'It went okay! Glad it’s done.', value: 'The presentation went okay', tone: 'calm' },
        { text: 'Rough. The Q&A was tough.', value: 'The presentation felt rough', tone: 'stress' },
      ],
    },
    {
      agent: moment('talk').tonight!,
      ctx: 'talk',
      map: true,
      options: [
        { text: 'I was wrapping up, feeling pretty anxious waiting for the Q&A.', value: 'Anxious, waiting for the Q&A', tone: 'stress' },
        { text: 'Nervous, but kind of excited too.', value: 'Nervous and a little excited', tone: 'unsure' },
      ],
    },
    {
      agent: 'Would you call that stressful, or more just nervous anticipation?',
      ctx: 'talk',
      options: [
        { text: 'A bit stressful, honestly.', value: 'Stressful', tone: 'stress' },
        { text: 'Just nervous anticipation.', value: 'Anticipation, not stress', tone: 'calm' },
      ],
    },
    {
      agent: moment('dinner').tonight!,
      ctx: 'dinner',
      options: [
        { text: 'Great! We were laughing a lot. More excited than stressed.', value: 'Excited, not stressed', tone: 'calm' },
        { text: 'Actually, we had a tense conversation.', value: 'A tense conversation', tone: 'stress' },
      ],
    },
    {
      agent: moment('quiet').tonight!,
      ctx: 'quiet',
      options: [
        { text: 'Kind of. I was rushing to finish my slides and worrying about the Q&A.', value: 'Stressed, with no spike on the watch', tone: 'stress' },
        { text: 'Not really, just prepping slides.', value: 'Calm', tone: 'calm' },
      ],
    },
  ],
  end: 'Thanks for walking me through your day, Alex. Rest well tonight!',
};
