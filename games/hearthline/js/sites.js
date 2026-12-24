/* The seven places you can walk to. Each room says how long it takes a pair, what it weighs and what it gives.
   c and r put the room in the cut-open picture (column and row), w is how many columns wide it is.
   cold: frozen shut. rope: only with a rope. door: you can see in from outside. half: this kit halves the time.
   window: hours of weather you can be sure of. maybe: how much longer it could hold, which nobody can tell you. */
export const SITES={
signal:{n:'The Signal Box',at:[-31,3],T:-22,window:6,dist:'5 km along the track',
  x:'A signal box beside the track, half buried. One lamp is still lit.',
  routes:[{n:'Along the track',legs:[['rails',5]]}],cols:2,
  rooms:{
    mast:{n:'Signal mast',c:0,r:0,w:2,kind:'mast',rope:true,door:true,next:['lever'],opts:[{t:'Climb it and look',h:1,finds:['weather'],x:'From the top you can see the whole ridge. Something up there is turning in the wind: a weather station.'}]},
    lever:{n:'Lever room',c:0,r:1,w:2,kind:'lever',door:true,next:['mast','lamp','bunk'],opts:[{t:'Take the signal log and the brass',h:1,load:5,gives:{rec:4,scrap:4},finds:['train'],x:'The log stops half way down a page: “4:10. All lamps out.” The page before lists a train that was still on its way.'}]},
    lamp:{n:'Lamp room',c:0,r:2,kind:'lamp',door:true,next:['lever','locker','bunk'],opts:[{t:'See who keeps the lamp lit',h:.5,load:2,joins:'wren',keep:'lamp',x:'Her name is Wren. She has kept this lamp burning since she was nine, in case the train came. “You’re late,” she says, and starts to pack.'}]},
    bunk:{n:'Bunk room',c:1,r:2,kind:'bunks',next:['lamp','lever','coal'],opts:[{t:'Take the blankets',h:1,load:8,gives:{felt:8},x:'Eight grey blankets, folded square.'}]},
    locker:{n:'Tool locker',c:0,r:3,kind:'locker',next:['lamp','coal'],opts:[{t:'Empty it',h:1,load:16,gives:{scrap:16},half:'tools',x:'Wrenches, signal wire, and a tin of very old biscuits.'}]},
    coal:{n:'Coal bunker',c:1,r:3,kind:'coal',next:['bunk','locker'],opts:[{t:'Dig out the coal',h:1.5,load:24,gives:{coal:24},x:'Good black coal, as dry as the day it was tipped.'}]},
  }},
train:{n:'The Stopped Train',at:[37,-2],T:-28,window:9,maybe:2,dist:'12 km along the track',track:true,
  x:'A second train, folded down the bank where the rails gave way. One carriage has light in it.',
  routes:[{n:'Along the track',legs:[['rails',12]]}],cols:2,
  rooms:{
    loco:{n:'Locomotive',c:0,r:0,kind:'loco',next:['mail','dining'],opts:[{t:'Strip the engine',h:2,load:32,gives:{metal:16,scrap:16},half:'tools',x:'She was a better engine than ours. She is still helping.'}]},
    mail:{n:'Mail van',c:1,r:0,kind:'mail',door:true,next:['loco','family'],opts:[{t:'Sort the sacks',h:1.5,load:3,gives:{rec:6},x:'Letters home, all dated the same week. Under them, engineers’ drawings.'}]},
    dining:{n:'Dining car',c:0,r:1,kind:'dining',door:true,next:['loco','family','luggage'],opts:[{t:'Clear the larder',h:1,load:16,gives:{food:16},x:'Sixteen tins of peaches. The tables are still laid.'}]},
    family:{n:'The warm carriage',c:1,r:1,kind:'family',door:true,next:['mail','dining','baggage'],opts:[
      {t:'Bring all five home now',s:'They walk, so you travel a fifth slower',h:.5,joins:'ilse',people:4,slow:.2,set:'familyHome',x:'Ilse kept the stove alive with a teaspoon and a bicycle pump. A mother, two children and their grandfather follow her out into the snow.'},
      {t:'Fuel their stove and make this a shelter',s:'Ilse comes with you. The others keep a light here: 2 more hours on every trip along the track',h:.5,coal:4,joins:'ilse',set:'shelter',x:'The family would rather stay and mind the light. Ilse shows them how the stove works, then picks up her bag.'}]},
    luggage:{n:'Luggage car',c:0,r:2,kind:'luggage',next:['dining','baggage','guard'],opts:[{t:'Open the suitcases',h:1.5,load:14,gives:{felt:14},x:'Forty suitcases. Coats, mostly. Somebody packed a ballgown.'}]},
    baggage:{n:'Baggage van',c:1,r:2,kind:'kennel',next:['family','luggage','guard'],opts:[{t:'Open the door that barks',s:'Uses 4 food',h:1.5,food:4,half:'tools',set:'sled',x:'Five dogs and a sled with brass runners. The dogs have decided that you are theirs.'}]},
    guard:{n:'Guard’s van',c:0,r:3,w:2,kind:'guard',next:['luggage','baggage'],opts:[{t:'Read the route book',h:1,load:1,gives:{rec:2},finds:['station','school'],x:'A timetable for stations that are on no map. The last stop is called Station One. A choir was booked to sing there.'}]},
  }},
halden:{n:'Halden Sanatorium',at:[-4,41],T:-34,window:14,maybe:4,dist:'21 km across the lake',
  x:'Four floors of dark windows above the lake. One chimney is smoking.',
  routes:[{n:'Across the lake',legs:[['pines',9],['lake',12]],danger:'ice'},{n:'Through the pines',legs:[['pines',29]],danger:'wolves'}],cols:3,
  rooms:{
    mast:{n:'Roof mast',c:1,r:0,kind:'roof',rope:true,door:true,next:['clock'],opts:[{t:'Climb up and look round',h:1.5,finds:['keeper','school','weather'],x:'Two lights in the hills, and a roof with a bell on it.'}]},
    ward:{n:'Ward B',c:0,r:1,kind:'ward',cold:true,next:['clock','records'],hint:'Somebody is knocking.',opts:[
      {t:'Carry them home now',s:'A doctor, and two patients who can’t walk',h:2,load:120,joins:'holt',people:2,set:'wardHome',x:'Dr Holt hid here with two patients when the others left. She checks every knot on the sled herself.'},
      {t:'Promise to send for them',s:'Needs the boiler lit. In 6 days they can walk to you',h:1,lit:true,set:'wardWait',x:'“Six days,” says Dr Holt. “They’ll be walking by then, if the pipes stay warm.” You give her your word.'}]},
    clock:{n:'Station clock',c:1,r:1,kind:'clock',door:true,next:['ward','pharmacy','linen','mast'],opts:[{t:'Take down the clock',h:1,load:8,keep:'clock',x:'It came from the railway halt outside. The hands say ten past four. It looks good, and it weighs more than it should.'}]},
    pharmacy:{n:'Pharmacy',c:2,r:1,kind:'pharmacy',cold:true,next:['clock','plant'],opts:[{t:'Pack the medicine',h:1.5,load:10,gives:{med:10},x:'Every bottle labelled in the same careful hand.'}]},
    records:{n:'Records office',c:0,r:2,kind:'office',door:true,next:['ward','linen','boiler'],opts:[{t:'Take the files that matter',h:2,load:4,gives:{rec:14},x:'Three filing cabinets, still in order. Somebody meant to come back.'}]},
    linen:{n:'Linen store',c:1,r:2,kind:'linen',door:true,next:['records','clock','plant','cellar'],opts:[{t:'Load the blankets',h:1.5,load:20,gives:{felt:20},x:'Wool, felt and mothballs. The best smell in the building.'}]},
    plant:{n:'Plant room',c:2,r:2,kind:'plant',next:['linen','pharmacy','pipes'],opts:[{t:'Strip the machinery',h:1.5,load:66,gives:{metal:26,scrap:40},x:'Two pumps and a lift motor, in more pieces than before.'},{t:'Take only the best of it',h:1,load:26,gives:{metal:18,scrap:8},x:'You take the good metal and leave the rest for another day.',then:[{t:'Take the rest of it',h:.75,load:40,gives:{metal:8,scrap:32},x:'The other pump, the winding gear and a drawer full of nuts.'}]}]},
    boiler:{n:'Boiler room',c:0,r:3,kind:'boiler',door:true,next:['records','cellar'],opts:[{t:'Relight the boiler',s:'Thaws every room and lets everyone warm up',h:2,coal:6,fire:true,trade:'ilse',x:'It coughs, bangs twice and catches. Far above you, somebody opens a door.'}]},
    cellar:{n:'Cellar',c:1,r:3,kind:'cellar',cold:true,next:['boiler','linen','pipes'],opts:[{t:'Read the night register',h:2,load:1,gives:{rec:3},story:'register',x:'The night nurse wrote down the time for everything. The last line reads: “4:10. Every lamp on the Line went out together. That is not a fault. That is a hand on a switch.”'}]},
    pipes:{n:'Pipe gallery',c:2,r:3,kind:'pipes',next:['cellar','plant'],opts:[{t:'Cut out the copper',s:'The building can never be heated again',h:2,load:30,gives:{metal:30},half:'tools',kill:true,x:'It comes away in long bright lengths. Behind you the building ticks as it cools.'}]},
  }},
weather:{n:'Weather Station 9',at:[-19,-33],T:-33,window:9,maybe:3,dist:'14 km, up on the ridge',
  x:'A hut full of instruments on a bare ridge. A voice on the radio reads the forecast every evening, to nobody.',
  routes:[{n:'Up the ridge',legs:[['pines',6],['ridge',8]],danger:'cornice'}],cols:2,
  rooms:{
    deck:{n:'Instrument deck',c:0,r:0,w:2,kind:'deck',rope:true,door:true,next:['radio','chart'],opts:[{t:'Clear the ice and take readings',h:1,gives:{rec:4},load:1,finds:['keeper','school'],x:'You can see sixty kilometres. One of the lights out there is not ours.'}]},
    radio:{n:'Radio room',c:0,r:1,kind:'radio',door:true,next:['deck','chart','bunk'],opts:[
      {t:'Ask her to come home with you',h:.5,joins:'edda',x:'Edda has read the weather to an empty room for six years. She turns off the set, then turns it back on and leaves it running.'},
      {t:'Leave her food and fuel, so she can carry on',s:'Uses 8 food and 6 coal. Forecasts reach 7 days, and every trip gets 2 more hours you can be sure of',h:.5,food:8,coal:6,set:'eddaStays',x:'“Somebody ought to listen to it,” says Edda. Now somebody will. She reads you tomorrow’s wind before you go.'}]},
    chart:{n:'Chart room',c:1,r:1,kind:'chart',door:true,next:['deck','radio','battery'],opts:[{t:'Roll up the charts',h:1.5,load:3,gives:{rec:8},x:'Seventy winters, one sheet for each. Every one a little colder than the last, until the final two.'}]},
    bunk:{n:'Bunks',c:0,r:2,kind:'bunks',next:['radio','shed'],opts:[{t:'Take the spare bedding',h:1,load:8,gives:{felt:8},x:'Four bunks, three of them never slept in.'}]},
    battery:{n:'Battery store',c:1,r:2,kind:'battery',next:['chart','shed'],opts:[{t:'Load the old cells',h:1.5,load:30,gives:{scrap:22,metal:8},half:'tools',x:'Dead for decades and still heavier than they look.'}]},
    shed:{n:'Generator shed',c:0,r:3,w:2,kind:'generator',cold:true,next:['bunk','battery'],opts:[{t:'Take the spare generator',h:1.5,load:28,gives:{metal:22,scrap:6},x:'Wrapped in oilcloth, never used. Somebody was saving it.'}]},
  }},
school:{n:'The Choir School',at:[25,34],T:-31,window:10.5,maybe:3,dist:'17 km, on the edge of the old town',
  x:'Music on the radio at dusk, always the same hymn, always one voice short.',
  routes:[{n:'By the frozen canal',legs:[['pines',5],['lake',5],['street',7]],danger:'ice'},{n:'Over the bridges',legs:[['pines',6],['street',14]]}],cols:3,
  rooms:{
    dorm:{n:'Dormitory',c:0,r:0,w:2,kind:'dorm',rope:true,door:true,next:['library','music'],opts:[{t:'Climb past the broken stairs',h:1.5,load:16,gives:{felt:16},x:'Thirty beds, made. Thirty names over thirty hooks.'}]},
    bell:{n:'Bell tower',c:2,r:0,kind:'bell',next:['chapel'],opts:[{t:'Take the school bell',h:1,load:12,keep:'bell',x:'It rings once on the way down, and nine voices underneath you stop singing.'}]},
    library:{n:'Library',c:0,r:1,kind:'library',door:true,next:['dorm','music','children'],opts:[{t:'Save what you can carry',h:2,load:4,gives:{rec:12},x:'You choose engines, medicine and one book of jokes.'}]},
    music:{n:'Music room',c:1,r:1,kind:'music',next:['library','chapel','children','dorm'],opts:[{t:'Find the songbook',h:.5,load:1,keep:'songbook',gives:{rec:2},x:'Every page has pencil marks where to breathe.'}]},
    chapel:{n:'Chapel',c:2,r:1,kind:'chapel',door:true,next:['music','bell','kitchen'],opts:[{t:'Take the organ pipes',h:2,load:36,gives:{metal:26,scrap:10},half:'tools',x:'You leave the smallest pipe standing. It seemed only fair.'}]},
    children:{n:'Boiler room',c:0,r:2,w:2,kind:'children',door:true,next:['library','music','kitchen'],hint:'Singing.',opts:[
      {t:'Take all nine at once',s:'Needs the sled',h:.5,load:108,sled:true,people:10,set:'choirAll',x:'Nine children and Miss Pell, wrapped like parcels. They sing to keep the dogs in step.'},
      {t:'Take the five smallest, and promise the rest',s:'Needs the sled. Come back within 12 days',h:.5,load:60,sled:true,people:5,set:'choirHalf',x:'The big ones wave until they can’t see you. Miss Pell has started counting the days on the wall.',
       then:[{t:'Bring the other four and Miss Pell',s:'Needs the sled',h:.5,load:58,sled:true,people:5,set:'choirRest',x:'“Nine days,” says Miss Pell. “I had put twelve.” Everyone is coming home.'}]}]},
    kitchen:{n:'Kitchen',c:2,r:2,kind:'kitchen',next:['chapel','children'],opts:[{t:'Load the store cupboard',h:1,load:20,gives:{food:20},x:'Oats, salt and a jar of sugar hidden behind the flour.'}]},
  }},
keeper:{n:'The Keeper’s House',at:[30,-31],T:-36,window:12,maybe:4,dist:'23 km, over the high pass',
  x:'A house with a lamp gallery, built where you can see the whole Line. Nobody has lit it for seventy years.',
  routes:[{n:'Over the pass',legs:[['pines',13],['ridge',10]],danger:'cornice'},{n:'Round by the valley',legs:[['pines',31]],danger:'wolves'}],cols:2,
  rooms:{
    gallery:{n:'Lamp gallery',c:0,r:0,w:2,kind:'gallery',rope:true,door:true,next:['study','bedroom'],opts:[{t:'Light the lamp once more',h:.5,coal:1,keep:'',set:'galleryLit',x:'From here the keeper could see every station. Somewhere below, a window in our town flashes back.'}]},
    study:{n:'Study',c:0,r:1,kind:'study',door:true,next:['gallery','bedroom','kitchen'],opts:[
      {t:'Take the logbook, and read it to everyone',h:1.5,load:1,gives:{rec:6},story:'logbook',set:'logTold',x:'It is a list of towns. Beside each one, a depth of water. “Lowgate, 2 metres. Lowgate, 3 metres.” The last page says: “Full heat, by order, every winter. I can’t keep them warm and dry. Tonight at ten past four I am turning it off.”'},
      {t:'Take the logbook, and tell nobody yet',h:1.5,load:1,gives:{rec:6},story:'logbook',set:'logKept',x:'It is a list of towns. Beside each one, a depth of water. “Lowgate, 2 metres. Lowgate, 3 metres.” The last page says: “Full heat, by order, every winter. I can’t keep them warm and dry. Tonight at ten past four I am turning it off.” The four of you don’t talk much on the way back.'}]},
    bedroom:{n:'Bedroom',c:1,r:1,kind:'bedroom',next:['gallery','study','porch'],opts:[{t:'Take the quilts',h:1,load:12,gives:{felt:12},x:'The bed is made. A coat is missing from its hook, and so is the key to the boat shed.'}]},
    kitchen:{n:'Kitchen',c:0,r:2,kind:'kitchen',next:['study','porch','valves'],opts:[{t:'Empty the pantry',h:1,load:16,gives:{food:16},x:'Jars of plums, each with a year on it.'}]},
    porch:{n:'Glass porch',c:1,r:2,kind:'porch',door:true,next:['bedroom','kitchen','valves'],opts:[{t:'Bring the lemon tree',h:1,load:14,keep:'lemon',x:'One lemon tree in a copper pot, alive against all reason. The pot stands on the last warm stone in the hills.'}]},
    valves:{n:'Valve cellar',c:0,r:3,w:2,kind:'valves',cold:true,next:['kitchen','porch'],opts:[{t:'Find the valve manual',h:2,load:2,gives:{rec:4},set:'manual',x:'How to run a station at half heat, or less. Across every page somebody has stamped: NOT TO BE USED.'}]},
  }},
station:{n:'Station One',at:[52,4],T:-30,window:11,maybe:3,dist:'18 km, at the end of the track',track:true,
  x:'The first station of the Line. A cathedral of pipes, seventy years cold.',
  routes:[{n:'Along the track',legs:[['rails',18]]}],cols:3,
  rooms:{
    gantry:{n:'Trunk valve',c:0,r:0,w:3,kind:'gantry',door:true,next:['p1','p2','p3'],hint:'It will not move until the burner is lit.',opts:[]},
    p1:{n:'Pump hall 1',c:0,r:1,kind:'pump',next:['control','p2'],pump:1,opts:[]},
    p2:{n:'Pump hall 2',c:1,r:1,kind:'pump',next:['p1','p3','burner'],pump:2,opts:[]},
    p3:{n:'Pump hall 3',c:2,r:1,kind:'pump',next:['p2','burner'],pump:3,opts:[]},
    control:{n:'Control room',c:0,r:2,kind:'control',door:true,next:['p1','burner','store'],opts:[{t:'Find out what is broken',h:1,set:'survey',x:'Three pump halls frozen solid, valves seized, no coal. The big wheel has only one mark on it: FULL.'}]},
    burner:{n:'Burner hall',c:1,r:2,w:2,kind:'burner',door:true,next:['control','p2','p3','culvert'],opts:[]},
    store:{n:'Workshop',c:0,r:3,kind:'locker',next:['control','culvert'],opts:[{t:'Load the spare parts',h:1.5,load:34,gives:{metal:18,scrap:16},half:'tools',x:'Drawers of brass fittings, each one labelled for a machine upstairs.'}]},
    culvert:{n:'Culvert',c:1,r:3,kind:'culvert',next:['store','burner','bunk'],opts:[{t:'Follow the marks on the wall',h:1,load:1,gives:{rec:8},story:'marks',x:'Lines cut in the brick, each with a date, each higher than the last. They are flood marks.'}]},
    bunk:{n:'Crew room',c:2,r:3,kind:'bunks',next:['culvert'],opts:[{t:'Take the work coats',h:1,load:12,gives:{felt:12},x:'Nine lockers. Nine coats. Nobody left in a hurry.'}]},
  }},
};
export const SITE_ORDER=['signal','train','halden','weather','school','keeper','station'];
/* How cold each kind of ground is. Percent of warmth lost in an hour at 34 below, in patched coats and in felt. */
export const GROUND={rails:[5,3],pines:[3.5,2],lake:[12,7],ridge:[10,6],street:[5,3],site:[4,2.5]};
export const GROUND_NAMES={rails:'along the track',pines:'through the pines',lake:'over open ice',ridge:'along the ridge',street:'through empty streets'};
/* Trouble on the way. out: met going, home: met coming back. Once it is settled at a site it stays settled. */
export const DANGERS={
  ice:{on:'out',worst:1.5,t:'Untested ice',sign:'Untested ice: up to 1.5 h',x:'The ice creaks, and there are darker patches ahead.',opts:[
    {t:'Let Wren read it',s:'She walks it first',who:'wren',h:0,r:'Wren walks ahead with her head on one side, listening. The ice is good.'},
    {t:'Cross in single file, roped together',s:'Slow and sure',h:1,r:'One at a time, twenty paces apart. Nobody says a word until the far shore.'},
    {t:'Go round by the shore',h:1.5,r:'The long way. The ice booms behind you, where you would have been.'}]},
  wolves:{on:'home',worst:1.5,t:'Wolves',sign:'Wolves: up to 1.5 h, coming home',x:'Seven of them, between the trees, keeping pace. They can smell the cargo.',opts:[
    {t:'Let Bram talk to them',s:'He has done this before',who:'bram',h:0,r:'Bram walks towards them, not away. After a while they remember something they had to do.'},
    {t:'Light a flare',kit:'flares',s:'Uses the flares',h:0,use:true,r:'Red light on the snow, and then nothing but tracks.'},
    {t:'Drop some food and walk on',s:'They always stop for it',food:10,h:0,r:'They stop for the food. You don’t stop.'},
    {t:'Build a fire and wait them out',s:'They don’t like the light',coal:1,h:1,r:'An hour with your backs to the fire. They get bored before you do.'},
    {t:'Go the long way round',h:1.5,r:'You keep to the open ground. So do they, for a while.'}]},
  cornice:{on:'out',worst:1.5,t:'A lip of snow',sign:'Snow overhang: up to 1.5 h',x:'The wind has built a lip out over the drop. There is no telling how much of it is mountain.',opts:[
    {t:'Rope up and cut steps',kit:'rope',h:.25,s:'With the rope',r:'You cut steps well back from the edge. Next time they will still be here.'},
    {t:'Probe every step',h:1,r:'Pole, step, pole, step. Once, the pole goes through into nothing.'},
    {t:'Drop down and climb again',h:1.5,r:'Down into the trees and back up the other side. Your legs will remember it.'}]},
};
export const KEEPS={lamp:{n:'The signal lamp',x:'Kept lit for a train that never came.'},clock:{n:'The station clock',x:'Stopped at ten past four.'},bell:{n:'The school bell',x:'It rings for supper now.'},songbook:{n:'The songbook',x:'Pencil marks where to breathe.'},lemon:{n:'The lemon tree',x:'Alive against all reason.'}};
