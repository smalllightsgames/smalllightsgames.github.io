/* Expeditions: getting there, searching, and getting everyone home. No pictures here either.
   s is the town. s.trip is plain data, so a trip can be saved half way. Hours count from the trailhead gate. */
import {SITES,SITE_ORDER,GROUND,DANGERS} from './sites.js';
import {KITS,TRAVELLERS,PEOPLE} from './data.js';
import {nextStorm} from './sim.js';

export const FOOT={cap:60,v:4,slow:3},SLED={cap:150,v:6,slow:3.6};
export const RATIONS=12,HALL_WARM=2.5,WARMUP=25;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),EPS=1e-6;

/* ---- where a site stands ---- */
export const place=(s,id)=>s.sites[id]||(s.sites[id]={seen:false,visits:0,done:{},part:{},calm:{},left:null});
export const bite=id=>(18-SITES[id].T)/52;
/* what a room still offers. Some choices open a further one. */
export function options(s,id,room){
  const st=place(s,id),r=SITES[id].rooms[room];if(id==='station'&&(r.pump||r.kind==='burner'||r.kind==='gantry'))return works(s,room);
  if(r.kind==='children'&&s.flags.choir==='lowgate')return[];let l=r.opts;for(const k of st.done[room]||[])l=l[k]?.then||[];return l;
}
export const searched=(s,id,room)=>(place(s,id).done[room]||[]).length>0;
export const finished=(s,id)=>Object.keys(SITES[id].rooms).filter(r=>searched(s,id,r)).length;
/* rooms you can walk into: the ones you can see from outside, and any beside a room you have searched */
export function open(s,id,room){const r=SITES[id].rooms[room];return!!r.door||(id==='station'&&!!s.flags.survey)||searched(s,id,room)||r.next.some(n=>searched(s,id,n))}
/* rooms whose contents you can read */
export function known(s,id,room){
  const t=s.trip,R=SITES[id].rooms;if(open(s,id,room))return true;if(place(s,id).mapped)return true;
  if(t&&t.kit.includes('survey'))return true;
  return s.home('wren')||(t&&t.party.includes('wren'))?R[room].next.some(n=>open(s,id,n)):false;
}
export const frozen=(s,id,room)=>!!SITES[id].rooms[room].cold&&!place(s,id).fire&&!searched(s,id,room);

/* ---- before you go ---- */
export const kits=s=>Object.keys(KITS).filter(k=>!KITS[k].tech||s.tech[KITS[k].tech]).map(k=>{
  const q=KITS[k];let why='';if((k==='tools'||k==='survey')&&!s.has('workshop'))why='Needs a workshop';
  const cost=k==='medkit'?{med:2}:k==='flares'?{scrap:4}:null;if(cost&&!s.afford(cost))why=k==='medkit'?'Needs 2 medicine':'Needs 4 scrap';return{k,...q,cost,why};
});
export const travellers=s=>TRAVELLERS.filter(id=>s.home(id));
/* the hours of weather a trip can count on, and why */
export function weather(s,id,kit=[]){
  const q=SITES[id],l=[['Clear weather',q.window]];if(kit.includes('tent'))l.push(['Snow tent',2]);
  if(q.track&&s.flags.trackStove)l.push(['The stove by the track',2]);if(s.flags.eddaStays)l.push(['Edda’s forecast',2]);else if(s.home('edda'))l.push(['Edda reads the sky',1]);
  let h=l.reduce((n,x)=>n+x[1],0);const st=s.thaw>.2?null:nextStorm(s.t,true),till=st?(st.at-.25-s.t)*24:999;let storm=false;if(till<h){h=Math.max(0,till);storm=true}
  return{h,l,storm,till};
}
export function why(s,id){
  if(!s.has('trailhead'))return'Build a trailhead first';if(s.trip)return'The party is still out';const w=weather(s,id);
  if(w.till<=0)return'Nobody leaves in a storm';if(s.crews<1)return'Everyone is ill or away';
  if(s.rest>s.t)return`Boots are still drying. Ready in ${Math.max(1,Math.ceil((s.rest-s.t)*24))} hours`;return'';
}
const start=(s,o)=>({site:o.site,route:o.route||0,party:o.party.slice(0,4),kit:(o.kit||[]).slice(0,3),coal:o.coal||0,food:0,sled:!!s.sled,h:0,at:0,warm:100,phase:'out',ask:null,delay:0,met:{},
  pairs:[{},{}],cargo:{},load:0,folk:0,slow:0,joins:[],keeps:[],finds:[],did:[],halls:[-1,-1,-1],window:weather(s,o.site,o.kit||[]).h,storm:weather(s,o.site,o.kit||[]).storm});
/* a trip that has not been taken yet, to read numbers from */
export function draft(s,o){
  const t=start(s,o),D=length(t),out=way(s,t,{at:D}),route=SITES[o.site].routes[t.route],d=route.danger&&!place(s,o.site).calm[route.danger]?DANGERS[route.danger]:null;
  const go=d&&d.on==='out'?cheapest(s,t,route.danger):0,back=way(s,{...t,phase:'site'},{at:D,w:weight(t)});
  return{t,out:out.h-(d&&d.on==='home'?cheapest(s,t,route.danger):0)+go,home:back.h,danger:d,most:d&&go!==0?d.worst:0,stay:t.window-(out.h-(d&&d.on==='home'?cheapest(s,t,route.danger):0)+go)-back.h,warm:100-out.warm-go*rate(s,t,'site'),back:back.warm};
}
export function depart(s,o){
  if(why(s,o.site))return null;const t=start(s,o),q=place(s,o.site);
  for(const k of t.kit){const c=kits(s).find(x=>x.k===k)?.cost;if(c)s.pay(c)}s.pay({coal:t.coal});t.food=Math.min(RATIONS,Math.floor(s.res.food));s.pay({food:t.food});
  s.trip=t;s.away=4;s.stats.trips++;if(o.site==='station'&&s.flags.stores)q.stock=12;s.deal();s.say('depart');return t;
}

/* ---- sums ---- */
export const gear=t=>t.sled?SLED:FOOT;
export const kitWeight=t=>t.kit.reduce((n,k)=>n+(k==='flares'&&t.used?0:KITS[k].w),0);
export const weight=t=>kitWeight(t)+t.coal+t.load;
export function speed(t,w=weight(t),slow=t.slow){const c=gear(t),half=c.cap/2,k=clamp((w-half)/half,0,1);return(c.v+(c.slow-c.v)*k)*(1-slow)}
export const rate=(s,t,g)=>GROUND[g][s.coats?1:0]*bite(t.site);
export const legs=t=>SITES[t.site].routes[t.route].legs;
export const length=t=>legs(t).reduce((n,l)=>n+l[1],0);
/* hours a danger costs if you take the surest free way through */
export function cheapest(s,t,id){let h=9;for(const o of DANGERS[id].opts)if(!dangerWhy(s,t,o)&&!o.food)h=Math.min(h,o.h);return h}
export function dangerWhy(s,t,o){if(o.who&&!t.party.includes(o.who))return`${PEOPLE[o.who].n} isn’t with you`;if(o.kit&&(!t.kit.includes(o.kit)||(o.use&&t.used)))return`You have no ${KITS[o.kit].n.toLowerCase()}`;if(o.food&&food(t)<o.food)return'Not enough food';if(o.coal&&t.coal<o.coal)return'No coal left';return''}
const food=t=>t.food+(t.cargo.food||0);
/* the way home from a point on the route: hours, and warmth it will cost */
export function way(s,t,{at=t.at,w=weight(t),slow=t.slow}={}){
  const v=speed(t,w,slow);let h=0,warm=0,km=0;for(const [g,l] of legs(t)){const n=clamp(at-km,0,l);h+=n/v;warm+=n/v*rate(s,t,g);km+=l}
  const id=SITES[t.site].routes[t.route].danger,d=id&&DANGERS[id];
  if(d&&d.on==='home'&&!place(s,t.site).calm[id]&&!t.met[id]&&at>length(t)*.55){const c=cheapest(s,t,id);h+=c;warm+=c*rate(s,t,'site')}
  if(t.delay&&t.phase==='home'){h+=t.delay;warm+=t.delay*rate(s,t,'site')}
  return{h,warm};
}
/* the Margin: hours you could still spend here and get everyone home unhurt */
export function margin(s,t=s.trip,{h=t.h,w=weight(t),warm=t.warm,slow=t.slow,at=t.at,lit=place(s,t.site).fire}={}){
  if(t.free)return{m:99,weather:99,warmth:99,home:0,by:''};const b=way(s,t,{at,w,slow}),sky=t.window-h-b.h;let heat=(warm-b.warm)/rate(s,t,'site');if(lit&&t.phase==='site'&&heat>=0)heat=99;
  return{m:Math.min(sky,heat),weather:sky,warmth:heat,home:b.h,by:sky<=heat?(t.storm?'storm':'weather'):'warmth'};
}
/* on the way out: how long until you arrive, and what will be left to search with when you do */
export function ahead(s,t=s.trip){
  const D=length(t),v=speed(t);let go=t.delay,warm=t.warm-t.delay*rate(s,t,'site'),km=0;for(const [g,l] of legs(t)){const n=Math.max(0,km+l-Math.max(km,t.at));go+=n/v;warm-=n/v*rate(s,t,g);km+=l}
  const id=SITES[t.site].routes[t.route].danger;if(id&&DANGERS[id].on==='out'&&!place(s,t.site).calm[id]&&!t.met[id]){const c=cheapest(s,t,id);go+=c;warm-=c*rate(s,t,'site')}
  return{go,m:margin(s,t,{h:t.h+go,at:D,warm})};
}
/* what a late party pays. Always shown before you decide. */
export function price(s,m,t=s.trip){
  if(m>=-.02)return null;const kit=t.kit.includes('medkit'),doc=t.party.includes('tomas'),p=m>=-2?{n:1,days:4}:m>=-5?{n:2,days:6,drop:.5}:{n:2,days:6,dig:true};
  if(kit)p.days/=2;if(doc)p.n--;const who=p.n===0?'Tomas treats the frostbite, so nobody is hurt':p.n===1?`One person is hurt and rests for ${p.days} days`:`Two people are hurt and rest for ${p.days} days`;
  p.t=p.dig?`Too late to walk home. You would dig in here for two days. ${who}`:p.drop?`${who}. Half the load is left behind`:who;return p;
}

/* ---- at the site ---- */
export const hours=(s,t,p,room,o)=>{
  const f=frozen(s,t.site,room)&&!o.stay?.5:0,part=place(s,t.site).part[room];let h=o.h;if(o.half&&t.kit.includes(o.half))h/=2;if(o.trade&&pairOf(t,p).includes(o.trade))h=Math.max(.5,h-.5);
  h+=f;return part&&part.o===o.t?Math.min(h,part.left):h;
};
export const pairOf=(t,p)=>t.party.slice(p*2,p*2+2);
export const coalFor=(s,t,room,o)=>(o.coal||0)+(frozen(s,t.site,room)?1:0);
export function blocked(s,t,p,room,o){
  const id=t.site,r=SITES[id].rooms[room],st=place(s,id);if(!r)return'';
  if(o.why)return o.why;if(!open(s,id,room))return'Search a room beside it first';
  if(t.pairs[1-p].room===room&&t.pairs[1-p].left>0)return'The others are in there';
  if(r.rope&&!t.kit.includes('rope'))return s.tech.rope?'Needs a rope':'Needs a rope (an idea from the workshop)';
  if(o.kill&&s.flags.ward==='wait')return'You promised Dr Holt the heat would stay on';if(o.fire&&st.dead)return'There are no pipes left to heat';
  const part=st.part[room],paid=part&&part.o===o.t;
  const c=paid?0:coalFor(s,t,room,o);if(c>t.coal)return frozen(s,id,room)&&!o.coal?(st.dead||id!=='halden'?'Frozen shut. Your stove needs 1 coal':'Frozen shut. Light the boiler, or use a stove and 1 coal'):`Needs ${c} coal, and you have ${t.coal}`;
  if(!paid&&o.food&&food(t)<o.food)return`Needs ${o.food} food`;if(o.sled&&!t.sled)return'Needs the sled';if(o.lit&&!st.fire)return'Light the boiler first';
  if(o.stock&&!paid&&(st.stock||0)<o.stock)return'No coal left here';
  const free=gear(t).cap-weight(t);if(o.people&&o.load&&o.load>free+c)return`Not enough room on the sled: it needs ${o.load}`;return'';
}
/* what a choice would leave you with */
export function preview(s,t,p,room,o){
  const st=place(s,t.site),h=hours(s,t,p,room,o),paid=st.part[room]?.o===o.t,c=paid?0:coalFor(s,t,room,o),q=t.pairs[1-p],other=q.left>0?q:null,end=Math.max(h,other?other.left:0);
  let w=weight(t)-c,free=gear(t).cap-w,slow=Math.max(t.slow,o.slow||0);const more=other?Math.min(free,other.o.load||0):0;w+=more;free-=more;if(o.set==='sled'&&!t.sled)free+=SLED.cap-FOOT.cap;
  const fit=Math.min(free,o.load||0);w+=fit;let warm=t.warm;const lit=st.fire,r=rate(s,t,'site');
  if(lit)warm=Math.min(100,warm+end*WARMUP);else if(o.fire)warm=Math.min(100,warm-h*r+Math.max(0,end-h)*WARMUP);else warm-=end*r;
  const T=o.set==='sled'?{...t,sled:true}:t;return{h,end,coal:c,load:o.load||0,fit,full:(o.load||0)>fit+EPS,m:margin(s,T,{h:t.h+end,w,warm,slow,lit:lit||(o.fire&&end>h)})};
}
export function assign(s,p,room,k){
  const t=s.trip,q=t.pairs[p],o=room==='pile'?pile(s):options(s,t.site,room)[k];if(!o||blocked(s,t,p,room,o))return false;if(q.left>0)recall(s,p);
  const st=place(s,t.site),h=hours(s,t,p,room,o),part=st.part[room],paid=part&&part.o===o.t;
  if(!paid){t.coal-=coalFor(s,t,room,o);if(o.food)eat(t,o.food);if(o.stock)st.stock-=o.stock}
  delete st.part[room];t.pairs[p]={room,k,o:{...o,then:undefined},left:h,all:h};s.say('pair',{p,room});return true;
}
const eat=(t,n)=>{const a=Math.min(t.food,n);t.food-=a;if(n>a){t.cargo.food-=n-a;t.load-=n-a}};
export function wait(s,p){const t=s.trip;if(t.pairs[1-p].left>0){t.pairs[p]={...t.pairs[p],left:0,wait:true};return true}return false}
/* work left half done stays half done */
export function recall(s,p){const t=s.trip,q=t.pairs[p];if(!(q.left>0))return;if(q.room!=='pile')place(s,t.site).part[q.room]={o:q.o.t,left:Math.max(.05,q.left)};t.pairs[p]={room:q.room}}
/* things that would not fit wait by the door */
export function pile(s){const l=place(s,s.trip?s.trip.site:'signal').left;return l?{t:'Load what you left here',h:.25,load:l.load,gives:l.goods,pile:true}:null}
const leaveHere=(s,id,goods,load)=>{const st=place(s,id);if(!Object.keys(goods).length)return;st.left=st.left||{goods:{},load:0};for(const k in goods)st.left.goods[k]=(st.left.goods[k]||0)+goods[k];st.left.load=Math.round((st.left.load+load)*10)/10};
function take(s,t,goods,load){
  const free=gear(t).cap-weight(t),n=Object.values(goods).reduce((a,c)=>a+c,0);if(load<=free+EPS){for(const k in goods)t.cargo[k]=(t.cargo[k]||0)+goods[k];t.load+=load;return null}
  const each=load/n,rest={};let room=Math.max(0,Math.floor(free/each+EPS));
  /* the lightest and rarest first */
  for(const k of ['rec','med','metal','felt','coal','food','scrap']){if(!goods[k])continue;const u=Math.min(goods[k],room);room-=u;if(u){t.cargo[k]=(t.cargo[k]||0)+u;t.load+=u*each}if(goods[k]>u)rest[k]=goods[k]-u}
  t.load=Math.round(t.load*100)/100;leaveHere(s,t.site,rest,Object.values(rest).reduce((a,c)=>a+c,0)*each);return rest;
}
/* put something down to travel faster */
export function drop(s,k,n){const t=s.trip;n=Math.min(n,t.cargo[k]||0);if(!n||t.phase!=='site')return 0;const each=k==='rec'?.3:1;t.cargo[k]-=n;if(!t.cargo[k])delete t.cargo[k];const w=Math.min(t.load,n*each);t.load=Math.round((t.load-w)*100)/100;leaveHere(s,t.site,{[k]:n},w);return n}

function finish(s,p){
  const t=s.trip,q=t.pairs[p],o=q.o,id=t.site,st=place(s,id),note=x=>t.did.push({room:q.room,t:o.t,...x});t.pairs[p]={room:q.room};let rest=null;
  if(o.pile){const l=st.left;st.left=null;rest=take(s,t,l.goods,l.load);s.say('done',{p,room:q.room,o,rest});return}
  if(o.hall){t.halls[o.hall-1]=t.h+HALL_WARM;s.say('done',{p,room:q.room,o});return}
  if(o.burner){const cold=t.halls.map((u,i)=>u>=t.h-1e-4?0:i+1).filter(Boolean);if(cold.length){s.say('failed',{p,room:q.room,o,cold});return}st.lit=true;st.fire=true;s.flags.burner=true;s.note('The burner at Station One caught. The whole building rang.');s.say('done',{p,room:q.room,o});return}
  if(o.end){s.end(o.end);t.free=true;s.say('done',{p,room:q.room,o});return}
  (st.done[q.room]=st.done[q.room]||[]).push(q.k);s.stats.rooms++;
  if(o.gives)rest=take(s,t,o.gives,o.load||0);else if(o.load)t.load+=o.load;
  if(o.joins&&!t.joins.includes(o.joins))t.joins.push(o.joins);if(o.people)t.folk+=o.people;if(o.slow)t.slow=Math.max(t.slow,o.slow);if(o.keep)t.keeps.push(o.keep);
  for(const f of o.finds||[])if(!place(s,f).seen){place(s,f).seen=true;t.finds.push(f)}
  if(o.fire){st.fire=true;s.note('We lit the boiler at Halden. Every window on the lake side had a light in it.')}if(o.kill){st.dead=true;st.fire=false}
  if(o.story){s.story[o.story]=1}if(o.set)turn(s,t,o.set);note({x:o.x});s.say('done',{p,room:q.room,o,rest});
}
function turn(s,t,k){
  const f=s.flags;if(k==='sled'){s.sled=true;t.sled=true;s.note('Five dogs and a sled. Nobody has decided yet who is in charge.')}
  if(k==='familyHome')f.family='home';if(k==='shelter'){f.family='stove';f.trackStove=true;s.note('The family at the Stopped Train will keep a stove lit for anyone on the track.')}
  if(k==='wardHome')f.ward='home';if(k==='wardWait'){f.ward='wait';s.due.push({k:'ward',at:s.t+6});s.note('We promised Dr Holt that somebody would come.')}
  if(k==='eddaStays'){f.eddaStays=true;s.note('Edda will go on reading the weather. Now somebody listens.')}
  if(k==='choirAll'){f.choir='all'}if(k==='choirHalf'){f.choir='half';s.due.push({k:'choir',at:s.t+12});s.note('We promised Miss Pell and the four big ones that we would be back within twelve days.')}if(k==='choirRest'){f.choir='all';s.due=s.due.filter(d=>d.k!=='choir')}
  if(k==='galleryLit')f.gallery=true;if(k==='logTold'||k==='logKept')f.logbook=k==='logTold'?'told':'kept';if(k==='manual')f.manual=true;if(k==='survey'){f.survey=true;s.note('Station One could run again. We know what it needs now.')}
}
/* Station One: three halls must be warm at the moment the burner catches */
function works(s,room){
  const st=place(s,'station'),r=SITES.station.rooms[room],t=s.trip,no=!s.flags.survey?'Look in the control room first':!s.flags.stores?'Needs the station stores from home':'';
  if(r.pump){if(st.lit)return[];const till=t?t.halls[r.pump-1]:-1;if(till>(t?t.h:0))return[{t:'Feed the brazier',s:`Warm for ${HALL_WARM} hours from then`,h:.25,stock:1,hall:r.pump,why:no,x:'The hall will hold a little longer.'}];
    return[{t:'Thaw the hall',s:`Then it stays warm for ${HALL_WARM} hours`,h:r.pump===3?1.5:1,stock:2,hall:r.pump,why:no,x:'Water starts to drip, then to run.'}]}
  if(r.kind==='burner')return st.lit?[]:[{t:'Light the burner',s:'All three halls must be warm when it catches',h:2,stock:3,burner:true,why:no,x:'It catches with a sound like a door the size of a hill.'}];
  if(!st.lit||s.ending)return[];const know=s.flags.logbook||s.story.marks||s.flags.lowstory,nob=s.flags.manual?'':'Needs the valve manual from the Keeper’s House';
  return[{t:'A quarter turn',s:'60 heat a day for us. The valley stays frozen, and so does Lowgate',h:.5,end:'simmer',why:nob},
    {t:'Half way, and share it',s:'120 heat a day for us and warm streets in Lowgate. The snow melts, and the river stays in its banks',h:.5,end:'shared',why:nob},
    {t:'All the way: FULL',s:know?(s.flags.lowmoved?'All the heat there is. Lowgate floods, but nobody lives there now':'All the heat there is, and an early spring. Lowgate will be under water'):'The only mark on the wheel. Nobody here knows what it does to the valley',h:.5,end:'full'}];
}
export const hallsWarm=(t,h=t.h)=>t.halls.map(u=>Math.max(0,u-h));

/* ---- the clock ---- */
/* move on by up to dh hours. Stops when somebody has to decide something. Returns the hours used. */
export function advance(s,dh){
  const t=s.trip;if(!t||t.ask)return 0;const st=place(s,t.site),D=length(t);let u=0;
  if(t.phase==='dig'){u=Math.min(dh,t.dig);t.dig-=u}
  else if(t.phase==='site'){
    const busy=t.pairs.filter(q=>q.left>0);if(!busy.length||t.pairs.some(q=>!(q.left>0)&&!q.wait))return 0;
    u=Math.min(dh,...busy.map(q=>q.left));for(const q of busy)q.left-=u;t.warm=st.fire?Math.min(100,t.warm+u*WARMUP):t.warm-u*rate(s,t,'site');
  }else if(t.delay>0){u=Math.min(dh,t.delay);t.delay-=u;t.warm-=u*rate(s,t,'site')}
  else{
    const v=speed(t),dir=t.phase==='out'?1:-1,q=trouble(s,t);let km=dir>0?D-t.at:t.at;if(q)km=Math.min(km,Math.max(0,dir*(q.at-t.at)));
    let a=t.at,left=Math.min(dh,km/v);u=left;let x=left*v;
    /* warmth is lost at the speed of the ground underfoot */
    let k0=0;for(const [g,l] of legs(t)){const lo=Math.max(k0,Math.min(a,a+dir*x)),hi=Math.min(k0+l,Math.max(a,a+dir*x));if(hi>lo)t.warm-=(hi-lo)/v*rate(s,t,g);k0+=l}
    t.at=clamp(a+dir*x,0,D);s.stats.km+=x;if(q&&Math.abs(t.at-q.at)<1e-4){t.met[q.id]=1;t.ask=q.id;s.say('danger',{id:q.id})}
  }
  t.h+=u;s.run(u/24);
  if(t.phase==='dig'&&t.dig<=EPS){t.phase='home';t.window=t.h+99;t.storm=false;t.warm=100;s.say('leaving')}
  else if(t.phase==='site'){t.pairs.forEach((q,p)=>{if(q.left!==undefined&&q.left<=EPS&&!q.wait&&q.o)finish(s,p)});if(t.pairs.some(q=>!q.wait&&!(q.left>0)))t.pairs.forEach(q=>{delete q.wait})}
  else if(!t.ask&&t.delay<=EPS){t.delay=0;if(t.phase==='out'&&t.at>=D-1e-4){t.phase='site';t.at=D;st.visits++;st.seen=true;if(t.kit.includes('survey'))st.mapped=true;s.say('there')}else if(t.phase==='home'&&t.at<=1e-4)arrive(s)}
  return u;
}
/* the next trouble on the road, if it has not been settled */
function trouble(s,t){
  const id=SITES[t.site].routes[t.route].danger;if(!id||t.met[id]||place(s,t.site).calm[id])return null;const d=DANGERS[id],out=t.phase==='out';if((d.on==='out')!==out)return null;
  const D=length(t);let at=D*.55;if(d.on==='out'){let km=0;for(const [g,l] of legs(t)){if(g===(id==='ice'?'lake':'ridge')){at=km+Math.min(1.5,l*.25);break}km+=l}}
  if(out?t.at>at+1e-4:t.at<at-1e-4)return null;return{id,at};
}
export function settle(s,k){
  const t=s.trip,id=t.ask,o=DANGERS[id]?.opts[k];if(!o||dangerWhy(s,t,o))return null;t.ask=null;t.delay=o.h;if(o.use)t.used=true;if(o.food)eat(t,o.food);if(o.coal)t.coal-=o.coal;
  if(id!=='wolves')place(s,t.site).calm[id]=1;s.say('settled',{id,o});return o;
}
/* set off home, from the site or from half way there */
export function leave(s){
  const t=s.trip;if(!t||t.ask)return false;if(t.phase==='site'){[0,1].forEach(p=>recall(s,p));const m=margin(s).m;if(m<-5&&!t.free){t.phase='dig';t.dig=48;t.dug=true;s.note('We were caught out, and dug in for two days.');s.say('dig');return true}}
  else if(t.phase!=='out')return false;t.phase='home';t.delay=0;s.say('leaving');return true;
}
function arrive(s){
  const t=s.trip,id=t.site,q=place(s,id),over=t.free||t.dug?0:Math.min(t.window-t.h,t.warm/rate(s,t,'site')),p=t.dug?price(s,-6):price(s,over,t),out={site:id,h:t.h,cargo:{...t.cargo},joins:t.joins,folk:t.folk,keeps:t.keeps,finds:t.finds,did:t.did,price:p,hurt:[]};
  if(p&&p.drop){for(const k in out.cargo){const n=Math.floor(out.cargo[k]*p.drop);if(n){out.cargo[k]-=n;leaveHere(s,id,{[k]:n},n*(k==='rec'?.3:1))}}}
  for(const k in out.cargo)s.gain(k,out.cargo[k]);s.gain('coal',t.coal);s.gain('food',t.food);
  if(p&&p.n)for(let i=0;i<p.n;i++){const who=t.party[3-i];if(PEOPLE[who]){s.hurt[who]=s.t+p.days;out.hurt.push(who)}else s.ill.push({n:1,until:s.t+p.days})}
  const some=t.joins.filter(j=>!s.people[j]);for(const j of t.joins)s.people[j]={at:'home'};s.pop+=t.folk+some.length;for(const k of t.keeps)if(k&&!s.keeps.includes(k))s.keeps.push(k);
  s.trip=null;s.away=0;s.rest=s.t+.75;s.last=out;const name=SITES[id].n.replace(/^The /,'the ');
  s.note(t.free?'We came home from Station One, and the wind behind us was warm.':t.dug?`Back from ${name}, two days late.`:out.did.length?`Back from ${name}, ${p?'late and cold':'all well'}.`:`Back from ${name} with nothing but cold feet.`);
  if(t.joins.includes('wren'))s.note('Wren has hung her lamp by the engine. She still checks it every night.');if(t.joins.includes('ilse'))s.note('Ilse walked round our engine twice, said nothing, and asked for a spanner.');if(t.joins.includes('holt'))s.note('Dr Holt is home, with both her patients.');if(t.joins.includes('edda'))s.note('Edda looked at our sky and told us when to expect the wind.');
  if(t.keeps.includes('clock'))s.note('The station clock is on the wall. Ten past four, all day long.');if(t.keeps.includes('lemon'))s.note('The lemon tree has a warm corner now. Nobody is allowed to count the lemons.');
  if(s.flags.choir&&t.folk>=5&&id==='school')s.note('Children on the sled, singing to keep the dogs in step. Half the town came out to the gate.');
  s.say('back',{out});return out;
}
