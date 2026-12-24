export type Slot = 0 | 1 | 2 | 3; // morning, afternoon, evening, night
export type Tier = 0 | 1 | 2 | 3 | 4; // 0%, <25%, <75%, <100%, 100%

export interface Speaker {
  name: string;
  initials: string;
  image: string;
  hue: [string, string];
  any: string[];
  time?: [string, string, string, string];
  tier?: [string, string, string, string, string];
  /** Chapter / tab ids where this speaker may greet. Omitted = any. */
  chapters?: string[];
  /** Extra gate; speaker is only eligible while this returns true. */
  when?: (ctx: GreetingContext) => boolean;
}

export interface GreetingContext {
  chapterId: string;
  checked: Record<string, boolean | undefined>;
}

// All lines are original, written in each character's voice. No story spoilers.
import { EXTRA_SPEAKERS } from './greetingCast';

const CORE: Speaker[] = [
  {
    name: 'Jason',
    chapters: ['prologue', 'c1', 'c5', 'pg-robberies', 'complete'],
    initials: 'J',
    image: '/characters/jason.jpg',
    hue: ['#3ce2e8', '#1d6f86'],
    any: [
      'Quiet job. That is all I asked for. Quiet.',
      'I do not trust anything that says "easy money".',
      'Checklist, huh. Fine. At least this one does not shoot back.',
      'Every plan survives until Lucia reads it.',
    ],
    time: [
      'Morning. Coffee first, felony second.',
      'Afternoon. Perfect weather for a bad decision.',
      'Evening. Sunset looks good on the getaway road.',
      'Night. I sleep in short shifts. Occupational habit.',
    ],
    tier: [
      'Zero percent. We start clean, so nothing to explain yet.',
      'Slow start. I have seen worse. I have caused worse.',
      'Halfway-ish. This is where people get cocky. Do not.',
      'Almost there. Do not rush the last few. That is how it goes wrong.',
      'Hundred percent. Never thought I would say it. We actually finished the job.',
    ],
  },
  {
    name: 'Lucia',
    chapters: ['prologue', 'c2', 'c5', 'pg-contacts', 'complete'],
    initials: 'L',
    image: '/characters/lucia.jpg',
    hue: ['#ff4fa3', '#9b2a6a'],
    any: [
      'Tick the boxes. Take the money. Keep moving.',
      'I did not come this far to leave anything unchecked.',
      'Jason has a plan. I have a better one.',
      'Pretty list. Let us make it ugly for somebody.',
    ],
    time: [
      'Morning already? Good. The day has not seen what I can do yet.',
      'Afternoon. Heat is up and so is my patience. Barely.',
      'Evening. The city looks best when it owes me.',
      'Late night. Best hours for a clean exit.',
    ],
    tier: [
      'Empty list. Beautiful. Nothing is stopping us yet.',
      'Barely started and already behind. Fix that.',
      'Past the middle. Now we get picky about what is left.',
      'So close. I can smell the finish line, and it smells like cash.',
      'All done. And you doubted me. Not you, I mean Jason.',
    ],
  },
  {
    name: 'Cal',
    chapters: ['c1', 'missables', 'pg-vehicles', 'pg-contacts', 'pg-challenges'],
    initials: 'C',
    image: '/characters/cal.jpg',
    hue: ['#ffa63d', '#a85a12'],
    any: [
      'Great news. I have a scheme. Bad news: it is the same scheme.',
      'What could go wrong? Do not answer that.',
      'I never said it was legal. I said it was fun.',
      'Think big, bail early. That is my whole philosophy.',
    ],
    time: [
      'Morning! Bright, early, suspiciously awake. Let us scheme.',
      'Afternoon. Prime hustle hours. Lunch is a business expense.',
      'Evening! Drinks on someone else. Probably you.',
      'Night. When the best bad ideas arrive. Pull up a chair.',
    ],
    tier: [
      'A blank slate. You know what blank slates need? Chaos.',
      'Little progress. Still better than my last three businesses.',
      'Midway! Statistically I should celebrate. Statistically.',
      'Almost done. Do not look at the last few. Looking jinxes it.',
      'One hundred percent. I am telling people it was my idea.',
    ],
  },
  {
    name: 'Boobie',
    chapters: ['c3', 'side-sf', 'side-other', 'pg-activities'],
    initials: 'B',
    image: '/characters/boobie.jpg',
    hue: ['#a27bff', '#4a2f9c'],
    any: [
      'Business is business, and business is booming.',
      'Everybody wants a cut. I am the cut.',
      'I only deal in cash, charm, and a little intimidation.',
      'Sit down. Have a drink. Tell me what you need.',
    ],
    time: [
      'Morning. The money does not wait, and neither do I.',
      'Afternoon. Deals are best made with a long lunch.',
      'Evening. The club opens, the checklist closes.',
      'Night. This is when my phone rings and your problems start.',
    ],
    tier: [
      'Nothing ticked. That is not a record. That is a rumor.',
      'Starting small. Every empire does.',
      'Midway. Now we are talking numbers.',
      'Nearly there. I like that. I like closing.',
      'Complete. Pleasure doing business with you.',
    ],
  },
  {
    name: "Dre'Quan",
    chapters: ['c3', 'side-sf', 'side-other', 'pg-collections'],
    initials: 'D',
    image: '/characters/drequan.jpg',
    hue: ['#4be3a0', '#177a54'],
    any: [
      'I am not saying it is a hit. I am saying it is a hit.',
      'Hustle first, hype second, receipts always.',
      'Everybody got a story. Mine has a better beat.',
      'Keep that checklist tight. Tracks and plans both.',
    ],
    time: [
      'Morning. Studio light hits different, trust me.',
      'Afternoon. Perfect time to talk numbers and bad contracts.',
      'Evening. Mix is done, so go celebrate.',
      'Night session. Best verses show up after midnight.',
    ],
    tier: [
      'Blank page. Blank pages are where hits start.',
      'First verse down. Keep writing.',
      'Bridge section. This is where it gets interesting.',
      'Last chorus. Hold the note, do not drop it now.',
      'Platinum. Obviously. Was never in doubt.',
    ],
  },
  {
    name: 'Raul',
    chapters: ['c4', 'pg-weapons', 'pg-gangs', 'pg-robberies'],
    initials: 'R',
    image: '/characters/raul.jpg',
    hue: ['#ff5d6c', '#8f2230'],
    any: [
      'I have an idea. Nobody asked, but it is loud.',
      'Planning is just fear with a spreadsheet.',
      'Slow is smooth. Smooth is boring. Let us go.',
      'If it explodes, I call it a feature.',
    ],
    time: [
      'Morning! Why is everyone sleeping through the good hours?',
      'Afternoon. Hot, bright, perfect for loud decisions.',
      'Evening. Sunset is just the sky taking a bow for us.',
      'Night. Excellent. The cameras are tired too.',
    ],
    tier: [
      'Zero? Good. Plenty of room for a spectacle.',
      'A little progress. A little noise. We are getting there.',
      'Past halfway. Time to make a mess you can be proud of.',
      'Almost finished. Please let me press something big.',
      'Done! Can we celebrate by breaking something? Asking for me.',
    ],
  },
  {
    name: 'Real Dimez',
    chapters: ['c4', 'side-sf', 'pg-vehicles', 'pg-activities', 'pg-gangs'],
    initials: 'RD',
    image: '/characters/real-dimez.jpg',
    hue: ['#3ce2e8', '#a27bff'],
    any: [
      'Smash that checklist, fam. Algorithm loves a completionist.',
      'Cameras up. Today is content, tomorrow is a crime scene.',
      'If it is not filmed, did you even loot it?',
      'Let us get the numbers up. Mine and yours.',
    ],
    time: [
      'Morning stream! Hydrate, hustle, repeat.',
      'Afternoon grind. Lighting is perfect, plan is not.',
      'Evening vibes. Golden hour does half the work.',
      'Late night live. Chat is wild, so am I.',
    ],
    tier: [
      'Zero percent? Perfect. Day one content.',
      'Early days. Every viral run starts like this.',
      'Midway! Engagement is climbing, so keep posting.',
      'Nearly there. Do not drop the finale, the fans are waiting.',
      'Hundred percent. That is a pinned post right there.',
    ],
  },
  {
    name: 'Donnie',
    chapters: ['c1'],
    initials: 'D',
    image: '/characters/donnie.jpg',
    hue: ['#ff8a5c', '#7a2e1f'],
    // Until "Don Gone" is checked off.
    when: ({ checked }) => !checked['c1-don-gone'],
    any: [
      'Easy money, Jason. I keep telling you, it is right there.',
      'The boat is fine. Probably. Do not check the boat.',
      'Relax. Nobody ever got hurt by a checklist.',
      'I have a plan. It is a good one. Do not ask for details.',
    ],
    time: [
      'Morning. Too early for work, perfect for a scheme.',
      'Afternoon. Sun is out, so is my luck.',
      'Evening. Good time to move product. Or sit. Mostly sit.',
      'Night. Best business happens when nobody is looking.',
    ],
    tier: [
      'Zero percent? You are making me look productive.',
      'Slow start. I have started slower. Many times.',
      'Halfway. Look at us, practically legitimate.',
      'Almost done. Do not forget my cut.',
      'Hundred percent. I would say I helped. I did not.',
    ],
  },
  {
    name: 'Brian',
    chapters: ['c1', 'missables', 'side-kenton', 'pg-equipment'],
    initials: 'B',
    image: '/characters/brian.jpg',
    hue: ['#ffc857', '#8a6a1f'],
    any: [
      'Back in my day we did this without a checklist or a conscience.',
      'Keep your head down and your tab paid.',
      'Everybody wants easy. Easy is how you get caught.',
      'I have seen kids like you. Sunburned, ambitious, doomed. Good luck.',
    ],
    time: [
      'Morning. Why is everyone so cheerful. Suspicious.',
      'Afternoon. Heat is a tax on the stupid.',
      'Evening. Pour something and look innocent.',
      'Night. If you hear footsteps, they are not mine.',
    ],
    tier: [
      'Nothing done. Fine. I have waited longer for worse.',
      'Barely moving. Ever watch a boat sink slowly? Same energy.',
      'Middle stretch. Do not get comfortable. Comfortable gets you killed.',
      'Nearly done. Do not tell me about it. Just finish.',
      'All of it? Huh. I may have underestimated you. Do not repeat that.',
    ],
  },
];

export const SPEAKERS: Speaker[] = [...CORE, ...EXTRA_SPEAKERS];

export const slotForHour = (hour: number): Slot => (hour >= 22 || hour < 5 ? 3 : hour < 12 ? 0 : hour < 18 ? 1 : 2);

export const tierForPct = (pct: number): Tier => (pct <= 0 ? 0 : pct < 25 ? 1 : pct < 75 ? 2 : pct < 99.95 ? 3 : 4);

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export interface Greeting {
  name: string;
  initials: string;
  image: string;
  hue: [string, string];
  line: string;
}

export const rollGreeting = (hour: number, pct: number, ctx: GreetingContext): Greeting => {
  const eligible = (s: Speaker) => (s.chapters?.includes(ctx.chapterId) ?? false) && (s.when?.(ctx) ?? true);
  const local = SPEAKERS.filter(eligible);
  // Tabs without a cast fall back to the main characters.
  const speaker = pick(local.length ? local : CORE.filter((s) => !s.when));
  const tierLine = speaker.tier?.[tierForPct(pct)];
  const pool = [...speaker.any, ...(speaker.time ? [speaker.time[slotForHour(hour)]] : []), ...(tierLine ? [tierLine, tierLine] : [])];
  return { name: speaker.name, initials: speaker.initials, image: speaker.image, hue: speaker.hue, line: pick(pool) };
};
