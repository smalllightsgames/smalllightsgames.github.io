/* Dungeon Janitor: content tables. Everything tunable or written lives here. */
(function () {
  const DJ = (globalThis.DJ = globalThis.DJ || {});

  // Mess types. id doubles as the channel index used by the floor shader.
  DJ.MESS = [
    null,
    { id: 1, key: 'jam', name: 'Hero jam', color: '#ee3a6b', evidence: 1.4, mop: 1, use: 'Heroes in it are shaken: +25% damage taken' },
    { id: 2, key: 'oil', name: 'Armour grease', color: '#3a2d5c', evidence: 1, mop: 0.85, use: 'Slows heroes. Burns when anything hot touches it' },
    { id: 3, key: 'water', name: 'Holy water', color: '#4db4f2', evidence: 0.5, mop: 1.3, use: 'Carries shocks to everyone standing in it. Freezes' },
    { id: 4, key: 'slime', name: 'Slime', color: '#7ddc3c', evidence: 1, mop: 0.75, use: 'Glues feet, stings, and slowly grows by itself' },
    { id: 5, key: 'arcane', name: 'Arcane residue', color: '#a55cf5', evidence: 1, mop: 0.8, use: 'Traps hit twice: the second is an echo' },
    { id: 6, key: 'soot', name: 'Soot', color: '#5a5264', evidence: 0.8, mop: 1.2, use: 'Halves hero eyesight and hides traps from rogues' },
    { id: 7, key: 'glitter', name: 'Glitter', color: '#ffcf3f', evidence: 0.9, mop: 0.42, use: 'Heroes stop to admire it. Never truly comes out' },
    { id: 8, key: 'ice', name: 'Ice', color: '#c9f3ff', evidence: 0.4, mop: 0.45, use: 'Heroes slip and slide. Shoves go twice as far' },
  ];
  DJ.M = { jam: 1, oil: 2, water: 3, slime: 4, arcane: 5, soot: 6, glitter: 7, ice: 8 };

  DJ.ELEMENTS = {
    phys: { name: 'pointy things', short: 'Physical' }, fire: { name: 'fire', short: 'Fire' }, shock: { name: 'electricity', short: 'Shock' },
    frost: { name: 'cold', short: 'Frost' }, push: { name: 'shoving', short: 'Shove' }, goo: { name: 'goo', short: 'Goo' }, magic: { name: 'echoes', short: 'Echo' },
  };

  // Trap chassis
  DJ.TRAPS = {
    spikes: { name: 'Pokey Plate', cost: 12, cd: 7, dmg: 24, elem: 'phys', range: 0, zone: 'tile', color: '#c9d2d6',
      desc: 'Stabs whoever stands on it.' },
    bucket: { name: 'Door Bucket', cost: 9, cd: 4.5, dmg: 7, elem: 'goo', range: 1.3, zone: 'tile', color: '#7fb6c9',
      desc: 'Tips its load over the target. Slop your own bucket beside it to fill it.' },
    spring: { name: 'Eviction Notice', cost: 13, cd: 6, dmg: 9, elem: 'push', range: 3, zone: 'tile', dir: true, color: '#e8a13c',
      desc: 'Flings a hero three tiles. Walls hurt. Pits are final.' },
    flame: { name: 'Hot Flush', cost: 18, cd: 10, dmg: 15, elem: 'fire', range: 3, zone: 'line', dir: true, color: '#f0663a',
      desc: 'Scorches a three tile line and lights any grease.' },
    shock: { name: 'Static Duster', cost: 18, cd: 9, dmg: 14, elem: 'shock', range: 1.6, zone: 'circle', color: '#f6e27a',
      desc: 'Zaps a circle. Water carries the charge for double damage.' },
    frost: { name: 'Walk-in Freezer', cost: 16, cd: 11, dmg: 9, elem: 'frost', range: 1.5, zone: 'circle', color: '#9fe3f5',
      desc: 'Freezes heroes solid and turns water to ice.' },
    bin: { name: 'Runaway Bin', cost: 21, cd: 12, dmg: 20, elem: 'phys', range: 7, zone: 'lane', dir: true, color: '#4fae7b',
      desc: 'A wheelie bin charges down the lane, flattening everyone in it.' },
    mimic: { name: 'Break Room Mimic', cost: 25, cd: 13, dmg: 30, elem: 'phys', range: 3.6, zone: 'tile', color: '#b5713c',
      desc: 'Looks like a chest. Heroes detour to open it. It opens them.' },
  };
  DJ.STARTERS = ['spikes', 'bucket'];

  // Hero classes. `mess` is what they leave when ejected, `brain` is what their loot teaches a trap.
  DJ.CLASSES = {
    knight: { name: 'Knight', hp: 62, spd: 1.2, mess: 2, item: ['Helm', 'Breastplate', 'Gauntlet'], from: 1,
      brain: 'Stubborn', brainDesc: '+25% damage, goes straight through shields, cannot be disarmed', quirk: 'Shield blocks one hit, then recharges',
      col: '#8ea3bd', trim: '#d8405f' },
    barbarian: { name: 'Barbarian', hp: 84, spd: 1.35, mess: 1, item: ['Axe', 'Loincloth', 'War Horn'], from: 1,
      brain: 'Hot-headed', brainDesc: '+45% damage, 10% slower reset', quirk: 'Charges when below half health',
      col: '#c98052', trim: '#7a3f22' },
    rogue: { name: 'Rogue', hp: 44, spd: 1.55, mess: 6, item: ['Dagger', 'Hood', 'Lockpicks'], from: 2,
      brain: 'Patient', brainDesc: 'Waits for a second victim, 35% chance to crit for double', quirk: 'Dodges, and disarms traps they can see',
      col: '#4c5a52', trim: '#93b36a' },
    mage: { name: 'Mage', hp: 40, spd: 1.12, mess: 5, item: ['Staff', 'Hat', 'Spellbook'], from: 2,
      brain: 'Networked', brainDesc: 'Firing also wakes the nearest ready trap', quirk: 'Wards friends: 30% less elemental damage',
      col: '#6b4fb0', trim: '#e9c95d' },
    cleric: { name: 'Cleric', hp: 52, spd: 1.15, mess: 3, item: ['Relic', 'Mitre', 'Prayer Beads'], from: 3,
      brain: 'Forgiving', brainDesc: '30% faster reset', quirk: 'Heals the party',
      col: '#eee4cf', trim: '#d9a83e' },
    bard: { name: 'Bard', hp: 42, spd: 1.32, mess: 7, item: ['Lute', 'Feathered Cap', 'Setlist'], from: 3,
      brain: 'Charming', brainDesc: 'Lures passing heroes towards it', quirk: 'Party walks 20% faster. Cannot be lured',
      col: '#d05a8a', trim: '#f2d05b' },
    ranger: { name: 'Ranger', hp: 48, spd: 1.38, mess: 4, item: ['Bow', 'Cloak', 'Boots'], from: 4,
      brain: 'Far-sighted', brainDesc: '+1 tile of reach, +10% damage', quirk: 'Sees twice as far. Watch the cone',
      col: '#4f7f4a', trim: '#8a5a33' },
    fan: { name: 'Superfan', hp: 24, spd: 1.45, mess: 7, item: ['Signed Poster', 'Foam Finger', 'Merch'], from: 99,
      brain: 'Charming', brainDesc: 'Lures passing heroes towards it', quirk: 'Just happy to be here',
      col: '#59b6c9', trim: '#f28fb1' },
  };
  DJ.LOOT_ADJ = [['Dented', 'Damp', 'Second-hand', 'Slightly Bent', 'Borrowed', 'Unwashed'], ['Gleaming', 'Monogrammed', 'Limited Edition', 'Overpriced'], ['Legendary', 'Prophesied', 'Priceless']];
  DJ.QUALITY = [null, { name: 'Common', scrap: 7, mul: 1, iq: 15 }, { name: 'Fine', scrap: 13, mul: 1.5, iq: 26 }, { name: 'Legendary', scrap: 24, mul: 2.1, iq: 42 }];

  DJ.BOSSES = {
    inspector: { name: 'The Health Inspector', cls: 'cleric', hp: 250, spd: 1.0, steal: 3, col: '#5e6b63', trim: '#e8e1cd',
      desc: 'His clipboard shields him. The cleaner the dungeon, the harder your traps hit him. Unsigned mess under his feet heals him.', line: 'And what, exactly, is THAT?' },
    speedrunner: { name: 'The Speedrunner', cls: 'rogue', hp: 165, spd: 2.7, steal: 1, laps: 3, col: '#e0315f', trim: '#ffffff',
      desc: 'Skips the scenery and runs three laps, stealing a bag each time. Slime and ice ruin the attempt.', line: 'Going for a no-hit any%!' },
    influencer: { name: 'The Influencer', cls: 'bard', hp: 215, spd: 1.1, steal: 2, col: '#f28fb1', trim: '#59d6d0',
      desc: 'Travels with superfans. Camera flashes jam nearby traps, and being filmed doubles suspicion.', line: 'Like, comment and SMITE!' },
    chosen: { name: 'The Chosen One', cls: 'knight', hp: 200, spd: 1.12, steal: 4, lives: 3, col: '#f2d05b', trim: '#ffffff',
      desc: 'Wears plot armour. Gets back up twice, and is then immune to whatever knocked them down. Bring variety.', line: 'It is foretold.' },
  };

  // Floors: three of these four per run, in random order
  DJ.FLOORS = {
    crypt: { ink: '#181238', shade: '#a08fd8', grout: '#9188cc', kw: '#8a7fd6', kc: '#4c419c', cloth: '#e0315f', moss: '#4fb58d', shaft: '#9fc0ff', name: 'The Crypt', memo: 'Previous cleaner resigned by turning to dust. Dust still needs sweeping.', native: 4, nativeNote: 'Slime grows faster down here.',
      stone: '#bdb6ec', stone2: '#b1a9e4', wall: '#59687a', top: '#222b38', torch: '#ffb84d', sky: '#cbc4ff', ground: '#2c2438', fog: '#2a2264', prop: 'coffin' },
    cistern: { ink: '#07232c', shade: '#86bcd6', grout: '#78c0b8', kw: '#48aeaa', kc: '#1f6c74', cloth: '#ff9a3d', moss: '#46c47c', shaft: '#a5ffe9', name: 'The Cistern', memo: 'The pipes are older than the kingdom. The kingdom has fewer leaks.', native: 3, nativeNote: 'Puddles seep back up between shifts.',
      stone: '#aee6dc', stone2: '#a0dcd2', wall: '#48787a', top: '#173036', torch: '#ffc24d', sky: '#c2fff3', ground: '#1a3340', fog: '#0f404c', prop: 'pipe' },
    furnace: { ink: '#2a0a1a', shade: '#dc9a9c', grout: '#d3a077', kw: '#de7350', kc: '#93333b', cloth: '#ffc53d', moss: '#a3764c', shaft: '#ffb37a', name: 'The Furnace', memo: 'It is always summer in the Furnace. Uniform policy still applies.', native: 2, nativeNote: 'Fires burn longer and grease seeps from the grates.',
      stone: '#f7d3ab', stone2: '#f0c698', wall: '#7d5a5a', top: '#2c1c24', torch: '#ff9a3d', sky: '#ffd3c9', ground: '#3a1c24', fog: '#4d1831', prop: 'crate' },
    larder: { ink: '#0e1c46', shade: '#b3b8ee', grout: '#aecbe6', kw: '#76a9e4', kc: '#3768b6', cloth: '#e0315f', moss: '#e3f4ff', shaft: '#d8f1ff', name: 'The Frost Larder', memo: 'Staff may not eat the frozen adventurers. They are labelled.', native: 8, nativeNote: 'Spilled water turns to ice by itself.',
      stone: '#e6f2fc', stone2: '#d8e8f8', wall: '#7e9cb4', top: '#2a3c50', torch: '#ffc96a', sky: '#d6e6ff', ground: '#2b3a55', fog: '#1e3b7c', prop: 'barrel' },
  };

  DJ.INCIDENTS = {
    pipe: { name: 'Burst pipe', desc: 'Water keeps spraying until you fix the valve. Or you could leave it.' },
    rats: { name: 'Rats', desc: 'They steal loot off the floor. Run at them to scare them off.' },
    blackout: { name: 'Blackout', desc: 'Torches are out. Nobody can see far, including the heroes.' },
    bloom: { name: 'Slime bloom', desc: 'Something is growing in every corner.' },
    coupon: { name: 'Two for one coupons', desc: 'Twice the heroes, each half as heroic.' },
    openmic: { name: 'Open mic night', desc: 'Bards. So many bards.' },
    delivery: { name: 'Delivery day', desc: 'A free trap turned up. No return address.' },
    spot: { name: 'Spot check', desc: 'Ring the bell at 90% clean or better for a big bonus.' },
    double: { name: 'Double booking', desc: 'A second party arrives while the first is still inside.' },
  };

  DJ.PERKS = {
    bucket: { name: 'Bigger bucket', desc: 'Holds 60% more of whatever that is.', max: 2 },
    mop: { name: 'Industrial mop', desc: 'Mop reaches 35% wider.', max: 2 },
    boots: { name: 'Rubber boots', desc: 'Walk 12% faster. Slime no longer slows you.', max: 2 },
    sack: { name: 'Deep pockets', desc: 'Carry 4 more pieces of loot.', max: 2 },
    sign: { name: 'Extra signage', desc: 'One more wet floor sign.', max: 3 },
    polish: { name: 'Floor polish', desc: 'Freshly mopped floor stays slippery. Heroes skid on it.', max: 1 },
    carpet: { name: 'Nylon carpet', desc: 'Shocks deal 45% more damage.', max: 2 },
    accelerant: { name: 'Cooking oil', desc: 'Fires last twice as long and hurt 30% more.', max: 2 },
    blackice: { name: 'Black ice', desc: 'Frozen heroes take 60% more physical damage.', max: 2 },
    compost: { name: 'Compost heap', desc: 'Pouring your bucket down a drain pays triple.', max: 1 },
    hush: { name: 'Hush money', desc: 'Suspicion rises 40% slower.', max: 2 },
    tips: { name: 'Tip jar', desc: 'Heroes who watch you mop tip twice as much.', max: 2 },
    overclock: { name: 'Overclocked', desc: 'Every trap resets 18% faster.', max: 3 },
    school: { name: 'Night school', desc: 'Traps learn twice as much from each hero they eject.', max: 1 },
    recycler: { name: 'Sharper grinder', desc: 'Grinding loot gives 45% more scrap.', max: 2 },
    fraud: { name: 'Insurance fraud', desc: 'Two bags return to the vault. Escaped heroes pay 6 scrap each.', max: 2 },
    brains: { name: 'Pre-owned brains', desc: 'New traps arrive with a random personality.', max: 1 },
    glitterbomb: { name: 'Glitter bomb', desc: 'Ejected heroes explode for 12 damage nearby.', max: 2 },
    wet: { name: 'Slippery when wet', desc: 'Heroes in water sometimes fall over.', max: 1 },
    volatile: { name: 'Volatile jam', desc: 'Hero jam burns as well as grease does.', max: 1 },
    echo: { name: 'Echo chamber', desc: 'Echoes from arcane residue hit at full strength.', max: 1 },
    shove: { name: 'Professional shove', desc: 'Dashing into a hero knocks them two tiles.', max: 1 },
    moplet: { name: 'Sentient mop', desc: 'A small mop follows its own calling and helps clean.', max: 2 },
    raise: { name: 'Hazard pay', desc: '+25 scrap right now and +4 every night.', max: 3 },
  };

  DJ.JANITORS = {
    mort: { name: 'Mortimer', title: 'Skeleton, 400 years service', desc: 'Nobody looks twice at him. Suspicion rises 25% slower.', unlock: null, col: '#efe6d2' },
    grubb: { name: 'Grubb', title: 'Goblin, paid in shiny things', desc: 'Fast, carries 4 extra loot, starts with 15 extra scrap. Smaller bucket.', unlock: { stat: 'nights', n: 6, text: 'Survive 6 nights in total' }, col: '#8cc152' },
    ooze: { name: 'Oozma', title: 'Slime, technically the mop', desc: 'Cleans whatever she walks over without mopping. Slower on her feet.', unlock: { stat: 'ejected', n: 40, text: 'Eject 40 heroes in total' }, col: '#5fd0c0' },
    flint: { name: 'Flint', title: 'Gargoyle, load-bearing', desc: 'Heroes cannot see him while he stands still. Resets traps twice as fast.', unlock: { stat: 'wins', n: 1, text: 'Finish a contract' }, col: '#8f97a6' },
  };

  DJ.TIERS = [
    { name: 'Temp', desc: 'No shift clock and gentler heroes. Clean in peace.', hp: 0.78, extra: 0, clock: 0 },
    { name: 'Permanent', desc: 'The intended job.', hp: 1, extra: 0, clock: 80 },
    { name: 'Overtime', desc: 'Tougher heroes, one more in each party.', hp: 1.22, extra: 1, clock: 72, unlock: 1 },
    { name: 'Graveyard', desc: 'Two incidents a night, one fewer sign, no mercy.', hp: 1.42, extra: 1, clock: 65, unlock: 2 },
  ];

  DJ.COMBOS = {
    wetfloor: { name: 'Caution: wet floor', how: 'Shock heroes standing in water' },
    grease: { name: 'Grease fire', how: 'Set light to armour grease' },
    flambe: { name: 'Slime flambé', how: 'Set light to slime' },
    disco: { name: 'Disco inferno', how: 'Set light to glitter' },
    blackice: { name: 'Ice rink', how: 'Freeze a puddle' },
    curling: { name: 'Curling', how: 'Shove a hero across ice' },
    chute: { name: 'Garbage chute', how: 'Shove a hero into a pit' },
    filed: { name: 'Filed under wall', how: 'Shove a hero into a wall' },
    shatter: { name: 'Handle with care', how: 'Hit a frozen hero with something solid' },
    echo: { name: 'Say that again', how: 'Trap a hero standing in arcane residue' },
    assembly: { name: 'Assembly line', how: 'Chain three traps together' },
    binday: { name: 'Bin day', how: 'Flatten three heroes with one bin' },
    splash: { name: 'Splash zone', how: 'Drench two heroes with one bucket' },
    natural: { name: 'Acting natural', how: 'Earn a tip while mopping under a hero’s nose' },
  };

  DJ.CHORES = {
    torches: { name: 'Relight three torches', reward: 8 },
    statue: { name: 'Polish the founder’s statue', reward: 6 },
    bones: { name: 'Collect Dave (three pieces)', reward: 9 },
    ring: { name: 'Find the lost ring under the mess', reward: 0, loot: 2 },
    parcel: { name: 'Carry the parcel to the vault', reward: 9 },
    kevin: { name: 'Feed Kevin: slop a bucket into a pit', reward: 5, loot: 2 },
  };

  // Writing
  DJ.HERO_NAMES = ['Percival', 'Brunhilde', 'Nigel', 'Thaddeus', 'Morwenna', 'Kevin', 'Aldric', 'Seraphine', 'Gorm', 'Isolde', 'Barnaby', 'Philippa', 'Ulric', 'Tabitha', 'Leofric', 'Dagmar', 'Cuthbert', 'Elowen', 'Hubert', 'Ingrid', 'Osric', 'Beatrix', 'Fergus', 'Winifred', 'Balthazar', 'Gwen', 'Rufus', 'Odette'];
  DJ.TRAP_NAMES = ['Gary', 'Brenda', 'Clive', 'Doreen', 'Maurice', 'Janet', 'Keith', 'Pamela', 'Norman', 'Sheila', 'Trevor', 'Maureen', 'Nigella', 'Bernard', 'Gladys', 'Colin', 'Yvonne', 'Derek', 'Mavis', 'Roger'];
  DJ.THOUGHTS = [
    ['Stab?', 'Foot. FOOT.', 'I am door?', 'Hungry.', 'Is it Tuesday?'],
    ['I noticed a pattern.', 'Left foot first. Always.', 'I have opinions now.', 'Counting toes.', 'That one looked expensive.'],
    ['I think, therefore I maim.', 'Their formation is derivative.', 'I am writing a novel.', 'Predictable. Tragic, even.', 'Have you read Sun Tzu?'],
    ['Free will is a pressure plate.', 'I forgave him mid-swing.', 'I have solved chess. Send knights.', 'What is a hero but a late trap?', 'I no longer need the floor.'],
  ];
  DJ.TRAP_KILL = ['Next!', 'Filed.', 'Learned something there.', 'Mind the gap.', 'Do rate us.', 'Tidy.'];
  DJ.HERO_SEES = ['Oh, it’s just the cleaner.', 'Missed a spot.', 'Lovely job, mate.', 'Is there a loo down here?', 'Carry on.', 'Don’t mind us!'];
  DJ.HERO_SUS = ['Hey. What’s that lever?', 'Should you be touching that?', 'Hmm.', 'Is that OUR loot?'];
  DJ.HERO_BUST = ['It was the cleaner all along!', 'I want your manager!'];
  DJ.HERO_IDLE = ['Smells of lemon.', 'Which way did the map say?', 'I call dibs on the vault.', 'Are we the baddies?', 'My feet hurt.', 'Suspiciously tidy in here.'];
  DJ.REVIEWS = {
    fire: ['Floor was on fire. Two stars for the warmth.', 'Went in medium. Came out well done.'],
    phys: ['Very pointy. Would not bring children.', 'The floor stabbed me and nobody apologised.'],
    shock: ['Shocking service. Literally.', 'My hair has never had this much volume.'],
    frost: ['Bring a cardigan.', 'Left with frostbite and a complimentary limp.'],
    push: ['Staff could be less pushy.', 'Was shown the door. At speed. Through it.'],
    goo: ['Something was poured on me. I have questions.', 'Damp. Then damper.'],
    magic: ['Got hit twice by the same trap. Déjà ow.', 'Heard my own scream before I screamed.'],
    none: ['Lovely clean floors, nothing to do. Vault was open.', 'Quiet. The cleaner seemed nice.'],
    dirty: ['Filthy. We knew something was up.', 'Stepped in the last party. Rude.'],
    silent: ['No reviews tonight. Nobody made it out to write one.'],
  };
})();
