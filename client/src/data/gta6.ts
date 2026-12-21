import type { Chapter, CheckItem, CountItem, Item, MissionType, Section, View, Who } from '../types';

const slug = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

type Extra = Partial<Omit<CheckItem, 'kind' | 'id' | 'name' | 'who' | 'type'>>;

const missionFactory =
  (prefix: string) =>
  (name: string, who: Who, type: MissionType, extra: Extra = {}): CheckItem => ({
    kind: 'check',
    id: `${prefix}-${slug(name)}`,
    name,
    who,
    type,
    ...extra,
  });

const counter = (id: string, name: string, total: number, extra: Partial<CountItem> = {}): CountItem => ({
  kind: 'count',
  id,
  name,
  target: total,
  total,
  ...extra,
});

/* ───────────── Shared strand missions (appear in chapter order and in Side) ───────────── */
const sf = missionFactory('sf');
const side = missionFactory('side');

const buddy = sf('Buddy?', 'JL', 'sf', {
  note: 'Kyle finale. Appears after a long wait mid-Ch3.',
  choices: ['Side with police ($5,000)', 'Side with Kyle'],
  flags: ['choice'],
});
const joinStreetRace = sf('Join a Street Race', 'J', 'sf', { note: 'Manuel’s chat after Dealer’s Choice. Hit ‘n’ Run VC, Salton. 1st = $3,000.' });
const bumperToBumper = sf('Bumper to Bumper', 'J', 'sf', { note: 'Mentor Yago. Custom Street Racing pro build. $500.' });
const raceAgainstYago = sf('Race Against Yago', 'J', 'sf', {
  note: 'Time-limited once it appears. Up to $3,800.',
  flags: ['missable', 'timed'],
});
const brotherToBrother = sf('Brother to Brother', 'J', 'sf', {
  note: 'Yago dies either way; keep his car.',
  choices: ['Tried to save Yago', 'Left him'],
  flags: ['choice'],
});
const mallRats = side('Mall Rats', 'JL', 'side', { note: 'Billy. Solo jewellery raid behind the Malibu. $12,000.' });
const yasmaniJewelry = side('Yasmani’s Jewelry Jobs', 'JL', 'optional', {
  note: 'Casa de Empeno, Richardson, Donovan Banks. Destroy CCTV at each. $20,000+. Unlocks Snap Gun.',
});
const passingTheTorch = sf('Passing the Torch', 'J', 'sf', { note: 'Pilot Pete. Sundown Private Airfield drops. $12,000.' });
const badDriver = side('Bad Driver!', 'JL', 'optional', {
  note: 'Find Felipe, Millport. Closed for good once Power Play starts.',
  choices: ['Killed Felipe ($20,000)', 'Spared Felipe (his car)'],
  flags: ['missable', 'choice'],
});
const eddieParty = side('Attend Eddie Acosta’s Party', 'JL', 'optional', {
  note: 'Heathcliff Heights. Crypto scam: paying $50,000 buys an NFT and nothing else.',
  choices: ['Refused', 'Paid $50,000'],
  flags: ['choice'],
});
const moneyIsThere = side('That’s Where The Money Is…', 'JL', 'optional', {
  note: 'Yasmani. Tail van → guard → vault. ~$80,000. Unlocks vault robberies.',
});

/* ───────────── Story ───────────── */
const p0 = missionFactory('p0');
const c1 = missionFactory('c1');
const c2 = missionFactory('c2');
const c3 = missionFactory('c3');
const c4 = missionFactory('c4');
const c5 = missionFactory('c5');

const prologue: Chapter = {
  id: 'prologue',
  label: 'Prologue',
  short: 'Pro',
  sub: 'Hamlet Correctional',
  sections: [
    {
      id: 'p0-missions',
      title: 'Missions',
      blurb: 'Lucia. Linear, nothing missable. The escape and arrest are scripted.',
      items: [p0('Prologue', 'L', 'main')],
    },
  ],
};

const chapter1: Chapter = {
  id: 'c1',
  label: 'Just Like Paradise',
  short: 'Ch 1',
  sub: 'Leonida Keys',
  sections: [
    {
      id: 'c1-missions',
      title: 'Missions',
      blurb: 'Mostly Jason. Gear Up / Lab Fees / Just a Scratch / Unwanted Attention any order; all four gate Pipework.',
      items: [
        c1('Gone Fishing', 'J', 'main', { note: 'Optional cash in red-and-white Kingfisher trailer.', flags: ['missable'] }),
        c1('Gear Up', 'J', 'main', { note: 'Ammu-Nation, Key Lento. Shotgun or tactical rifle.' }),
        c1('Lab Fees', 'J', 'main', { note: 'Brian’s lockup code 7700. $600 arrives by mailbox.' }),
        c1('Just a Scratch', 'J', 'main', { note: 'Don’t upgrade the Ganado; story replaces it.' }),
        c1('Unwanted Attention', 'J', 'main', { note: 'Red Imponte Phoenix on a tow truck. $150.' }),
        c1('Pipework', 'J', 'main', { note: 'Pick up Mandy’s Macizo cigar before leaving.', flags: ['missable'] }),
        c1('Hey Arnold!', 'J', 'main', { choices: ['Spared Arnold', 'Killed Arnold'], flags: ['choice'] }),
        c1('Island Dreams', 'J', 'main', { note: 'Two harpoon hits save Dobbs. $400. Unlocks Kenton dives.', choices: ['Saved Dobbs', 'Dobbs eaten'], flags: ['choice'] }),
        c1('Feng Shui', 'J', 'main', { note: 'TV → table → couch → chair. Tenebrae Lux stall: pause → Exit Game.' }),
        c1('Get Lucia’s Clothes', 'J', 'optional', { note: 'Andy, Manatee’s Rest. Before Coming Home.', flags: ['missable'] }),
        c1('Pick Up Groceries', 'J', 'optional', { flags: ['missable'] }),
        c1('Buy Flowers', 'J', 'optional', { flags: ['missable'] }),
        c1('Buy Lucia a Necklace', 'J', 'optional', { note: '~$475. Used as motel collateral in Ch2.', flags: ['missable'] }),
        c1('Get The Chop', 'J', 'optional', { note: 'Barnacle Beauties haircut.', flags: ['missable'] }),
        c1('Coming Home', 'J', 'main', { note: 'All 5 errands + house repairs first → relationship starts at 3/4.' }),
        c1('Clean Up After Donnie', 'J', 'main', { note: '$600 arrives by mailbox.' }),
        c1('Buck Me', 'JL', 'main', { note: 'Unlocks BuckMe + Family Savings (never withdrawable).' }),
        c1('Down to Earth', 'JL', 'main', { note: 'Next morning: accept balcony meditation with Lucia (trophy).', flags: ['missable'] }),
        c1('Deposit Cash Into BuckMe', 'J', 'task'),
        c1('Save for the Future', 'JL', 'task', { note: 'Family Savings tiers raise checking limit. Aim $5k before Tourist Trap.' }),
        c1('Find the Lost Drugs', 'J', 'optional', { note: 'Recreation Area, Burned Houses, Pelican Valley, Thorpe Adventures.' }),
        c1('Day Release', 'JL', 'main', { note: 'Go with Jason after the yacht for relationship boost.' }),
        c1('Clock Out', 'J', 'optional', { note: 'Answer Lucia’s call; pick up before 4pm in a vehicle.', flags: ['missable', 'timed'] }),
        c1('Clear Skies', 'J', 'main', { note: 'Scan bikers’ motorbikes with WAiNK.' }),
        c1('Building a Life', 'J', 'task'),
        c1('Swamped', 'J', 'main', { choices: ['Told Lucia about Brian', 'Kept it quiet'], flags: ['choice'] }),
        c1('Don Gone', 'J', 'main', { note: 'Take Donnie’s H&L .38 from the boot BEFORE destroying the car.', flags: ['missable'] }),
        c1('Donnie’s Lost Drugs', 'J', 'task', { note: 'Sunken boat off Corsair Key. $1,200 at Brian’s lockup.' }),
        c1('Recalibration', 'J', 'main', { note: 'Last safe point. Separate save. Sell loot, bank cash, finish Shirley.', flags: ['ponr'] }),
        c1('Tourist Trap', 'JL', 'main', { note: 'Lose Jason’s house, pocket cash, Shirley’s errands.', flags: ['ponr'] }),
        c1('Home Sweet Home', 'L', 'main'),
        c1('Discharge Time', 'L', 'main', { note: 'Wheelchair shotgun section as Jason. Save after.' }),
      ],
    },
  ],
};

const chapter2: Chapter = {
  id: 'c2',
  label: 'Paradise Lost',
  short: 'Ch 2',
  sub: 'Port Gellhorn',
  sections: [
    {
      id: 'c2-missions',
      title: 'Missions',
      blurb: 'Lucia until Breakfast Run; free switching from Coffee Break. $15,000 needed to leave.',
      items: [
        c2('What’s in the Bag?', 'L', 'main'),
        c2('Take Care of Jason', 'L', 'task'),
        c2('Overnight Charges', 'L', 'task', { note: 'Reception wall map fills in Port Gellhorn.' }),
        c2('Just Moved In', 'L', 'main', { note: 'Eight items at the Alpha store.' }),
        c2('Girls’ Trip', 'L', 'main', { note: 'Pick Defuse twice at the car wash. Stuck? Call Dunk.', choices: ['Defused', 'Fought the Kolts'], flags: ['choice'] }),
        c2('Pick Up A Gun', 'L', 'optional'),
        c2('Moses', 'L', 'main', { note: 'Unlocks Slim Jim, Scooter Bros, car registration, Moses fence.' }),
        c2('New Look', 'L', 'task'),
        c2('How Do I Look?', 'L', 'task'),
        c2('Painkiller Supplier', 'L', 'task'),
        c2('Ambulance Chaser', 'L', 'main'),
        c2('Behind on Payments', 'L', 'task', { note: '$900 rent. Necklace returned.' }),
        c2('Slam Dunk', 'L', 'main', { note: 'Loot Dr Bill (~$1,000). $1,700 next day. Dunk becomes fence.' }),
        c2('Daily Driver', 'L', 'main', { note: 'Undamaged ’82 Crawler = +$500. Unlocks garages app.' }),
        c2('Breakfast Run', 'JL', 'main'),
        c2('Coffee Break', 'JL', 'main', { note: 'Unlocks switching, Bret Vogel (Jason only), Billy.' }),
        c2('Hit Avery Pawn', 'JL', 'optional'),
        c2('Hit Kingpin Bowling', 'JL', 'optional', { note: 'Bring sticky bombs. Watch + shotgun + safe → Let’s Go Bowling.' }),
        c2('Impounded Vehicle', 'JL', 'optional'),
        c2('Prepare for Vice City', 'JL', 'task', { note: 'Reach $15,000 (BuckMe counts).' }),
        c2('Afternoon Delight', 'JL', 'main', { note: 'Delights safe code 2008. $10,000 next day.', choices: ['Jason danced', 'Jason refused'], flags: ['choice'] }),
        c2('Checking Out', 'JL', 'main', { note: 'Motel lost. Sell to Dunk first. Bike-death bug: restart.', flags: ['ponr'] }),
      ],
    },
  ],
};

const chapter3: Chapter = {
  id: 'c3',
  label: 'Tits Ass Drug Money',
  short: 'Ch 3',
  sub: 'Vice City',
  sections: [
    {
      id: 'c3-missions',
      title: 'Missions',
      blurb: 'Bayside apt 201. Raul, Dre’Quan, Boobie, Tyrone and Mia threads run in parallel.',
      items: [
        c3('Welcome to Vice City', 'JL', 'main'),
        c3('Dealer’s Choice', 'J', 'main', { choices: ['Pure product', 'Cut product'], flags: ['choice'] }),
        joinStreetRace,
        c3('Dubious Provenance', 'JL', 'main', {
          note: 'Three parts. Part 3 (~$2,500 storage unit) lost if statue not given before Ch3 ends.',
          choices: ['Gave statue + trusted Halifax', 'Kept statue', 'Shot Halifax'],
          flags: ['choice', 'missable'],
        }),
        c3('Mami Knows Best', 'L', 'main'),
        c3('Get Your Wheels', 'JL', 'optional'),
        c3('Tyrone', 'J', 'main'),
        c3('Here, Kitty Kitty', 'J', 'main', { note: 'Unlocks Tyrone fence + Kitty Litter labs.' }),
        c3('Send Money to Lorena', 'L', 'task'),
        c3('Encrypted Hard Drive', 'JL', 'task'),
        c3('Boobie Time', 'J', 'main', { note: 'Unlocks Yasmani fence (best jewellery/bills prices).' }),
        buddy,
        c3('Meet the Heders', 'JL', 'main', { note: 'Order Surf and Turf. Unlocks cut-off tool.', choices: ['Took cigar', 'Declined cigar'], flags: ['choice'] }),
        yasmaniJewelry,
        bumperToBumper,
        c3('Car Service', 'L', 'main', { note: 'Silenced K17 in nearby car boot. Unlocks Randy. $3,000.' }),
        c3('Send More Money to Lorena', 'L', 'task'),
        c3('Top Billing', 'JL', 'main'),
        c3('First Impressions', 'JL', 'main', { note: 'Shoot tyres, not cops. $3,000.' }),
        c3('Caught Slipping', 'JL', 'main'),
        c3('Crosstown Traffic', 'JL', 'main', { note: '$3,000.' }),
        c3('Credit Check', 'JL', 'main', { note: 'Dye pack jammer → marked bills, bank jobs, Payday Loans. $6,000.' }),
        c3('Clonin’ Keys, Makin’ GS', 'JL', 'main', { note: 'Key Cloner + Randy’s Wish List. $21,250 + $10,000 condition.' }),
        c3('Ride or Die', 'J', 'main', { choices: ['Stole sneakers (basketball)', 'Paid $1,580'], flags: ['choice'] }),
        c3('Raul’s Next Job', 'JL', 'task'),
        raceAgainstYago,
        c3('Sinfrontera National Bank', 'JL', 'main'),
        c3('Security Expert', 'JL', 'main'),
        c3('Heist Planning', 'JL', 'task'),
        c3('Company Property', 'JL', 'main', { note: 'Every crate saved = more heist time.' }),
        c3('Safe Word', 'JL', 'main', { note: 'Gil’s Kalinga .50. Avoid gravestones.', choices: ['Declined to participate', 'Participated further'], flags: ['choice'] }),
        c3('The Missing Link', 'L', 'main', { note: 'Grab Monty’s 1992 Pistol now.', choices: ['Left Monty on land', 'Fed to alligator'], flags: ['choice', 'missable'] }),
        mallRats,
        brotherToBrother,
        c3('Cooties', 'L', 'main', { note: 'Reward: Bae-Luxe’s bat.' }),
        c3('Hidden Charges', 'JL', 'main', { note: 'Plant all three tower charges.' }),
        c3('Bricked Up', 'JL', 'main', { note: 'Grab red bag of bricks or lose $3,500. Park outside red zone.', flags: ['missable'] }),
        c3('South Leonida Real Estate', 'L', 'main', { note: 'Shoot Viper while he talks.' }),
        c3('The Cartel Heist', 'JL', 'main', { note: 'Sell loot + manual save first. $120,000.', flags: ['ponr'] }),
      ],
    },
  ],
};

const chapter4: Chapter = {
  id: 'c4',
  label: 'Vice City, Baby',
  short: 'Ch 4',
  sub: 'Ocean Beach',
  sections: [
    {
      id: 'c4-missions',
      title: 'Missions',
      blurb: 'Y Hotel room 701. From Making Gainz to VCIA Takedown the pair can’t be seen together in public.',
      items: [
        c4('Ocean Beach', 'JL', 'main'),
        c4('Another Life', 'L', 'main', { note: 'BuckMe Black ($2m limit).' }),
        c4('Pool Day', 'JL', 'task', { note: 'Unlocks Eddie’s party and Pilot Pete.' }),
        passingTheTorch,
        c4('Company Cars', 'JL', 'main', { note: 'Pfister Comet S2 has best stats for Jason.' }),
        c4('Lawyer Up', 'JL', 'main'),
        c4('It’s A Date!', 'JL', 'optional'),
        c4('Party Hard', 'JL', 'main', { note: 'Silenced weapon recommended; hostages present.' }),
        c4('Heavy Lifting', 'JL', 'main'),
        c4('Pay Abe’s Fee', 'JL', 'task'),
        c4('Photo/Shoot', 'JL', 'main', { note: '$6,000 + Roxy’s and Bae-Luxe’s W-10s.' }),
        badDriver,
        eddieParty,
        c4('Making Gainz', 'L', 'main', { flags: ['ponr'], note: 'Couple can’t be seen together until VCIA Takedown.' }),
        c4('Blood Sweat and Gear', 'L', 'task'),
        c4('Too Much Baggage', 'J', 'main'),
        c4('Watch It', 'J', 'main'),
        c4('Amateur Hour', 'L', 'main'),
        c4('Call Nate', 'L', 'task'),
        c4('Cash Injections', 'L', 'main'),
        c4('Dirty Work', 'JL', 'main'),
        c4('Nate Will Be in Touch', 'L', 'task'),
        c4('Adventures in Babysitting', 'J', 'main'),
        c4('Rafa’s Kidnapping', 'J', 'task'),
        c4('Fresh Evidence', 'J', 'main'),
        c4('Child’s Play', 'JL', 'main'),
        c4('This is a Free Call From…', 'L', 'optional', { flags: ['missable', 'timed'] }),
        c4('Power Play', 'JL', 'main', { note: 'Starting this closes Bad Driver!' }),
        c4('Close Surveillance', 'J', 'main'),
        c4('Delivery Method', 'J', 'main'),
        c4('Team Building', 'L', 'main'),
        c4('Fully Catered', 'JL', 'main'),
        c4('Heist Plans in Place', 'JL', 'task'),
        c4('Headliners', 'JL', 'main'),
        c4('VCIA Takedown', 'JL', 'main', { note: 'Fresh save; finish hourglass jobs first.', flags: ['ponr'] }),
        c4('Tie Up Loose Ends', 'JL', 'task'),
        moneyIsThere,
        c4('Call Valentina Back', 'JL', 'task'),
        c4('Sunset', 'JL', 'main', { spoiler: true }),
        c4('Starting From Zero', 'JL', 'main', { note: 'Chapter finale. Save before and after.', spoiler: true }),
      ],
    },
  ],
};

const chapter5: Chapter = {
  id: 'c5',
  label: 'Top of the World, Ma',
  short: 'Ch 5',
  sub: 'Finale',
  sections: [
    {
      id: 'c5-missions',
      title: 'Missions',
      blurb: 'Ending reportedly reflects choices, relationship, criminal profile and investments. Keep a save before Ch5.',
      items: [
        c5('Bird in the Hand', 'JL', 'main', { spoiler: true }),
        c5('Taking Liberties', 'JL', 'main', { spoiler: true }),
        c5('Doggie Bag', 'L', 'main', { spoiler: true }),
        c5('VC Baby', 'JL', 'main', { spoiler: true }),
        c5('Operation Savage Glory', 'JL', 'main', { spoiler: true }),
        c5('Honest Abe', 'JL', 'task', { spoiler: true }),
        c5('Unfinished Business', 'JL', 'task', { spoiler: true }),
        c5('Pay Abe’s Fee', 'JL', 'task'),
        c5('Protective Custody', 'JL', 'main', { spoiler: true }),
        c5('The End of the Road', 'JL', 'main', { note: 'Final mission. Separate save first for other endings.', flags: ['ponr'], spoiler: true }),
      ],
    },
  ],
};

const missablesChapter: Chapter = {
  id: 'missables',
  label: 'Missables',
  short: 'Miss',
  sub: 'Grab before they go',
  sections: [
    {
      id: 'mx-c1',
      title: 'Chapter 1',
      items: [
        { kind: 'check', id: 'mx-kingfisher-cash', name: 'Kingfisher trailer cash', note: 'Gone Fishing, red-and-white trailer.' },
        { kind: 'check', id: 'mx-mandy-cigar', name: 'Mandy’s Macizo cigar', note: 'Pipework.' },
        { kind: 'check', id: 'mx-lucia-errands', name: 'All 5 Lucia errands + house repairs', note: 'Before Coming Home.' },
        { kind: 'check', id: 'mx-balcony-meditation', name: 'Balcony meditation with Lucia', note: 'Morning after Down to Earth. Only missable trophy item.' },
        side('Get Shirley’s Rum', 'J', 'side', { note: '~$1,300 in parrot cage, backyard.' }),
        side('Steal the Scooter', 'J', 'side'),
        { kind: 'check', id: 'mx-donnie-hl38', name: 'Donnie’s H&L .38', note: 'Don Gone, boot of car.' },
        { kind: 'check', id: 'mx-bank-cash', name: 'Bank pocket cash before Tourist Trap' },
      ],
    },
    {
      id: 'mx-c2',
      title: 'Chapter 2',
      items: [{ kind: 'check', id: 'mx-dunk-sell', name: 'Fence stolen goods to Dunk', note: 'Before Checking Out.' }],
    },
    {
      id: 'mx-c3',
      title: 'Chapter 3',
      items: [
        { kind: 'check', id: 'mx-provenance-3', name: 'Dubious Provenance Part 3', note: 'Give Halifax the statue before Ch3 ends.' },
        raceAgainstYago,
        { kind: 'check', id: 'mx-monty-pistol', name: 'Monty’s 1992 Pistol', note: 'The Missing Link.' },
        { kind: 'check', id: 'mx-bricks', name: 'Boobie’s bricks ($3,500)', note: 'Bricked Up, first room.' },
      ],
    },
    {
      id: 'mx-c4',
      title: 'Chapter 4–5',
      items: [
        badDriver,
        { kind: 'check', id: 'mx-hourglass', name: 'Clear hourglass (timed) jobs', note: 'Before VCIA Takedown.' },
        { kind: 'check', id: 'mx-ending-save', name: 'Manual save before Chapter 5', note: 'Needed to see other endings.' },
      ],
    },
  ],
};

/* ───────────── Side ───────────── */
const shirleyRum = missablesChapter.sections[0]!.items[4] as CheckItem;
const shirleyScooter = missablesChapter.sections[0]!.items[5] as CheckItem;

const sideChapter: Chapter = {
  id: 'side-sf',
  label: 'Strangers & Freaks',
  short: 'S&F',
  sub: 'Trophy strands',
  sections: [
    {
      id: 'sf-kirk',
      title: 'Kirk · Skunk Ape',
      blurb: 'Read the Skunk Ape flyer in Ch1. Night hunts.',
      items: [
        sf('Search for the Skunk Ape', 'J', 'sf', { note: 'Pelican River at night. $1,000.' }),
        sf('Find 3 tree effigies', 'J', 'sf', { note: 'Pelican Valley. Text Kirk the locations.' }),
        sf('Help Kirk Find Mr. Mangrove', 'L', 'sf', {
          note: 'Ch2+, Lucia, night.',
          choices: ['Tranquillised ($10,000)', 'Shot Kirk', 'Let Mangrove kill Kirk'],
          flags: ['choice'],
        }),
      ],
    },
    {
      id: 'sf-kyle',
      title: 'Kyle · McKittrick Farm',
      blurb: 'Flyer near the Starlet Motel, Ch2.',
      items: [
        sf('Check Out McKittrick Farm', 'JL', 'sf', { note: 'Crop-dusting. $400.' }),
        sf('Collect Chemicals for Kyle', 'JL', 'sf', { note: 'Take the van; $5,000 price is a bad deal. $1,000.' }),
        buddy,
      ],
    },
    {
      id: 'sf-bret',
      title: 'Bret Vogel · Hunting',
      blurb: 'Texts after Coffee Break, Jason only.',
      items: [
        sf('Veteran Hunted', 'J', 'sf', { note: 'Clean head/heart shot. $500 + Killtelligence SM-69.' }),
      ],
    },
    { id: 'sf-yago', title: 'Yago · Street Racing', blurb: 'Jason only, Ch3.', items: [joinStreetRace, bumperToBumper, raceAgainstYago, brotherToBrother] },
    {
      id: 'sf-pete',
      title: 'Pilot Pete',
      blurb: 'Jason only, after Pool Day (Ch4). Check fuel.',
      items: [
        passingTheTorch,
        sf('Backseat Pilot', 'J', 'sf', { note: 'Timed drops, Wild Hog Airfield. $20,000.' }),
        sf('Pete’s Deliveries', 'J', 'sf', { note: '$20,000 each.' }),
      ],
    },
  ],
};

const otherStrands: Chapter = {
  id: 'side-other',
  label: 'Side Strands',
  short: 'Side',
  sub: 'Contacts & jobs',
  sections: [
    { id: 'os-shirley', title: 'Shirley', blurb: 'Ch1, Jason. Gone once Tourist Trap starts.', items: [shirleyRum, shirleyScooter] },
    {
      id: 'os-cal-kenton',
      title: 'Cal & Kenton',
      items: [
        side('Catch a Bigger Fish', 'J', 'side', { note: 'Stoplight parrotfish >2lb, Gambit Bay. Drop anchor. Baited My Tackle.' }),
        side('Kenton treasure dives unlocked', 'J', 'side', { note: 'After Island Dreams. Track sets under Progress › Collections.' }),
      ],
    },
    {
      id: 'os-moses',
      title: 'Moses',
      items: [
        side('Steal Vehicles for Moses', 'L', 'side', { note: 'Yosemite 1500, Karin Futo (Draper Island) etc.' }),
        side('Collect Moses’ Gift', 'JL', 'side', { note: 'Unique Sultan after all orders.' }),
      ],
    },
    {
      id: 'os-billy',
      title: 'Billy',
      blurb: 'Wyman points you to Billy after Coffee Break.',
      items: [
        side('Thrillbillies', 'JL', 'side', { note: 'Mud race, finish above last. Up to $2,500.' }),
        side('Twist Wrist, Smash, Grab', 'JL', 'side', { note: 'Armoured van. $2,000.' }),
        mallRats,
        side('The Impaler', 'JL', 'side', { note: 'Ambrosia impound. Lose cops in train tunnel.' }),
        side('Hometown Heroes', 'JL', 'side', { note: '$10,000. Lone Rider trophy.' }),
      ],
    },
    {
      id: 'os-andy',
      title: 'Andy · Cellerica',
      blurb: 'Lucia only, Ch3.',
      items: [
        side('Climbing the Cellerichain', 'L', 'side'),
        side('Pay Andy’s $5,000 fee', 'L', 'side', { note: 'Refunded at the end.' }),
        side('Peach!', 'L', 'side'),
        side('Read the Label', 'L', 'side', { note: '$1,800.' }),
        side('Puff Puff Pass', 'L', 'side', { note: '$10,000. Road to Rehabilitation.' }),
      ],
    },
    { id: 'os-yasmani', title: 'Yasmani', items: [yasmaniJewelry, moneyIsThere] },
    {
      id: 'os-misc',
      title: 'Randy · Tyrone · Dunk · Others',
      items: [
        counter('ct-randy', 'Randy’s Wish List cars', 16, { note: 'Supply & Demand trophy.' }),
        side('Spin On This', 'J', 'side', { note: 'Destroy Kitty Litter labs, then main lab near Grayson. $10,000.' }),
        side('Dunk’s Robbery Tips', 'JL', 'side'),
        eddieParty,
        side('Collect Felipe’s Gift', 'JL', 'side', { note: 'Only if Felipe spared.' }),
      ],
    },
  ],
};

/* ───────────── Collectibles & activities ───────────── */
const cardSets: [string, number][] = [
  ['Vice City Flamingos', 24],
  ['Vice City Narcos', 24],
  ['Vice City Manatees', 24],
  ['Vice City Club De Fútbol', 30],
  ['Liberty City Swingers', 24],
  ['Liberty City Penetrators', 24],
  ['Liberty City Wrath', 24],
  ['Los Santos Corkers', 24],
  ['Los Santos Panic', 24],
  ['Los Santos Pounders', 24],
  ['Backyard Wrestling', 12],
  ['America’s Next Top Hooker', 24],
  ['Delights Dancers', 18],
  ['Jack of Hearts Dancers', 36],
  ['Nine1Nine Dancers', 36],
  ['The Legends of Ratface', 36],
  ['Right Wing: America’s Hero', 36],
  ['Ed Comics Universe', 36],
];
const cardItems = cardSets.map(([name, n]) => counter(`card-${slug(name)}`, name, n));

const tab = (id: string, label: string, sub: string, sections: Section[], short = label): Chapter => ({ id, label, short, sub, sections });

const vehiclesChapter = tab('pg-vehicles', 'Vehicles', '558 vehicles', [
  {
    id: 'vh-base',
    title: 'Base models',
    items: [counter('ct-vehicles', 'Base model vehicles scanned', 277)],
  },
  {
    id: 'vh-standout',
    title: 'Standout vehicles',
    items: [
      counter('ct-standout', 'Standout vehicles scanned', 281),
      counter('ct-girlypop', 'Girlypop standout vehicles', 16, { note: 'Neon Jungle screen filter.' }),
    ],
  },
]);

const weaponsChapter = tab('pg-weapons', 'Weapons', '196 weapons', [
  {
    id: 'wp-base',
    title: 'Standard issue',
    items: [counter('ct-weapons', 'Standard issue weapons found', 66, { note: 'Firearms, melee and explosives.' })],
  },
  {
    id: 'wp-variants',
    title: 'Variants',
    items: [counter('ct-weapon-variants', 'Unique weapon variants', 130)],
  },
]);

const animalsChapter = tab('pg-animals', 'Animals', '255 species', [
  {
    id: 'an-all',
    title: 'Wildlife',
    items: [counter('ct-animals', 'Animals studied', 255, { note: 'Binoculars or a weapon scope are enough.' })],
  },
]);

const equipmentChapter = tab('pg-equipment', 'Equipment', '12 items', [
  {
    id: 'eq-all',
    title: 'Tools & supplies',
    items: [counter('ct-equipment', 'Equipment acquired', 12)],
  },
]);

const collectionsChapter = tab(
  'pg-collections',
  'Collections',
  'Cards, WAiNK & exploration',
  [
    { id: 'cards', title: 'Collectible Cards', blurb: 'Only complete sets count. 15 of 18 needed for 100%. Small sets first. 480 cards · 18 sets.', items: cardItems },
    {
      id: 'co-waink',
      title: 'WAiNK Locations',
      items: [counter('ct-waink', 'WAiNK locations scanned', 108, { note: 'Scanned with the WAiNK app. 100 needed for 100%.' })],
    },
    {
      id: 'co-explore',
      title: 'Exploration',
      items: [
        counter('ct-kenton', 'Kenton treasure sets', 7),
        counter('ct-underwater', 'Underwater Discoveries', 33),
        counter('ct-magazines', 'Magazines, Books & Comics', 34, { note: 'Some locations lock as the story moves.' }),
        counter('ct-bookswaps', 'Book Swaps', 7),
        counter('ct-meditation', 'Meditation spots', 18, { note: 'Each spot counts once per character.' }),
        counter('ct-flamingos', 'Cocaine Flamingos', 125, { note: '50 unlocks Inflatable Flamingo spawn.' }),
        counter('ct-playlists', 'Unique Playlists', 2, { note: 'Scan posters. Vault Radio: gas mask poster in The Vault.' }),
        counter('ct-styles', 'Discovered styles', 79),
        counter('ct-watches', 'Luxury Watches', 34, { note: '10 → Move Time Forward, 20 → Pause Time cheats.' }),
      ],
    },
  ],
);

const activitiesChapter = tab('pg-activities', 'Activities', 'Sport, racing & stunts', [
  {
    id: 'ac-sport',
    title: 'Sports',
    items: [
      counter('ct-pool', 'Pool opponents defeated', 7),
      counter('ct-minigolf', 'Mini golf locations', 3),
      counter('ct-hoops', 'Basketball hoops', 100),
    ],
  },
  {
    id: 'ac-racing',
    title: 'Racing',
    items: [counter('ct-races', 'Unique races won', 40), counter('ct-racegold', 'Race challenge gold medals', 13)],
  },
  { id: 'ac-range', title: 'Shooting Ranges', items: [counter('ct-rangegold', 'Shooting range gold medals', 42)] },
  {
    id: 'ac-games',
    title: 'Games',
    items: [counter('ct-videogames', 'Video games played', 4, { note: 'Tenebrae Lux, Street Trash III, Time Jackers Rewind, Bang For Your Buck.' })],
  },
  { id: 'ac-stunts', title: 'Stunts', items: [counter('ct-stunts', 'Stunts completed', 397)] },
  { id: 'ac-drone', title: 'Top Fun Drone Races', items: [counter('ct-drone', 'Drone time trials', 42)] },
  { id: 'ac-fishing', title: 'Fishing', items: [counter('ct-fishing', 'Fish & spots logged', 41)] },
]);

const contactsChapter = tab('pg-contacts', 'Contacts', '10 key characters', [
  {
    id: 'cn-all',
    title: 'Contacts',
    items: [
      counter('ct-contacts', 'Contacts met', 10),
      counter('ct-bret-decks', 'Bret’s Hunting Decks', 15, { note: 'Fair Game trophy.' }),
    ],
  },
]);

const gangsChapter = tab('pg-gangs', 'Gangs', '9 gangs · 39 operations', [
  {
    id: 'gg-all',
    title: 'Gangs',
    items: [counter('ct-gangs', 'Gangs completed', 9), counter('ct-gangops', 'Gang Operations cleared', 39)],
  },
]);

const robberiesChapter = tab('pg-robberies', 'Robberies', '11 categories', [
  {
    id: 'rb-jobs',
    title: 'Jobs',
    items: [
      counter('ct-bankjobs', 'Bank Jobs fully completed', 22),
      counter('ct-payday', 'Payday Loan jobs', 7),
      counter('ct-smash', 'Smash ’N’ Grabs', 35),
      counter('ct-stickups', 'Stick Ups', 91),
      counter('ct-vaults', 'Vaults hit', 8, { note: 'After That’s Where The Money Is…' }),
      { ...counter('ct-optional', 'Optional tasks completed', 100), total: undefined },
    ],
  },
  {
    id: 'rb-fenced',
    title: 'Fenced ($)',
    items: [
      counter('ct-fence-narcotics', 'Narcotics fenced', 100000, { money: true }),
      counter('ct-fence-jewelry', 'Jewelry fenced', 100000, { money: true }),
      counter('ct-fence-bills', 'Marked bills fenced', 250000, { money: true }),
      counter('ct-fence-vehicles', 'Vehicles fenced', 200000, { money: true }),
    ],
  },
]);

const challengesChapter = tab('pg-challenges', 'Challenges', '80 · 8 sets of 10', [
  {
    id: 'ch-all',
    title: 'Challenges',
    items: [counter('ct-challenges', 'Challenges completed', 80, { note: 'Unlocks after “Gone Fishing”. 8 sets of 10.' })],
  },
]);

/* ───────────── 100% completion (35 lines) ───────────── */
const isMain = (i: Item): i is CheckItem => i.kind === 'check' && i.type === 'main';
export const storyChapters = [prologue, chapter1, chapter2, chapter3, chapter4, chapter5];
export const mainMissionIds = storyChapters.flatMap((c) => c.sections.flatMap((s) => s.items.filter(isMain).map((i) => i.id)));

const line = (n: number, name: string, ref: string, target: number, weight = 1): CountItem => ({
  kind: 'count',
  id: `pc-${n}`,
  name,
  ref,
  target,
  weight,
});

const completionChapter: Chapter = {
  id: 'complete',
  label: '100% Completion',
  short: '100%',
  sub: 'A Long Road · 35 lines',
  sections: [
    {
      id: 'pc-story',
      title: 'Story & Tasks',
      blurb: 'Checklist appears after the credits; earlier progress counts. Nothing required is missable.',
      items: [
        { kind: 'count', id: 'pc-1', name: 'Story completion', target: mainMissionIds.length, derivedFrom: mainMissionIds, weight: 50 },
        line(2, 'Optional tasks completed', 'ct-optional', 100, 6),
        line(3, 'Gang Operations cleared', 'ct-gangops', 39, 3),
        line(4, 'Bank Jobs fully completed', 'ct-bankjobs', 22, 2),
        line(5, 'Payday Loan jobs fully completed', 'ct-payday', 7, 2),
        line(6, 'Smash ’N’ Grabs fully completed', 'ct-smash', 34, 2),
        line(7, 'Stick Ups fully completed', 'ct-stickups', 50, 2),
        { ...line(8, 'Narcotics fenced', 'ct-fence-narcotics', 100000, 2), money: true },
        { ...line(9, 'Jewelry fenced', 'ct-fence-jewelry', 100000, 2), money: true },
        { ...line(10, 'Marked bills fenced', 'ct-fence-bills', 250000, 2), money: true },
        line(11, 'Vaults hit', 'ct-vaults', 8, 2),
        { ...line(12, 'Vehicles fenced', 'ct-fence-vehicles', 200000, 2), money: true },
      ],
    },
    {
      id: 'pc-explore',
      title: 'Exploration & Activities',
      items: [
        line(13, 'Kenton sets completed', 'ct-kenton', 5),
        { kind: 'count', id: 'pc-14', name: 'Collectible card sets found', target: 15, total: 18, derivedFrom: cardItems.map((c) => c.id), weight: 1 },
        line(15, 'WAiNK locations scanned', 'ct-waink', 100),
        line(16, 'Underwater discoveries found', 'ct-underwater', 33),
        line(17, 'Magazines, books & comics found', 'ct-magazines', 30),
        line(18, 'Meditation spots completed', 'ct-meditation', 15),
        line(19, 'Cocaine Flamingos destroyed', 'ct-flamingos', 100),
        line(20, 'Unique playlists completed', 'ct-playlists', 2),
        line(21, 'Discovered styles', 'ct-styles', 70),
        line(22, 'Unique races won', 'ct-races', 30),
        line(23, 'Race challenge gold medals', 'ct-racegold', 10),
        line(24, 'Shooting range gold medals', 'ct-rangegold', 42),
        line(25, 'Video games played', 'ct-videogames', 4),
        line(26, 'Pool opponents defeated', 'ct-pool', 5),
        line(27, 'Mini golf locations played', 'ct-minigolf', 2),
        line(28, 'Basketball hoops', 'ct-hoops', 90),
        line(29, 'Drone time trials completed', 'ct-drone', 42),
        line(30, 'Stunts completed', 'ct-stunts', 300),
        line(31, 'Challenges completed', 'ct-challenges', 70),
        line(32, 'Bret’s target decks', 'ct-bret-decks', 15),
      ],
    },
    {
      id: 'pc-discovery',
      title: 'Discovery',
      items: [
        line(33, 'Base model vehicles scanned', 'ct-vehicles', 200),
        line(34, 'Standard issue weapons found', 'ct-weapons', 50),
        line(35, 'Animals studied', 'ct-animals', 100),
      ],
    },
  ],
};

export const views: View[] = [
  { id: 'story', label: 'Story', chapters: [...storyChapters, missablesChapter] },
  { id: 'side', label: 'Side', chapters: [sideChapter, otherStrands] },
  { id: 'collect', label: 'Progress', chapters: [vehiclesChapter, weaponsChapter, animalsChapter, equipmentChapter, collectionsChapter, activitiesChapter, contactsChapter, gangsChapter, robberiesChapter, challengesChapter] },
  { id: 'complete', label: '100%', chapters: [completionChapter] },
];

export const allChapters = views.flatMap((v) => v.chapters);
const chapterItemsCache = new WeakMap<Chapter, Item[]>();
/** Flattened once per chapter; callers get a stable array (also lets selector caches key on it). */
export const chapterItems = (c: Chapter): Item[] => {
  let items = chapterItemsCache.get(c);
  if (!items) {
    items = c.sections.flatMap((s) => s.items);
    chapterItemsCache.set(c, items);
  }
  return items;
};

/** Unique trackable items across Story/Side/Collect (100% lines are a lens over these). */
export const trackedItems: Item[] = [
  ...new Map(
    views
      .filter((v) => v.id !== 'complete')
      .flatMap((v) => v.chapters.flatMap(chapterItems))
      .map((i) => [i.id, i] as const),
  ).values(),
];
