/* Everything the game is made of: goods, buildings, ideas, people, and the weather. Numbers live here, rules live in sim.js. */

export const GOODS={
  food:{n:'Food',one:'food'},wood:{n:'Wood',one:'wood'},coal:{n:'Coal',one:'coal'},scrap:{n:'Scrap',one:'scrap'},
  metal:{n:'Metal',one:'metal'},felt:{n:'Felt',one:'felt'},med:{n:'Medicine',one:'medicine'},rec:{n:'Records',one:'Records'},
};
export const CAP=600;                   // the most of any one thing the stores can hold
export const TH={wood:4,coal:10};       // heat in one unit of fuel
export const DAY=60;                    // seconds in a day at normal speed

/* heat: therms a day at 30 below. labour: crew-days. max: most crews that can work there.
   out: what one crew makes in a day. inside: needs a heat main, and keeps working in a storm. */
export const BUILDINGS={
  engine:{n:'The engine',fixed:true,heat:0,about:'The old locomotive makes heat for everyone.'},
  carriage:{n:'The carriage',fixed:true,home:8,heat:7,about:'Red velvet seats and eight beds.'},
  main:{n:'Heat main',cost:{wood:2,scrap:1},labour:.1,group:'Heat',about:'Carries heat from the engine. Anything beside it is warm.'},
  shelter:{n:'Shelter',home:8,heat:7,cost:{wood:20},labour:1,group:'Homes',about:'Canvas over timber. Beds for 8.',up:'house'},
  house:{n:'House',home:12,heat:9,cost:{wood:40,scrap:15,felt:8},upCost:{wood:28,scrap:15,felt:8},labour:2.5,upLabour:2,group:'Homes',tech:'walls',about:'Timber and felt. Beds for 12.',up:'row'},
  row:{n:'Row houses',home:20,heat:13,cost:{wood:75,scrap:10,metal:12,felt:14},upCost:{wood:45,metal:12,felt:8},labour:4,upLabour:2.5,group:'Homes',tech:'terraces',about:'Three front doors under one roof. Beds for 20.'},
  lodge:{n:'Hunting lodge',max:2,out:{food:12,felt:1.2},cost:{wood:20},labour:1,group:'Work',about:'Food, and a little felt. Hunters stay in during a storm.'},
  woodlot:{n:'Woodlot',max:3,out:{wood:20},cost:{wood:12},labour:1,group:'Work',about:'Cuts wood. It has to stand beside the trees.',where:'trees'},
  salvage:{n:'Salvage yard',max:2,out:{scrap:12},cost:{wood:15},labour:1,group:'Work',about:'Picks over the wreckage for scrap. A quarter more beside the wreck.'},
  workshop:{n:'Workshop',max:2,inside:true,heat:7,out:{study:4},cost:{wood:25,scrap:10},labour:1.5,group:'Work',about:'Turns time into ideas, and makes coats and kits.'},
  trailhead:{n:'Trailhead',cost:{wood:15,scrap:5},labour:1,group:'Work',one:true,about:'A gate, a lamp and a place to pack. Expeditions leave from here.'},
  hall:{n:'Great Hall',size:2,inside:true,heat:12,cost:{wood:60,scrap:25},labour:4,group:'Work',one:true,about:'Room for the whole town. Turns a camp into a hamlet, and lifts Resolve while it is warm.',need:{pop:16}},
  coalpit:{n:'Coal pit',max:2,inside:true,heat:5,out:{coal:16},cost:{wood:35,scrap:20},labour:2.5,group:'Work',stage:1,where:'seam',about:'One coal burns as long as two and a half wood. It has to stand on the seam.'},
  smelter:{n:'Smelter',max:2,inside:true,heat:3,out:{metal:6},uses:{scrap:12},cost:{wood:35,scrap:30},labour:2.5,group:'Work',stage:1,soot:true,about:'Turns 2 scrap into 1 metal. Warms its neighbours, but its smoke drifts east.'},
  glasshouse:{n:'Glasshouse',max:2,inside:true,heat:14,out:{food:17},cost:{wood:35,metal:18},labour:3,group:'Work',tech:'seeds',about:'Fresh food in any weather. Needs a lot of heat.'},
  accumulator:{n:'Accumulator',store:120,cost:{scrap:35,metal:30},labour:3,group:'Heat',tech:'storage',touch:true,about:'A tank that saves spare heat for a storm. Holds 120.'},
  auxiliary:{n:'Auxiliary boiler',make:40,cost:{wood:10,scrap:40},labour:1.5,group:'Heat',one:true,stage:1,touch:true,soot:true,about:'A second fire: 40 more heat a day. Burns fuel, and its smoke drifts east.'},
  spring:{n:'Spring house',free:40,cost:{wood:30,scrap:20,metal:8},labour:2,group:'Heat',one:true,stage:1,touch:true,where:'spring',about:'Draws 40 heat a day from the hot spring and burns nothing.'},
  windbreak:{n:'Windbreak',cost:{wood:12},labour:.5,group:'Heat',about:'Keeps the wind off three lots to its east. In a storm they need less heat, and outdoor crews there keep half speed.'},
};
export const BOILER=[{n:'Boiler, first fire',make:70},{n:'Boiler, second fire',make:130,cost:{wood:30,scrap:50,metal:35},labour:5},
  {n:'Boiler, second fire',make:170}];   // the last one is only for towns saved before the storms got harder: nobody loses heat they had
export const BUILD_ORDER=['main','shelter','house','row','lodge','woodlot','salvage','workshop','trailhead','hall','coalpit','smelter','glasshouse','windbreak','accumulator','auxiliary','spring'];

export const FOODISH=['lodge','glasshouse'];
/* who keeps their crew when there aren't enough to go round */
export const FIRST=['lodge','glasshouse','coalpit','woodlot','workshop','smelter','salvage'];

/* Ideas from the workshop. Each one adds something new to do. */
export const TECH={
  walls:{n:'Framed walls',study:5,rec:0,stage:0,about:'Shelters can become Houses with beds for 12.'},
  banked:{n:'Banked fires',study:5,rec:0,stage:0,about:'A building can be banked: it uses 60% of the heat and does 75% of the work. Too cool for people to sleep in through a storm.'},
  coats:{n:'Felt coats',study:5,rec:0,stage:0,about:'Make coats from 16 felt. The party loses warmth at almost half the speed.'},
  rope:{n:'Rope teams',study:8,rec:4,stage:0,about:'Pack a rope, and roofs and broken stairs become rooms you can reach.'},
  lagging:{n:'Lagging',study:9,rec:4,stage:1,about:'Wrap the mains in felt, one for each length. They leak half as much.'},
  storage:{n:'Heat storage',study:9,rec:4,stage:1,about:'Build an Accumulator and save spare heat for a storm.'},
  seeds:{n:'Seed trays',study:10,rec:5,stage:1,about:'Build a Glasshouse. A second kind of food lifts Resolve too.'},
  terraces:{n:'Terraces',study:10,rec:5,stage:1,about:'Houses can become Row houses with beds for 20.'},
  tent:{n:'Snow tents',study:9,rec:4,stage:1,about:'Pack a tent and wait out the first of the weather: 2 more hours on every trip.'},
  pits:{n:'Closed pits',study:10,rec:5,stage:1,about:'The coal pit keeps working through a storm.'},
  kitchens:{n:'Shared kitchens',study:9,rec:4,stage:1,about:'One big kitchen in the Great Hall. Meals use 15% less food.'},
};
export const TECH_ORDER=['walls','banked','coats','rope','storage','lagging','seeds','tent','terraces','pits','kitchens'];

/* The people you learn the names of. home: what they do in town. trail: what they do on an expedition. */
export const PEOPLE={
  wren:{n:'Wren',trade:'Scout',home:'Knows the ground: sites arrive half mapped.',trail:'Sees two rooms ahead, and can read the ice.'},
  bram:{n:'Bram',trade:'Hunter',home:'Lodges keep half speed in a storm.',trail:'Turns wolves away.'},
  ilse:{n:'Ilse',trade:'Engineer',home:'Tunes the engine: 10 more heat a day.',trail:'Their pair lights a boiler half an hour faster.'},
  tomas:{n:'Tomas',trade:'Medic',home:'The sick recover twice as fast.',trail:'Treats one person who gets hurt, so they lose no days.'},
  holt:{n:'Dr Holt',trade:'Doctor',home:'The sick and the hurt recover twice as fast.',trail:''},
  edda:{n:'Edda',trade:'Forecaster',home:'Reads the sky: 1 more hour you can be sure of on every trip.',trail:''},
};
export const TRAVELLERS=['wren','bram','ilse','tomas'];

export const KITS={
  rope:{n:'Rope',w:2,tech:'rope',about:'Reach roofs and broken stairs.'},
  tools:{n:'Tool chest',w:3,about:'Strip machinery and open jammed doors in half the time.'},
  medkit:{n:'Med kit',w:1,about:'One hurt person heals in half the time.'},
  flares:{n:'Flares',w:1,about:'Turn wolves away.'},
  tent:{n:'Snow tent',w:4,tech:'tent',about:'2 more hours before the weather matters.'},
  survey:{n:'Survey gear',w:2,about:'See what every room holds as soon as you arrive.'},
};

/* The weather is the same for everyone. Days count from 0. Each storm: first day, length in days, lowest temperature,
   and wind: how much more heat a building needs when nothing shelters it. */
export const STORMS=[
  {at:5.4,len:1.1,low:-37,n:'Cold snap',small:true},
  {at:13.3,len:2.2,low:-51,wind:.35,n:'Storm'},
  {at:22.6,len:2.5,low:-58,wind:.5,n:'Storm'},
  {at:32.6,len:3.5,low:-82,wind:1,n:'The Great Front',great:true},
];
export const CALM=[[0,-17],[4,-20],[9,-22],[16,-25],[25,-29],[32,-32],[37,-28],[60,-26]];
export const STOP=-49;                  // colder than this, outdoor work stops
/* What the cold can do to people who are not ready for it.
   freeze: days without heat in a storm before a workplace freezes. thaw: crew-days to thaw it again.
   refill: crew-days to fill the pipes of one that was shut in a storm, before it can work again.
   chill: how fast somebody falls ill in a home with no heat, and in a banked one (they are ill at 3). bitter: the same in a storm.
   offer: with Resolve under this nobody offers to go far, and nobody new stays. stay: under this, people leave until it is better.
   sick: with more than this share of the town ill, nobody can be spared to go far.
   floor: what a night on the Hall floor does to Resolve, and how much worse each night after it is. */
export const HARM={freeze:.5,thaw:2,refill:.5,chill:[2.5,1],bitter:[4,2],offer:40,stay:25,sick:.25,floor:[6,8]};

/* Things that happen in town. when(s) says when. Each choice says what it costs before you pick it. */
export const EVENTS=[
  {id:'bram',when:s=>s.t>1.6&&s.flags.shelter,t:'Four people at the edge of the light',
    x:'They saw the engine’s smoke from the ridge and walked all night. The tall one, Bram, has two hares over one shoulder and asks where the cook is.',
    c:[{t:'Move up and let them in',do:s=>{s.pop+=4;s.people.bram={at:'home'};s.res.food+=6;return'Four people joined, Bram the hunter among them.'}}],pic:'bram'},
  {id:'snowman',when:s=>s.t>3.4&&s.homes>=2,t:'Somebody has built a snowman',
    x:'He is standing beside the main with a coal scuttle for a hat. He is already leaning.',
    c:[{t:'Find him a scarf',s:'1 felt',cost:{felt:1},do:s=>{s.flags.snowman=2;s.lift+=3;return'The snowman has a scarf. People go the long way round to look at him.'}},{t:'Leave him as he is',do:s=>{s.flags.snowman=1;s.lift+=1;return'The snowman stays, hatted and leaning.'}}]},
  {id:'tomas',when:s=>s.stage>0&&s.t>8&&!stormy(s),t:'A man with a doctor’s bag',
    x:'Tomas came up the line with three others. He trained at Halden, across the lake, before it went dark. “Somebody lit a fire there last week,” he says. “I saw the smoke.”',
    c:[{t:'Give them beds, and ask about Halden',do:s=>{s.pop+=4;s.people.tomas={at:'home'};s.sites.halden.seen=true;s.res.med+=3;return'Tomas joined, and Halden is on the map.'}}],pic:'tomas'},
  {id:'lowgate',when:s=>s.t>9.6&&s.stage>0&&s.flags.tomasDone&&!stormy(s),t:'Two strangers on skis',
    x:'They are from Lowgate, down in the old town, and they have a sledge of smoked fish. “We thought we were the only ones left,” the older one says.',
    c:[{t:'Trade scrap for fish',s:'12 scrap for 30 food',cost:{scrap:12},do:s=>{s.res.food+=30;s.low=1;s.flags.lowgate=1;return'Lowgate traded 30 food for scrap.'}},
       {t:'Feed them and let them sleep by the fire',s:'8 food',cost:{food:8},do:s=>{s.low=2;s.flags.lowgate=1;s.lift+=3;return'Lowgate’s two skiers stayed the night. They left you a net and their address.'}}],pic:'low'},
  {id:'pond',when:s=>s.t>11&&s.pop>=24,t:'A question from the children',
    x:'There is a flat place past the carriage where the overflow freezes smooth. They would like it swept, with a rail to hold on to.',
    c:[{t:'Make them a skating pond',s:'18 wood',cost:{wood:18},do:s=>{s.flags.pond=1;return'The skating pond opened. The grown-ups say it is for the children.'}},{t:'Not while wood is short',do:()=>'The children took it well.'}]},
  {id:'lowhelp',when:s=>s.flags.lowgate&&s.t>16.6&&!stormy(s),t:'Lowgate asks for help',
    x:'Their smokehouse burned in the night. They have twenty mouths and four days of fish.',
    c:[{t:'Send what they need',s:'30 food',cost:{food:30},do:s=>{s.low+=2;s.lift+=5;return'You sent Lowgate 30 food. Nobody here complained about the thin soup.'}},
       {t:'Send half',s:'15 food',cost:{food:15},do:s=>{s.low+=1;s.lift+=2;return'You sent Lowgate 15 food.'}},
       {t:'Tell them you can’t',do:s=>{s.low-=1;s.lift-=4;return'You turned Lowgate away. The skiers thanked you for being plain with them.'}}],pic:'low'},
  {id:'baby',when:s=>s.t>18.5&&s.houses>0&&!stormy(s),t:'The first baby born here',
    x:'She arrived at breakfast in the new house, in front of a warm wall. Her parents would like you to choose the name.',
    c:[{t:'Ember',do:s=>baby(s,'Ember')},{t:'Halla',do:s=>baby(s,'Halla')},{t:'June, for the month nobody has seen',do:s=>baby(s,'June')}]},
  {id:'lowstory',when:s=>s.flags.lowgate&&s.low>=2&&s.t>25.4&&!stormy(s),t:'What Lowgate remembers',
    x:'The old woman from Lowgate warms her hands at your main for a long time. “When the Line ran, our street was a river,” she says. “My mother rowed to school. Everyone forgets that part.”',
    c:[{t:'Write it down',do:s=>{s.flags.lowstory=1;return'An old woman from Lowgate told us that her street was a river when the Line ran.'}}],pic:'low'},
  {id:'lowbook',when:s=>s.flags.logbook==='told'&&s.flags.lowgate&&!s.ending&&!stormy(s),t:'Lowgate reads the logbook',
    x:'They read the page about their own street, twice, standing up. “So if you open it all the way, we go under,” the older one says. “Unless we are up here with you. There are twenty of us.”',
    c:[{t:'Keep twenty warm beds free, then send for them',do:s=>{s.flags.lowask=1;return'If we ever have twenty warm beds free, Lowgate will come up the hill.'}},{t:'Promise to go gently with the wheel',do:s=>{s.low+=1;return'We gave Lowgate our word about the wheel.'}}],pic:'low'},
  {id:'lowmove',when:s=>s.flags.lowask&&!s.ending&&s.warmBeds-s.pop>=20&&!stormy(s),t:'Twenty beds are ready',
    x:'Lowgate is packed and waiting. They have smoked fish, two pianos and no idea how to get the pianos up the hill.',
    c:[{t:'Bring everyone up',s:'20 people join',do:s=>{s.pop+=20;s.flags.lowmoved=1;s.lift+=8;s.res.food+=30;return'All of Lowgate came up the hill, and one of the pianos.'}},{t:'Ask them to wait where they are',do:()=>'Lowgate will stay in Lowgate.'}],pic:'low'},
];
const stormy=s=>s.storm>0;
const baby=(s,n)=>{s.pop+=1;s.baby=n;s.lift+=5;return`${n} was born. Everyone has been to look.`};

/* What to do next. Each goal is met when ok(s) is true. tip is said once, how is there if you tap the goal. */
export const GOALS=[
  {id:'light',t:'Light the engine',how:'Tap the locomotive.',ok:s=>s.flags.lit},
  {id:'main',t:'Lay two lengths of heat main',how:'Open Build and choose Heat main. Start beside the engine or the carriage side of the track, then draw along the ground.',now:s=>Object.keys(s.mains).length<2?'':s.planned('shelter')?'Your crews are laying it now.':'Your crews are laying it now. While they work, open Build and put a Shelter beside it.',ok:s=>s.hotMains>=2},
  {id:'shelter',t:'Raise a shelter beside the main',how:'Open Build, choose Shelter and tap a lot that touches a heat main. Crews without a job do the building.',now:s=>s.planned('shelter')?'Your crews are building it now.':'',ok:s=>s.flags.shelter},
  {id:'work',t:'Set up a lodge and a woodlot',how:'Hunters bring food. The woodlot has to stand beside the trees, north of the track. Then give each one a crew.',now:s=>s.has('lodge')&&s.has('woodlot')?'Now give each one a crew.':s.planned('lodge')&&s.planned('woodlot')?'Your crews are on it. When each one is finished, give it a crew of its own.':'',ok:s=>s.has('lodge')&&s.has('woodlot')&&s.on('lodge')>0},
  {id:'trail',t:'Build a trailhead',how:'It needs no heat, so it can stand anywhere.',now:s=>s.planned('trailhead')?'Your crews are building it now.':'',ok:s=>s.has('trailhead')},
  {id:'signal',t:'Walk to the Signal Box',how:'Open Trail and choose the Signal Box. It is an hour and a quarter along the track.',ok:s=>s.sites.signal.visits>0},
  {id:'snap',t:'Get through the cold snap',how:'Tap the dial to see whether the engine can keep up. Outdoor crews can work through this one, so all you need is fuel.',ok:s=>s.t>6.5},
  {id:'shop',t:'Build a workshop and learn something',how:'Give the workshop a crew, then open Ideas and choose one.',now:s=>!s.has('workshop')?s.planned('workshop')?'Your crews are building it now. When it is finished, give it a crew.':'':!(s.on('workshop')>0)?'The workshop needs a crew before it can work anything out.':s.idea?'They are working on it.':'Open Ideas and choose what to work out.',ok:s=>Object.keys(s.tech).length>0},
  {id:'hall',t:'Grow to 16 people and raise the Great Hall',how:'People arrive when there are warm beds free and food in the store.',now:s=>s.planned('hall')?'Your crews are building it now.':s.pop>=16?'There are enough of you now. Open Build and choose the Great Hall.':'',ok:s=>s.stage>0},
  {id:'train',t:'Follow the track to the Stopped Train',how:'Three hours on foot. Something there is still barking.',ok:s=>s.sites.train.visits>0},
  {id:'storm1',t:'Come through the first storm',how:'Tap the dial for the plan. Outdoor work stops, workplaces without heat freeze, and people in cold homes fall ill.',ok:s=>s.t>15.6},
  {id:'halden',t:'Cross the lake to Halden Sanatorium',how:'Twenty-one kilometres. Go with the dogs, and take coal.',ok:s=>s.sites.halden.visits>0},
  {id:'boiler',t:'Give the engine a second fire',how:'Tap the engine to rebuild its boiler. It needs metal, from a smelter or from a trip.',ok:s=>s.boiler>0},
  {id:'keeper',t:'Find the Keeper’s House',how:'The Line had a keeper. Somebody must have known how it worked.',ok:s=>s.sites.keeper.visits>0,skip:s=>s.sites.station.visits>1},
  {id:'survey',t:'See what is left of Station One',how:'It is at the end of the track, past the Stopped Train.',ok:s=>s.sites.station.visits>0},
  {id:'stores',t:'Send Station One what it needs',how:'Open Build and choose Station stores.',now:s=>s.stores?'Your crews are packing it now.':'',ok:s=>s.flags.stores},
  {id:'relight',t:'Relight Station One',how:'Warm all three pump halls, then light the burner before any of them freezes again.',ok:s=>!!s.ending},
];
