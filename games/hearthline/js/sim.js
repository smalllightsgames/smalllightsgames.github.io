/* The rules of the town. No pictures and no page here, so the whole thing can be tested on its own.
   Time is in days. t=0 is eight in the morning on day 1. */
import {GOODS,CAP,TH,BUILDINGS as B,BOILER,FIRST,FOODISH,TECH,TECH_ORDER,PEOPLE,STORMS,CALM,STOP,HARM,EVENTS,GOALS} from './data.js';
import {N,FEATURES as F} from './map.js';
import {SITE_ORDER,SITES} from './sites.js';

export const STEP=1/96;
export const START=8/24;
export const KEEP=12;                   // coal kept back for the trail while there is wood to burn
const SWING=1.2;                         // degrees that a storm wanders either side of its forecast. The plan counts on the colder side
const EMBER=1/8;                         // the fire dies down over the last three hours of fuel, so heat is never made from nothing
const D4=[[0,-1],[1,0],[0,1],[-1,0]],key=(i,j)=>i+','+j,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
const inList=(l,i,j)=>l.some(q=>q[0]===i&&q[1]===j);

/* ---- weather ---- */
export function stormList(upTo=200){
  const l=STORMS.slice();for(let at=53;at<upTo;at+=14)l.push({at,len:2.5,low:-56,wind:.5,n:'Storm'});return l;
}
const ALL=stormList(600);
export const stormAt=t=>ALL.find(q=>t>=q.at-.25&&t<q.at+q.len+.25)||null;
export const nextStorm=(t,big)=>ALL.find(q=>q.at+q.len+(big?.25:0)>t&&!(big&&q.small))||null;
export function calmAt(t){let i=0;while(i<CALM.length-2&&CALM[i+1][0]<=t)i++;const [a,x]=CALM[i],[b,y]=CALM[i+1];return lerp(x,y,clamp((t-a)/(b-a),0,1))}
export function tempAt(t){
  const hour=((t+START)*24)%24;let c=calmAt(t)+2.4*Math.cos((hour-14)/24*Math.PI*2);const q=stormAt(t);
  if(q){const k=clamp(Math.min(t-q.at+.25,q.at+q.len+.25-t)/.5,0,1),s=k*k*(3-2*k);c=lerp(c,q.low+SWING*Math.sin(t*5),s)}
  return c;
}
export const stormForce=t=>{const q=stormAt(t);if(!q)return 0;const k=clamp(Math.min(t-q.at+.25,q.at+q.len+.25-t)/.5,0,1);return k*(q.small?.45:q.great?1:.8)};
export const windAt=t=>{const q=stormAt(t);return q?clamp(Math.min(t-q.at+.25,q.at+q.len+.25-t)/.5,0,1)*(q.wind||0):0};
export const cold=T=>Math.max(0,(18-T)/48);
const WORDS=['Nobody','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve'];
export const word=n=>(WORDS[n]||String(n)).toLowerCase();
export const people=n=>`${WORDS[n]||n} ${n===1?'person':'people'}`;const both=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' and '+l[l.length-1];
/* "the workshop", "the smelter and two shelters" */
export const named=l=>{const n={};for(const b of l){const k=b.type==='hall'?'Great Hall':B[b.type].n.toLowerCase().replace(/^the /,'');n[k]=(n[k]||0)+1}return both(Object.keys(n).map(k=>n[k]===1?`the ${k}`:`${(WORDS[n[k]]||String(n[k])).toLowerCase()} ${k.replace(/s$/,'')}s`))};

export class Town{
  constructor(d){
    Object.assign(this,{v:2,t:0,pop:8,away:0,ill:[],hurt:{},res:{food:44,wood:86,coal:0,scrap:26,metal:0,felt:4,med:2,rec:0},study:0,idea:null,tech:{},
      b:[],mains:{},lagged:{},boiler:0,acc:0,shed:'work',burn:'coal',huddle:false,resolve:50,lift:0,stage:0,people:{},low:0,
      sites:{},flags:{},story:{},due:[],rest:0,thawAt:null,coats:false,sled:false,arrive:0,hungry:0,goal:0,seq:1,log:[],told:{},ending:null,stats:{trips:0,rooms:0,km:0,storms:0,arrived:0,coal:0},trip:null,keeps:[],baby:null,first:null,
      gone:0,pack:0,floor:0,harm:null,seed:1+Math.floor(Math.random()*2147483645)});
    if(d)Object.assign(this,JSON.parse(JSON.stringify(d)));
    else this.b=[{id:this.seq++,type:'engine',...F.engine,set:'warm',left:0},{id:this.seq++,type:'carriage',...F.carriage,set:'warm',left:0}];
    for(const b of this.b){b.crew??=0;b.set??='warm';b.heat??=1;b.chill??=0}
    for(const id of SITE_ORDER)this.sites[id]??={seen:id==='signal',visits:0,done:{},part:{},calm:{},left:null};
    if(this.v<2){this.v=2;if(this.boiler)this.boiler=2;for(const b of this.b)if(b.up&&b.up.to==='boiler')b.up.old=true}
    if(this.trip)this.trip.turn??=this.trip.window,this.trip.more??=0,this.trip.turned??=true;      // a trip saved before the wind could turn
    this.dirty=true;this.now=[];this.net();this.flow(0);
  }
  /* everything worth keeping, as plain data */
  data(){const o={};for(const k in this)if(!SKIP.has(k))o[k]=this[k];return JSON.parse(JSON.stringify(o))}

  /* ---- questions ---- */
  get day(){return Math.floor(this.t+START)+1}
  get hour(){return((this.t+START)*24)%24}
  /* once Station One is open the winter lets go: 0 before, 1 when the grass is back */
  get thaw(){return this.thawAt===null?0:clamp((this.t-this.thawAt)/(this.ending==='shared'?6:4),0,1)}
  get temp(){const k=this.thaw;return k?lerp(tempAt(this.thawAt),11+3*Math.cos((this.hour-14)/24*Math.PI*2),k):tempAt(this.t)}
  get storm(){return this.thaw?0:stormForce(this.t)}
  get wind(){return this.thaw?0:windAt(this.t)}
  get homes(){return this.b.filter(b=>B[b.type].home&&!b.left&&b.type!=='carriage').length}
  get houses(){return this.b.filter(b=>(b.type==='house'||b.type==='row')&&!b.left).length}
  get beds(){return this.b.reduce((n,b)=>n+(b.left?0:B[b.type].home||0),0)}
  /* beds beside a main that has heat to give them */
  get warmBeds(){return this.b.reduce((n,b)=>n+(!b.left&&b.near&&(b.heat>0||!b.heat&&!this.cut?.includes(b.id)&&b.set!=='off')?B[b.type].home||0:0),0)}
  get hotMains(){return this.hot?this.hot.size:0}
  get sick(){let n=this.ill.reduce((n,q)=>n+q.n,0);for(const id in this.hurt)if(this.hurt[id]>this.t)n++;return n}
  get crews(){return Math.max(0,Math.floor((this.pop-this.sick-this.away)/4))}
  has(type){return this.b.some(b=>b.type===type&&!b.left)}
  planned(type){return this.b.some(b=>b.type===type)}
  on(type){return this.b.reduce((n,b)=>n+(b.type===type?b.on||0:0),0)}
  at(i,j){return this.grid.get(key(i,j))||null}
  home(id){const p=this.people[id];return!!p&&p.at==='home'&&!(this.hurt[id]>this.t)&&!(this.trip&&this.trip.party.includes(id))}
  days(good){
    const r=this.res;
    if(good==='food'){const use=this.eatRate();return use>0?r.food/use:99}
    if(good==='fuel'){const use=this.fireHeat||1;return(r.wood*TH.wood+r.coal*TH.coal)/Math.max(use,.1)}
    return r[good];
  }
  eatRate(){return(this.pop-this.away)*(this.tech.kitchens&&this.has('hall')?.85:1)}
  afford(c){for(const k in c)if((this.res[k]||0)<c[k])return false;return true}
  short(c){return Object.keys(c||{}).filter(k=>(this.res[k]||0)<c[k]).map(k=>[k,Math.ceil(c[k]-(this.res[k]||0))])}
  pay(c,sign=-1){for(const k in c)this.gain(k,c[k]*sign)}
  gain(k,n){this.res[k]=clamp((this.res[k]||0)+n,0,CAP)}

  /* ---- the heat main ---- */
  net(){
    this.grid=new Map();this.dirty=false;
    for(const b of this.b){const w=b.w||1,h=b.h||1;for(let x=0;x<w;x++)for(let y=0;y<h;y++)this.grid.set(key(b.i+x,b.j+y),b)}
    /* follow the pipe outwards from the engine */
    const hot=this.hot=new Set(),q=[],e=this.b[0],lots=b=>{const r=[];for(let x=0;x<(b.w||1);x++)for(let y=0;y<(b.h||1);y++)r.push([b.i+x,b.j+y]);return r};
    const go=(i,j)=>{for(const [x,y] of D4){const k=key(i+x,j+y);if(this.mains[k]===1&&!hot.has(k)){hot.add(k);q.push([i+x,j+y])}}};
    if(this.flags.lit)for(const [i,j] of [...lots(e),...lots(this.b[1])])go(i,j);
    while(q.length)go(...q.pop());
    for(const b of this.b){
      b.lots=undefined;const L=lots(b);b.near=b.type==='engine'||b.type==='carriage'?!!this.flags.lit:L.some(([i,j])=>D4.some(([x,y])=>hot.has(key(i+x,j+y))))||(!!this.flags.lit&&L.some(([i,j])=>D4.some(([x,y])=>{const o=this.at(i+x,j+y);return o===e})));
    }
    const warm=b=>b&&!b.left&&b.near&&B[b.type].heat>0&&b.set!=='off';
    for(const b of this.b){
      const L=lots(b),sides=[0,0,0,0],mates=new Set();
      D4.forEach(([x,y],d)=>L.forEach(([i,j])=>{const o=this.at(i+x,j+y);if(o&&o!==b&&warm(o)){sides[d]=1;mates.add(o)}}));
      b.snug=B[b.type].heat?Math.min(3,sides.reduce((a,c)=>a+c,0)):0;b.waste=0;b._=mates;
      b.soot=this.sootAt(L,b);b.lee=this.leeAt(L);
      b.old=L.some(([i,j])=>inList(F.old,i,j));
      b.wreck=b.type==='salvage'&&L.some(([i,j])=>D4.some(([x,y])=>{const X=i+x,Y=j+y;return X>=F.wreck.i&&X<F.wreck.i+F.wreck.w&&Y===F.wreck.j}));
    }
    for(const b of this.b)if(b.type==='smelter'&&!b.left)[...b._].slice(0,2).forEach(o=>o.waste+=4);
    for(const b of this.b)delete b._;
  }
  /* smoke drifts three lots east of a smelter or an auxiliary boiler */
  sootAt(L,me){return this.b.some(o=>o!==me&&B[o.type].soot&&!o.left&&L.some(([i,j])=>j===o.j&&i>o.i&&i<=o.i+3))}
  /* a windbreak shelters the three lots east of it */
  leeAt(L){return this.b.some(o=>o.type==='windbreak'&&!o.left&&L.some(([i,j])=>j===o.j&&i>o.i&&i<=o.i+3))}

  /* what one building would use in a day at temperature T, when fully warm. Wind takes more, unless a windbreak stands in its way. */
  needOf(b,T,wind=this.wind){
    const base=B[b.type].heat;if(!base||b.left||!b.near||b.frozen)return 0;
    return Math.max(0,base*cold(T)*(1-.06*b.snug)*(b.lee?1:1+wind)-(b.waste||0));
  }
  /* the warm buildings that a windbreak on this lot would take the wind off, and the heat that would save in the next storm */
  shields(i,j,q=nextStorm(this.t,true)){
    const l=this.b.filter(b=>{if(b.left||b.lee||!b.near||!B[b.type].heat)return false;for(let x=0;x<(b.w||1);x++)for(let y=0;y<(b.h||1);y++)if(b.j+y===j&&b.i+x>i&&b.i+x<=i+3)return true;return false});
    return{l,save:q?l.reduce((n,b)=>n+(this.needOf(b,q.low,q.wind||0)-this.needOf(b,q.low,0))*Town.SHARE[this.setting(b)],0):0};
  }
  leak(){let n=0;for(const k of this.hot)n+=this.lagged[k]?.4:.8;return n}
  water(){return(this.pop-this.away)*.5}
  capacity(){
    let fire=this.flags.lit?BOILER[this.boiler].make+(this.home('ilse')?10:0):0,free=0;
    for(const b of this.b){if(b.left||!b.near)continue;const d=B[b.type];if(d.make)fire+=d.make;if(d.free)free+=d.free}
    if(this.ending)free+={simmer:60,shared:120,full:240}[this.ending]||0;
    return{fire,free,all:fire+free,tank:this.b.reduce((n,b)=>n+(B[b.type].store&&!b.left&&b.near?B[b.type].store:0),0)};
  }
  /* call everyone into the Great Hall, or send them home. Calling them in turns its heat up, but it is only as warm as the engine can make it */
  gather(on=!this.huddle){this.huddle=on;if(on)for(const b of this.b)if(b.type==='hall'&&!b.left)this.set(b,'warm');this.flow(0)}
  /* the workplaces that shut while everyone is in the Hall */
  hushed(){return this.b.filter(b=>(b.type==='workshop'||b.type==='smelter')&&!b.left&&b.near&&!b.frozen&&b.set!=='off')}
  /* how warm it is where the people of this home are sleeping */
  bedside(b,heat=b=>b.heat){if(!this.huddle)return heat(b);const h=this.b.find(q=>q.type==='hall'&&!q.left);return h?heat(h):0}
  setting(b){
    if(this.huddle){if(B[b.type].home)return'asleep';if(b.type==='workshop'||b.type==='smelter')return'off'}
    return b.set;
  }
  static SHARE={warm:1,banked:.6,off:0,asleep:.12};
  /* add it all up for a given temperature. used by the town itself and by the storm plan */
  plan(T,wind=this.wind){
    const o={homes:0,work:0,wind:0,fixed:this.leak()+this.water(),leak:this.leak(),water:this.water(),list:[]};
    for(const b of this.b){
      const k=(b.type==='hall'&&this.huddle?1.5:1),full=this.needOf(b,T,wind)*k,share=Town.SHARE[this.setting(b)],use=full*share;if(!full)continue;
      const home=!!B[b.type].home,calm=Math.min(use,this.needOf(b,T,0)*k*share);o[home?'homes':'work']+=calm;o.wind+=use-calm;o.list.push({b,full,use,home});
    }
    o.need=o.homes+o.work+o.wind+o.fixed;Object.assign(o,this.capacity());o.spare=o.all-o.need;return o;
  }
  /* homes that could stand empty tonight, with a bed for everyone in the others */
  vacant(){let spare=this.beds-this.pop;const out=new Set();for(const b of this.b.slice().reverse()){const n=B[b.type].home;if(!n||b.left||b.type==='carriage'||n>spare)continue;out.add(b.id);spare-=n}return out}
  /* not enough heat: shut the empty homes, then bank and switch off, and leave one half of the town alone until the other has nothing left to give */
  spread(list,need,cap){
    /* with everyone in the Hall, the empty homes go first, and the Hall is not touched until everything else is off */
    const ord=this.shed==='work'&&!this.huddle?[0,1]:[1,0],rank=q=>q.b.type==='hall'&&this.huddle?1000:ord[q.home?1:0]*100+(q.b.type==='carriage'?50:q.b.type==='coalpit'?40:q.b.type==='glasshouse'?30:q.b.type==='hall'?20:0);
    const L=list.slice().sort((a,b)=>rank(a)-rank(b)),cut=new Set(),bare=this.vacant();for(const q of L)q.share=Town.SHARE[this.setting(q.b)];
    for(const q of L)if(need>cap+.01&&q.share>0&&bare.has(q.b.id)){need-=q.full*q.share;q.share=0;q.empty=true;cut.add(q.b.id)}
    for(const half of [L.filter(q=>rank(q)<100),L.filter(q=>rank(q)>=100&&rank(q)<1000),L.filter(q=>rank(q)>=1000)]){
      if(this.tech.banked)for(const q of half){if(need<=cap+.01)break;if(q.share>.6){need-=q.full*(q.share-.6);q.share=.6;cut.add(q.b.id)}}
      for(const q of half){if(need<=cap+.01)break;if(q.share>0){need-=q.full*q.share;q.share=0;cut.add(q.b.id)}}
    }
    return{need,list:L,cut:[...cut]};
  }
  flow(dt){
    if(this.dirty)this.net();
    const p=this.plan(this.temp),r=this.res,fuel=r.wood*TH.wood+r.coal*TH.coal,fire=Math.min(p.fire,fuel/EMBER);let cap=fire+p.free;
    const draw=Math.max(0,p.need-cap);let tank=0;
    if(draw>0&&this.acc>0){tank=dt?Math.min(draw,this.acc/dt):draw;cap+=tank}
    const {need,list,cut}=this.spread(p.list,p.need,cap);this.cut=cut;
    for(const b of this.b)if(B[b.type].heat&&!b.left){const q=list.find(q=>q.b===b);b.heat=!b.near||b.frozen?0:!q?1:q.share;b.empty=!!q?.empty}
    const want=Math.min(p.fire,Math.max(0,p.need-p.free)),low=!!this.flags.lit&&fire<want-.5,out=low&&fire<4;this.b[0].heat=this.flags.lit&&!out?1:0;
    const spare=fire+p.free-need,charge=p.tank&&spare>0&&this.acc<p.tank&&dt?Math.min(spare*.9,70,(p.tank-this.acc)/dt):0;
    if(dt){this.acc=clamp(this.acc-Math.max(0,tank)*dt+charge*dt-this.acc*.05*dt,0,p.tank)}
    /* free heat first, then burn */
    const burnt=Math.max(0,Math.min(fire,need-tank+charge-p.free));this.fireHeat=Math.max(burnt,4);let left=burnt*dt;
    for(const [k,keep] of this.burn==='coal'?[['coal',KEEP],['wood',0],['coal',0]]:[['wood',0],['coal',0]]){const u=Math.max(0,Math.min(r[k]-keep,left/TH[k]));r[k]-=u;left-=u*TH[k];if(k==='coal')this.stats.coal+=u}
    this.heat={need:p.need,used:need,cap:fire+p.free,fire,free:p.free,spare:fire+p.free-p.need,tank:p.tank,acc:this.acc,charge,draw:tank,homes:p.homes,work:p.work,wind:p.wind,leak:p.leak,water:p.water,load:p.fire?burnt/p.fire:0,want,low,cold:out};
  }

  /* ---- labour ---- */
  speed(){return(.7+.55*this.resolve/100)*(this.hungry>0?.75:1)}
  /* hand the crews out: food first, then fuel, then the rest */
  deal(){
    let left=this.crews;const w=this.b.filter(b=>B[b.type].max&&!b.left&&!b.frozen).sort((a,b)=>FIRST.indexOf(a.type)-FIRST.indexOf(b.type));
    for(const b of this.b)b.on=0;for(const b of w){b.on=Math.min(b.crew,left);left-=b.on}
    this.idle=left;return left;
  }
  jobs(){
    const l=[];for(const b of this.b){if(b.left)l.push({k:'b'+b.id,b,left:b.left,all:b.all,n:B[b.type].n,ord:b.ord??b.id});if(b.up)l.push({k:'u'+b.id,b,left:b.up.left,all:b.up.all,n:b.type==='engine'?BOILER[1].n:B[b.up.to].n,ord:b.up.ord,up:true})}
    const m=Object.keys(this.mains).filter(k=>this.mains[k]<1);if(m.length)l.push({k:'mains',left:m.reduce((n,k)=>n+(1-this.mains[k])*B.main.labour,0),all:m.length*B.main.labour,n:'Heat main',ord:this.mainOrd??0,mains:m});
    for(const b of this.b)if(b.frozen&&(b.dry||!(this.temp<STOP)))l.push({k:'t'+b.id,b,left:b.frozen,all:b.dry?HARM.refill:HARM.thaw,n:`${b.dry?'Refilling':'Thawing'} the ${B[b.type].n.toLowerCase()}`,ord:-1,thaw:true});
    if(this.stores)l.push({k:'stores',left:this.stores.left,all:this.stores.all,n:'Station stores',ord:this.stores.ord});
    if(this.lagJob)l.push({k:'lag',left:this.lagJob.left,all:this.lagJob.all,n:'Lagging the mains',ord:this.lagJob.ord});
    return l.sort((a,b)=>(this.first===b.k)-(this.first===a.k)||a.ord-b.ord);
  }
  work(dt){
    const v=this.speed(),stop=this.temp<STOP,r=this.res;let idle=this.deal();this.make={};this.why={};
    const add=(k,n)=>{this.make[k]=(this.make[k]||0)+n;this.gain(k,n*dt)};
    for(const b of this.b){
      if(b.frozen)this.why[b.id]=b.dry?'Its pipes are empty. Its crew is filling them':stop?'Frozen. It can be thawed after the storm':'Frozen. Its crew is thawing it';
      if(!b.on)continue;const d=B[b.type];let f=b.on*v,why='';
      if(d.inside){const h=b.heat;f*=h>=1?1:h>=.6?.75:0;if(h<1)why=h?'Banked: three quarters speed':b.near?'No heat, so it is closed':'It needs a heat main beside it'}
      if(stop&&(!d.inside||b.type==='coalpit')){
        const k=b.type==='coalpit'?(this.tech.pits?1:0):b.type==='lodge'&&this.home('bram')?.5:b.lee?.5:0;f*=k;if(k<1)why=k?'Sheltered: half speed in the storm':'Too cold to work outside'}
      if(b.wreck)f*=1.25;if(b.type==='glasshouse'&&b.soot){f*=.8;why='Smoke on the glass: a fifth less'}
      if(this.huddle&&!FOODISH.includes(b.type)&&b.type!=='coalpit'&&b.type!=='woodlot')f=0;
      if(d.uses){for(const k in d.uses){const want=d.uses[k]*f*dt;if(want>r[k]&&want>0){f*=r[k]/want;why='Not enough '+GOODS[k].one}}for(const k in d.uses){this.make[k]=(this.make[k]||0)-d.uses[k]*f;this.gain(k,-d.uses[k]*f*dt)}}
      this.why[b.id]=why;b.rate=f/b.on;
      for(const k in d.out)k==='study'?this.think(d.out[k]*f*dt):add(k,d.out[k]*f);
      if(d.out.study)this.make.study=(this.make.study||0)+d.out.study*f;
    }
    /* everyone else builds. With nothing to build they gather wood by hand, and while the engine is short of fuel they all do that first. */
    let hands=idle*v*(stop?.5:1)*dt;this.builders=0;
    if(!this.heat.low)for(const j of this.jobs()){
      if(hands<=0||idle<=0)break;const most=j.all<=1?2:j.all<=2.6?3:4,use=Math.min(idle,most),did=Math.min(use*v*(stop?.5:1)*dt,j.left);idle-=use;hands-=did;this.builders+=use;this.labour(j,did);
    }
    const hand=idle>0&&(r.wood<90||this.heat.low)?idle*HAND(stop)*v:0,least=this.heat.low?SCRAPS(stop):0;if(hand||least)add('wood',hand+least);
    this.free=idle;
  }
  labour(j,n){
    if(j.mains){for(const k of j.mains){if(n<=0)break;const u=Math.min(n/B.main.labour,1-this.mains[k]);this.mains[k]=Math.min(1,this.mains[k]+u);n-=u*B.main.labour;if(this.mains[k]>.999){this.mains[k]=1;this.dirty=true;this.say('main',{at:k})}}return}
    if(j.thaw){const b=j.b;b.frozen-=n;if(b.frozen<=1e-6){const dry=!!b.dry;delete b.frozen;delete b.dry;b.frost=0;this.dirty=true;this.say('thawed',{b,dry})}return}
    if(j.k==='stores'){this.stores.left-=n;if(this.stores.left<=1e-6){this.stores=null;this.flags.stores=true;this.note('The stores reached Station One: metal for the valves, and enough coal for one good fire.');this.say('stores')}return}
    if(j.k==='lag'){this.lagJob.left-=n;if(this.lagJob.left<=1e-6){for(const k of this.lagJob.at)this.lagged[k]=1;this.lagJob=null;this.dirty=true;this.say('lagged')}return}
    const b=j.b;
    if(j.up){b.up.left-=n;if(b.up.left<=1e-6){const {to,old}=b.up;delete b.up;if(b.type==='engine'){this.boiler=old?2:1;this.note('The engine has a second fire. You can hear the difference from the trees.');this.say('boiler')}else{b.type=to;this.note(to==='house'?'A shelter became a proper house, with felt in the walls.':'We have a row of houses now, with three front doors.',true);this.say('built',{b})}this.dirty=true}return}
    b.left-=n;if(b.left<=1e-6){b.left=0;this.dirty=true;this.finish(b)}
  }
  finish(b){
    const d=B[b.type];if(b.type==='shelter'&&!this.flags.shelter){this.flags.shelter=true;this.note('The first shelter is up. Eight beds, and a stovepipe that only smokes a little.')}
    if(b.type==='hall'){this.stage=1;this.note('The Great Hall is finished. It has room for everyone, so tonight everyone is in it.');this.lift+=6}
    if(b.type==='trailhead')this.note('We hung a lamp on the trailhead gate, so people can find their way back.');
    if(b.type==='glasshouse')this.note('First green leaves in the glasshouse. Somebody cried, and then everybody did.',true);
    if(b.type==='spring')this.note('The spring house is running. Free heat, and it smells of eggs.',true);
    if(d.max&&this.idle>0&&!b.crew){const free=Math.max(0,this.crews-this.b.reduce((n,o)=>n+(o.left?0:o.crew),0));b.crew=Math.min(1,free)}
    this.say('built',{b});
  }
  think(n){
    if(!this.idea)return;const q=TECH[this.idea];this.study+=n;
    if(this.study>=q.study&&this.res.rec>=q.rec){this.study-=q.study;this.res.rec-=q.rec;this.tech[this.idea]=1;const id=this.idea;this.idea=null;this.note(`The workshop worked out ${q.n.toLowerCase()}.`,true);this.say('idea',{id})}
    else this.study=Math.min(this.study,q.study);
  }

  /* ---- people ---- */
  live(dt){
    const r=this.res,eat=this.eatRate()*dt;
    if(r.food>=eat){r.food-=eat;this.hungry=Math.max(0,this.hungry-dt*2)}else{r.food=0;this.hungry+=dt;
      if(this.hungry>3&&!(this.flags.relief>this.t-9)){this.flags.relief=this.t;r.food+=this.pop*5;this.hungry=0;this.lift+=3;this.note('Lowgate heard our stores were empty and sent five days of food. We owe them.');this.low=Math.max(this.low,1);this.say('relief')}}
    /* arrivals: there must be warm beds, food in the store and no storm */
    const room=this.warmBeds-this.pop>=4,fed=this.days('food')>2.4,calm=!(this.storm>0);
    this.waiting=!room?'beds':!fed?'food':!calm?'storm':this.resolve<HARM.offer?'mood':'';
    if(!this.waiting&&this.flags.bramDone){
      this.arrive+=dt*(this.keeps.includes('lamp')?1.25:1)*(this.gone?2:1);
      if(this.arrive>=1.7+this.pop/30){const back=this.gone>0;this.arrive=0;this.pop+=4;if(back){this.gone-=4;this.note('Four of the people who left came back up the hill. Nobody asked them why.')}else this.stats.arrived+=4;this.say('arrive',{back})}
    }
    /* when things are bad enough people pack, but only as far as the next town, and they come back */
    if(this.resolve<HARM.stay&&calm&&this.pop-this.away>=16){this.pack+=dt;if(this.pack>=1){this.pack=0;this.pop-=4;this.gone+=4;this.note('Four people packed and went down the valley, to wait for better days. Their beds are still made.');this.say('left')}}else this.pack=Math.max(0,this.pack-dt);
    /* cold homes make people ill: slowly on an ordinary night, quickly in a storm. Half the beds in a house at a time. */
    const half=(this.home('holt')||this.home('tomas'))?2:1,bitter=this.temp<STOP;let fell=0,cured=0;
    for(const b of this.b){
      if(!B[b.type].home||b.left)continue;if(b.empty&&!this.huddle){b.chill=0;continue}b.chill=clamp((b.chill||0)+dt*CHILL(this.bedside(b),bitter),0,9);      // people take the cold with them to the Hall, and it wears off there only if the Hall is warm
      const n=Math.min(B[b.type].home/2,this.pop-this.sick-8);if(b.chill<3||n<1)continue;
      b.chill=0;const need=Math.ceil(n/2),med=r.med>=need;if(med)r.med-=need,cured+=n;fell+=n;if(this.harm){const by=this.harm.by??={};by[b.id]=Math.min(B[b.type].home,(by[b.id]||0)+n)}this.ill.push({n,until:this.t+(med?3:6)/half});
    }
    if(fell){if(this.harm)this.harm.ill=Math.min(this.pop-8,Object.values(this.harm.by).reduce((n,x)=>n+x,0));this.note(`${people(fell)} fell ill from the cold.${cured===fell?' There was medicine for them.':''}`);this.say('ill',{n:fell,med:cured===fell})}
    this.floor=clamp(this.floor+(this.huddle?dt:-dt),0,5);
    /* cold workplaces freeze, but only in a storm, and only if nobody shut them down first */
    const iced=[],dry=[];for(const b of this.b){
      const d=B[b.type];if(!d.max||!d.heat||b.left||!b.near||b.frozen)continue;
      /* one that was shut in a storm has had its pipes emptied, and they have to be filled again before it can work */
      if(this.setting(b)==='off'){if(bitter)b.drained=true}else if(b.drained){delete b.drained;b.frozen=HARM.refill;b.dry=true;b.frost=0;dry.push(b);continue}
      b.frost=clamp((b.frost||0)+(bitter&&b.heat===0&&this.setting(b)!=='off'?dt:-dt*2),0,HARM.freeze);if(b.frost>=HARM.freeze-1e-9){b.frozen=HARM.thaw;b.frost=0;iced.push(b)}}
    if(dry.length)this.say('refill',{l:dry});
    if(iced.length){if(this.harm)this.harm.ice+=iced.length;const x=named(iced);this.note(`${x[0].toUpperCase()+x.slice(1)} froze in the storm.`);this.dirty=true;this.say('froze',{l:iced})}
    const was=this.ill.length;this.ill=this.ill.filter(q=>q.until>this.t);if(this.ill.length<was)this.say('well');
    for(const d of this.due.filter(d=>d.at<=this.t&&!(this.storm>0)&&!this.trip))this.keepWord(d);
    for(const id in this.hurt)if(this.hurt[id]<=this.t){delete this.hurt[id];this.say('healed',{id})}
    /* Resolve drifts towards a sum that the player can read */
    this.lift*=Math.pow(.88,dt);const goal=this.mood().reduce((n,q)=>n+q[1],0);this.resolve+=clamp(goal-this.resolve,-dt*12,dt*5);this.resolve=clamp(this.resolve,0,100);
  }
  /* promises made on the trail come home on their own day */
  keepWord(d){
    this.due=this.due.filter(q=>q!==d);
    if(d.k==='ward'){this.flags.ward='home';this.pop+=3;this.people.holt={at:'home'};this.lift+=6;this.note('Three people came over the lake on their own feet: Dr Holt and both her patients. We kept the pipes warm and they kept their word.');this.say('word',{d})}
    if(d.k==='choir'){this.flags.choir='lowgate';this.lift-=6;this.note('Twelve days went by. Miss Pell walked the four big ones down to Lowgate, and sent a kind letter about it.');this.say('word',{d})}
  }
  /* the wheel at Station One */
  end(how){
    this.ending=how;this.flags.endT=this.t;if(how!=='simmer')this.thawAt=this.t;this.dirty=true;
    this.note(how==='simmer'?'We opened Station One a quarter of the way. We are warm. The valley is as it was.':how==='shared'?'We opened Station One half way. In Lowgate they are standing in the street with their gloves off.':this.flags.lowmoved?'We opened Station One all the way. The river took Lowgate’s empty streets, and nobody was in them.':'We opened Station One all the way. The river has come back for Lowgate.');
    this.say('end',{how});
  }
  /* every reason for the town's mood, with its size */
  mood(){
    const l=[['People keep going',50]],H=this.b.filter(b=>B[b.type].home&&!b.left&&!b.empty&&b.type!=='carriage'),n=H.length||1,cold=H.filter(b=>b.heat===0&&this.setting(b)!=='asleep').length,bank=H.filter(b=>b.heat===.6).length,soot=H.filter(b=>b.soot).length;
    if(H.length&&!cold&&!bank&&!this.huddle)l.push(['Warm homes',10]);if(cold)l.push(['Homes with no heat',-Math.round(40*cold/n)]);if(bank)l.push(['Banked homes',-Math.round(15*bank/n)]);
    if(this.huddle)l.push([this.floor<1?'Huddled in the Great Hall':'Too many nights on the Hall floor',-Math.round(HARM.floor[0]+HARM.floor[1]*this.floor)]);
    if(this.on('glasshouse')&&this.on('lodge'))l.push(['Two kinds of food',6]);if(this.b.some(b=>b.type==='hall'&&!b.left&&b.heat>0))l.push(['A warm Great Hall',5]);if(this.huddle&&!(this.bedside(this.b[1])>0))l.push(['The Great Hall is cold',-40]);
    if(this.flags.pond)l.push(['The skating pond',4]);if(this.flags.choir&&this.flags.choir!=='lowgate')l.push(['Children singing',6]);
    if(soot)l.push(['Smoke over homes',-Math.min(12,soot*4)]);if(this.hungry>0)l.push(['Hunger',-30]);const ill=this.ill.reduce((n,q)=>n+q.n,0);if(ill)l.push(['People ill',-Math.max(1,Math.round(30*ill/this.pop))]);if(this.pop>this.beds+2)l.push(['Not enough beds',-8]);
    if(this.flags.logbook)l.push(this.flags.logbook==='told'?['They know the truth',4]:['Something is being kept quiet',-3]);
    if(this.ending)l.push(['Station One is lit',12]);if(Math.abs(this.lift)>=1)l.push([this.lift>0?'Recent good news':'Recent bad news',Math.round(this.lift)]);
    return l;
  }

  /* ---- the clock ---- */
  step(dt){
    const was=this.storm>0;this.flow(dt);this.work(dt);this.live(dt);this.t+=dt;if(this.dirty)this.net();
    const st=this.storm>0;if(st&&!was){this.harm={ill:0,ice:0,by:{}};this.say('stormIn')}
    if(!st&&was&&this.thaw){this.huddle=false;this.harm=null;this.reopen()}     // spring came in the middle of it
    else if(!st&&was){
      const q=ALL.filter(q=>q.at<this.t).pop(),h=this.harm||{ill:0,ice:0},well=!q.small&&!h.ill&&!h.ice;this.harm=null;if(!q.small)this.stats.storms++;this.huddle=false;const open=this.reopen();if(well)this.lift+=4;
      this.note((q.great?'The Great Front has passed. Four days, and everyone is still here.':q.small?'The cold snap is over. Nobody lost more than some sleep.':'The storm blew itself out in the night.')+(well?' Nothing froze, and nobody fell ill.':''));this.say('stormOut',{q,...h,well,open});
    }
    while(this.goal<GOALS.length&&(GOALS[this.goal].ok(this)||(GOALS[this.goal].skip&&GOALS[this.goal].skip(this)))){this.goal++;this.say('goal')}
  }
  /* run for a while: used by the game loop and by trips */
  run(days){this.debt=(this.debt||0)+days;while(this.debt>=STEP){this.step(STEP);this.debt-=STEP}}
  /* the next thing somebody wants to ask, if any */
  event(){if(this.trip||!this.flags.lit)return null;return EVENTS.find(e=>!this.told[e.id]&&!this.flags[e.id+'Done']&&e.when(this))||null}
  answer(e,k){const c=e.c[k];if(c.cost){if(!this.afford(c.cost))return null;this.pay(c.cost)}this.told[e.id]=1;this.flags[e.id+'Done']=true;const x=c.do(this);if(x)this.note(x);this.dirty=true;return x}

  say(k,o={}){this.now.push({k,...o})}
  hear(){const n=this.now;this.now=[];return n}
  note(x,small){this.log.push({d:this.day,x,...(small?{s:1}:{})});if(this.log.length>160)this.log.splice(this.log.findIndex(q=>q.s)>=0?this.log.findIndex(q=>q.s):0,1)}

  /* ---- orders ---- */
  light(){if(this.flags.lit)return;this.flags.lit=true;this.dirty=true;this.net();this.flow(0);this.note('We lit the engine. Eight people, one fire.');this.say('lit')}
  /* can this stand here? returns {ok,why,...numbers for the preview} */
  spot(type,i,j,skip){
    const d=B[type],n=d.size||1,L=[];for(let x=0;x<n;x++)for(let y=0;y<n;y++)L.push([i+x,j+y]);const out=(ok,why)=>({ok,why,L});
    for(const [a,b] of L){
      if(a<0||b<0||a>=N||b>=N)return out(false,'Too far from the engine');
      if(inList(F.forest,a,b))return out(false,'Trees are in the way');if(inList(F.rocks,a,b))return out(false,'Rock is in the way');
      const o=this.at(a,b);if(o&&o!==skip)return out(false,`${B[o.type].n} is here already`);
      if(b===F.wreck.j&&a>=F.wreck.i&&a<F.wreck.i+F.wreck.w)return out(false,'The wreck is in the way');
      if(type!=='main'){
        if(b===F.rail)return out(false,'Keep the track clear');if(this.mains[key(a,b)]!==undefined)return out(false,'A heat main is here');
        const seam=inList(F.seam,a,b),sp=F.spring[0]===a&&F.spring[1]===b;if(d.where==='seam'&&!seam)return out(false,'It has to stand on the coal seam');if(d.where==='spring'&&!sp)return out(false,'It has to stand on the hot spring');
        if(seam&&d.where!=='seam')return out(false,'Save the coal seam for a coal pit');if(sp&&d.where!=='spring')return out(false,'Save the hot spring for a spring house');
      }else if(this.mains[key(a,b)]!==undefined)return out(false,'There is a main here');else if(inList(F.seam,a,b)||(F.spring[0]===a&&F.spring[1]===b))return out(false,'Leave this lot free');
    }
    if(d.where==='trees'&&!L.some(([a,b])=>D4.some(([x,y])=>inList(F.forest,a+x,b+y))))return out(false,'It has to stand beside the trees');
    return out(true,'');
  }
  /* what a building would be like on this lot */
  preview(type,i,j){
    const d=B[type],p=this.spot(type,i,j);const near=([a,b])=>D4.some(([x,y])=>this.hot.has(key(a+x,b+y))||this.at(a+x,b+y)===this.b[0]);
    p.near=p.L.some(near);p.soon=!p.near&&p.L.some(([a,b])=>D4.some(([x,y])=>this.mains[key(a+x,b+y)]!==undefined));
    const sides=D4.filter(([x,y])=>p.L.some(([a,b])=>{const o=this.at(a+x,b+y);return o&&!p.L.some(q=>q[0]===a+x&&q[1]===b+y)&&!o.left&&o.near&&B[o.type].heat})).length;
    p.snug=d.heat?Math.min(3,sides):0;p.soot=this.sootAt(p.L);p.lee=this.leeAt(p.L);p.old=p.L.some(([a,b])=>inList(F.old,a,b));
    p.wreck=type==='salvage'&&p.L.some(([a,b])=>D4.some(([x,y])=>a+x>=F.wreck.i&&a+x<F.wreck.i+F.wreck.w&&b+y===F.wreck.j));
    p.need=d.heat?d.heat*(1-.06*p.snug):0;return p;
  }
  locked(type){
    const d=B[type];if(d.tech&&!this.tech[d.tech])return`Needs the idea “${TECH[d.tech].n}”`;if(d.stage&&this.stage<d.stage)return'Needs the Great Hall';
    if(d.need&&d.need.pop>this.pop)return`Needs ${d.need.pop} people`;if(d.one&&this.planned(type))return'One is enough';if(type==='row'||type==='house')return'';return'';
  }
  place(type,i,j,ry=0){
    const d=B[type],p=this.spot(type,i,j);if(!p.ok||this.locked(type)||!this.afford(d.cost))return null;this.pay(d.cost);
    const old=p.L.some(([a,b])=>inList(F.old,a,b)),n=d.labour*(old?.75:1),b={id:this.seq++,type,i,j,w:d.size||1,h:d.size||1,ry,left:n,all:n,set:'warm',crew:0,heat:0,chill:0,on:0};this.b.push(b);this.net();this.say('place',{b});return b;
  }
  /* draw a run of main. Only lots that join on to something count. */
  lay(list){
    let n=0;for(const [i,j] of list){if(!this.spot('main',i,j).ok||!this.afford(B.main.cost))continue;if(!this.joins(i,j))continue;this.pay(B.main.cost);this.mains[key(i,j)]=0;n++}
    if(n){this.mainOrd=this.seq++;this.net();this.say('lay')}return n;
  }
  joins(i,j,extra){return D4.some(([x,y])=>{const k=key(i+x,j+y),o=this.at(i+x,j+y);return this.mains[k]!==undefined||(extra&&extra.has(k))||(o&&(o.type==='engine'||o.type==='carriage'))})}
  unlay(i,j){const k=key(i,j);if(this.mains[k]===undefined)return false;delete this.mains[k];if(this.lagged[k]){delete this.lagged[k];this.gain('felt',1)}this.pay(B.main.cost,1);this.net();this.say('lay');return true}
  upgrade(b){
    if(b.up||b.left)return false;
    if(b.type==='engine'){const q=BOILER[1];if(this.boiler||this.stage<1||!this.afford(q.cost))return false;this.pay(q.cost);b.up={to:'boiler',left:q.labour,all:q.labour,ord:this.seq++};this.say('place',{b});return true}
    const to=B[b.type].up;if(!to||!this.tech[B[to].tech]||!this.afford(B[to].upCost))return false;this.pay(B[to].upCost);b.up={to,left:B[to].upLabour,all:B[to].upLabour,ord:this.seq++};this.say('place',{b});return true;
  }
  /* everything comes back, so nobody is punished for changing their mind */
  remove(b){
    if(B[b.type].fixed)return false;if(b.up){const to=b.up.to;this.pay(B[to].upCost,1);delete b.up;return true}
    if(b.type==='hall'&&!b.left||b.frozen&&!b.dry)return false;this.pay(B[b.type].cost,1);this.b.splice(this.b.indexOf(b),1);this.net();this.say('gone',{b});return true;
  }
  crew(b,n){const m=B[b.type].max;if(!m)return;b.crew=clamp(n,0,m);this.deal()}
  set(b,v){if(v==='banked'&&!this.tech.banked)return false;b.set=v;delete b.shut;this.dirty=true;return true}
  /* shut heated workplaces before a storm can freeze them. They open again as they were when it has passed */
  shut(l){for(const b of l){const was=b.set;if(was!=='off'&&this.set(b,'off'))b.shut=was}}
  reopen(){const l=this.b.filter(b=>b.shut);for(const b of l)this.set(b,b.shut==='banked'?'banked':'warm');return l}
  learn(id){const q=TECH[id];if(!q||this.tech[id]||this.stage<q.stage)return false;this.idea=id;return true}
  lagAll(){const at=[...this.hot].filter(k=>!this.lagged[k]);if(!this.tech.lagging||!at.length||this.lagJob)return false;const n=Math.min(at.length,Math.floor(this.res.felt));if(!n)return false;this.pay({felt:n});this.lagJob={at:at.slice(0,n),left:n*.06,all:n*.06,ord:this.seq++};return true}
  sew(){if(!this.tech.coats||this.coats||!this.afford({felt:16})||!this.has('workshop'))return false;this.pay({felt:16});this.coats=true;this.note('Four felt coats, stitched and lined. They stand up by themselves.');this.say('coats');return true}
  stock(){const c=STORES.cost;if(this.stores||this.flags.stores||!this.flags.survey||!this.afford(c))return false;this.pay(c);this.stores={left:STORES.labour,all:STORES.labour,ord:this.seq++};this.say('place');return true}

  /* put people where they are needed. The same button a player can press. */
  share(){
    const c=this.crews,W=this.b.filter(b=>B[b.type].max&&!b.left&&!b.frozen),r=this.res,v=this.speed();for(const b of W)b.crew=0;let left=c;
    const put=(type,n)=>{let done=0;for(const b of W){if(b.type!==type||(B[type].inside&&(!b.near||b.set==='off')))continue;while(done<n&&left>0&&b.crew<B[type].max){b.crew++;done++;left--}}return done};
    const out=(type,k)=>B[type].out[k]*v;
    /* 1: enough food for everyone, a little more when the store is low */
    const f=this.days('food'),eat=this.eatRate()*(f<5?1.35:f<10?1.1:f>18?.7:.95);let make=0;
    /* but when the fire is going out it comes first, unless the food is nearly gone too: then they take turns, and fuel starts */
    if(this.flags.lit&&(this.heat.low||this.days('fuel')<1)){
      const stop=this.temp<STOP,yields=b=>{const d=B[b.type],k=stop?b.type==='coalpit'?(this.tech.pits?1:0):d.inside?1:b.type==='lodge'&&this.home('bram')||b.lee?.5:0:1;return k*(d.inside?!b.near||b.set==='off'?0:b.heat>=1?1:b.heat>=.6?.75:0:1)*v};
      const best=l=>{const q=l.filter(q=>q.b.crew<B[q.b.type].max&&q.n>0).sort((a,b)=>b.n-a.n)[0];if(!q||!left)return 0;q.b.crew++;left--;return q.n};
      const fuel=W.filter(b=>b.type==='coalpit'||b.type==='woodlot').map(b=>({b,n:yields(b)*(b.type==='coalpit'?B.coalpit.out.coal*TH.coal:B.woodlot.out.wood*TH.wood)})),meals=W.filter(b=>B[b.type].out.food).map(b=>({b,n:yields(b)*B[b.type].out.food}));
      let heat=0;const warm=()=>{const n=heat<this.heat.want?best(fuel):0;heat+=n;return n>0},feed=()=>{const n=make<eat-.5?best(meals):0;make+=n;return n>0};
      if(f>=2){while(warm());while(feed());}else for(let go=true;go;){const a=warm(),b=feed();go=a||b}
      /* anyone left gathers wood by hand until there is enough */
      if(heat<this.heat.want){this.deal();return left}
    }
    for(const type of ['glasshouse','lodge'])while(make<eat-.5&&put(type,1))make+=out(type,'food');
    /* 2: enough fuel */
    const burn=Math.max(this.heat.low?this.heat.want:this.fireHeat||0,20),fd=this.days('fuel');let heat=0;const goal=burn*(fd<4?1.4:fd<10?1.05:.5);while(heat<goal&&put('coalpit',1))heat+=out('coalpit','coal')*TH.coal;while(heat<goal&&put('woodlot',1))heat+=out('woodlot','wood')*TH.wood;
    /* 3: hands to build with */
    const jobs=this.jobs().length,keep=jobs?Math.min(left,c<4?1:c<9?2:3):0;left-=keep;
    if(r.wood<60)put('woodlot',1);if(this.idea)put('workshop',1);if(r.scrap<70)put('salvage',1);if(r.metal<80&&r.scrap>24)put('smelter',1);
    if(r.wood<140)put('woodlot',1);if(this.idea)put('workshop',1);if(r.scrap<140)put('salvage',2);if(this.idea)put('workshop',2);if(r.metal<80&&r.scrap>60)put('smelter',1);if(fd<20)put('coalpit',1);if(r.wood<250)put('woodlot',2);
    this.deal();return keep;
  }
}
/* wood that a free crew gathers by hand in a day. In a storm it is far too little to live on. SCRAPS: what a town with an empty bin finds on top of that, however busy it is */
export const HAND=stop=>stop?2:7,SCRAPS=stop=>stop?8:9;
/* how fast a home goes from warm to somebody falling ill, which happens at 3 */
const CHILL=(heat,bitter)=>heat>=1?-1:(bitter?HARM.bitter:HARM.chill)[heat>=.6?1:0];
const SKIP=new Set(['last','grid','hot','now','dirty','heat','make','why','free','idle','builders','cut','fireHeat','waiting']);
export const STORES={cost:{metal:45,coal:40,wood:40},labour:5};
export {GOODS,B,TECH,TECH_ORDER,PEOPLE,GOALS,EVENTS,BOILER,F as FEATURES,N,ALL as ALL_STORMS};

/* What the crews will have finished by the end of the next storm, and when, if nobody changes anything. at: days from now. */
function finishing(s,start,end,stop){
  if(s.heat.low&&start<=0)return[];      // everyone is out looking for wood
  const v=s.speed(),l=s.jobs().map(j=>({...j})),done=[];let t=0,idle=Math.max(0,s.crews-s.b.reduce((n,b)=>n+(b.on||0),0));
  for(let guard=0;guard<99&&l.length&&t<end;guard++){
    const wild=stop&&t>=start,pace=v*(wild?.5:1);let hands=idle,step=(wild||start<=t?end:Math.min(start,end))-t;
    for(const j of l){const use=Math.min(hands,j.all<=1?2:j.all<=2.6?3:4);hands-=use;j.rate=use*pace;if(j.rate)step=Math.min(step,j.left/j.rate)}
    t+=step;for(const j of l)j.left-=j.rate*step;
    for(const j of l.slice())if(j.left<=1e-6){l.splice(l.indexOf(j),1);done.push({...j,at:t});if(j.b?.left&&B[j.b.type].max&&idle>0)idle--}
  }
  return done;
}
/* people who will have come up the track by then: they need hot water, and beds that might have stood empty */
function coming(s,days){
  if(s.waiting||!s.flags.bramDone)return 0;const pace=(s.keeps.includes('lamp')?1.25:1)*(s.gone?2:1);let n=0,t=-s.arrive/pace;
  while(s.warmBeds-s.pop-n>=4&&(t+=(1.7+(s.pop+n)/30)/pace)<=days)n+=4;return n;
}
/* the town as it will stand once those are finished. The real one is not touched */
function built(s,done,more){
  const f=Object.assign(Object.create(Town.prototype),s,{b:s.b.map(b=>({...b})),mains:{...s.mains},lagged:{...s.lagged}});
  for(const j of done){
    const b=j.b&&f.b.find(b=>b.id===j.b.id);if(j.mains)for(const k of j.mains)f.mains[k]=1;else if(j.k==='lag')for(const k of s.lagJob.at)f.lagged[k]=1;
    else if(j.thaw){delete b.frozen;delete b.dry}else if(j.up){if(b.type==='engine')f.boiler=b.up.old?2:1;else b.type=b.up.to;delete b.up}else if(b)b.left=0;
  }
  f.net();f.pop+=more;return f;
}
/* how many of the crews without a job would be building, if the engine had fuel */
const wanted=(s,idle)=>{let n=0;for(const j of s.jobs()){if(n>=idle)break;n+=Math.min(idle-n,j.all<=1?2:j.all<=2.6?3:4)}return n};
/* The wood and coal that will be left after so many days, hour by hour, by the same rules as flow() and work(). extra: more crews at the woodlots */
function burnDown(s,days,towns,extra){
  const v=s.speed(),r={wood:s.res.wood,coal:s.res.coal},idle=Math.max(0,s.crews-s.b.reduce((n,b)=>n+(b.on||0),0)-extra),free=idle-wanted(s,idle),H=1/24;
  const cut=s.b.reduce((n,b)=>n+(b.type==='woodlot'?b.on||0:0),0)+extra,pit=s.make?.coal||0;
  for(let t=0;t<days-1e-6;t+=H){
    const d=Math.min(H,days-t),T=tempAt(s.t+t),stop=T<STOP,q=towns.filter(q=>q.at<=t+1e-9).pop(),p=q.town.plan(T,windAt(s.t+t)),want=Math.min(p.fire,Math.max(0,p.need-p.free)),fuel=r.wood*TH.wood+r.coal*TH.coal,fire=Math.min(p.fire,fuel/EMBER),low=fire<want-.5;
    let left=Math.min(want,fire)*d;for(const [k,keep] of s.burn==='coal'?[['coal',KEEP],['wood',0],['coal',0]]:[['wood',0],['coal',0]]){const u=Math.max(0,Math.min(r[k]-keep,left/TH[k]));r[k]-=u;left-=u*TH[k]}
    r.wood=Math.min(CAP,r.wood+d*((stop?0:cut*B.woodlot.out.wood*v)+(low?idle*HAND(stop)*v+SCRAPS(stop):r.wood<90?free*HAND(stop)*v:0)));r.coal=Math.min(CAP,r.coal+d*(stop&&!s.tech.pits?0:pit));
  }
  return r.wood*TH.wood+r.coal*TH.coal;
}
/* The plan for the next storm: what it will ask for, what the town can give, and what would help.
   It counts whatever will be finished before the storm or during it, because a new building takes heat from the others. */
export function stormPlan(s){
  const q=s.thawAt===null?nextStorm(s.t):null;if(!q)return null;const inDays=q.at-s.t,far=clamp(inDays,0,9),wide=q.great||!q.small?clamp(2+(far-2)*1.35,2,6):2,worst=q.low-(inDays>0?wide:0),left=Math.max(0,q.at+q.len-Math.max(s.t,q.at));
  const T=q.low-SWING,force=q.wind||0,stop=q.low<STOP,comes=Math.max(0,inDays-.25),start=Math.max(0,inDays),jobs=finishing(s,comes,start+left,stop),more=coming(s,comes);
  /* the storm in parts: a new part begins whenever something is finished */
  const parts=[0,...new Set(jobs.map(j=>j.at-start).filter(at=>at>0&&at<left))].map((from,k,l)=>{const town=built(s,jobs.filter(j=>j.at<=start+from+1e-9),more),p=town.plan(T,force);return{town,p,last:(l[k+1]??left)-from}});
  const hard=parts.reduce((a,c)=>c.p.need-c.p.all>a.p.need-a.p.all+.01?c:a),p=hard.p,w=hard.town.plan(worst-SWING,force),short=Math.max(0,p.need-p.all),shortW=Math.max(0,w.need-w.all);
  const acc=s.acc*(inDays>0?Math.pow(.95,inDays):1);
  /* what will be in the store by then, at the rate things come in and go out now */
  const mk=s.make||{},foodHave=clamp(s.res.food+((mk.food||0)-s.eatRate())*comes,0,CAP),towns=start>0?[0,...new Set(jobs.map(j=>j.at).filter(at=>at<start))].map(at=>({at,town:built(s,jobs.filter(j=>j.at<=at+1e-9),more)})):[];
  const food=(s.eatRate()+more*(s.eatRate()/Math.max(1,s.pop-s.away)))*left;
  const PILE=90*TH.wood,v=s.speed(),cutters=s.b.reduce((n,b)=>n+(b.type==='woodlot'?b.on||0:0),0);
  /* if nothing is done: what goes without heat, for how long, and what that does */
  const run=extra=>{
  const fuel=burnDown(s,start,towns,extra),idle=Math.max(0,s.crews-s.b.reduce((n,b)=>n+(b.on||0),0)-extra),byHand=HAND(stop)*v*TH.wood;
  /* fuel that still comes in while it blows. By hand only when the woodpile is low, and by everyone without a job once it is gone */
  const some=(idle-wanted(s,idle))*byHand,all=idle*byHand+SCRAPS(stop)*TH.wood,income=stop?(s.tech.pits?(mk.coal||0)*TH.coal:0):(cutters+extra)*B.woodlot.out.wood*v*TH.wood+(mk.coal||0)*TH.coal;
  const dark={},chill={};let store=fuel,tank=acc,fuelNeed=0,gather=0,dry=0,ember=0;
  for(const {town,p,last} of parts){
    for(let days=last,guard=0;days>1e-6&&guard<20;guard++){
      const low=store<=PILE+1e-6,inn=income+(store<=1e-6?all:low?some:0),full=Math.min(p.fire,Math.max(0,p.need-p.free)),fire=store>1e-6?p.fire:Math.min(p.fire,inn),lack=p.need-fire-p.free,net=Math.min(fire,Math.max(0,p.need-p.free))-inn,cover=lack>.5&&tank>1e-6;
      let d=days;if(net>0&&store>1e-6)d=Math.min(d,(store-(low?0:PILE))/net);if(cover)d=Math.min(d,tank/lack);d=Math.max(d,1e-5);
      const cut=town.spread(p.list.map(q=>({...q})),p.need,cover||lack<=.5?p.need:fire+p.free).list,heat=b=>{const q=cut.find(q=>q.b===b);return q?q.share:b.near&&!b.frozen&&town.setting(b)!=='off'?1:0};
      for(const q of cut)if(B[q.b.type].max&&q.share===0&&town.setting(q.b)!=='off')dark[q.b.id]=(dark[q.b.id]||0)+d;
      for(const b of town.b)if(B[b.type].home&&!b.left){const c=chill[b.id]??={c:b.chill||0,n:0,home:B[b.type].home};c.c=!town.huddle&&cut.find(q=>q.b===b)?.empty?0:Math.max(0,c.c+d*CHILL(town.bedside(b,heat),stop));while(c.c>=3){c.c-=3;c.n++}}
      if(lack>.5&&full-inn>.5&&store<=1e-6)dry+=d;ember=full*EMBER;fuelNeed+=full*d;gather+=inn*d;store=Math.max(0,store-net*d);if(cover)tank=Math.max(0,tank-lack*d);days-=d;
    }
  }
  return{fuel,fuelNeed,gather,dry,dark,chill,lasts:dry<=0&&store>=ember};
  };
  const {fuel,fuelNeed,gather,dry,dark,chill}=run(0);
  /* the fewest more crews at the woodlots that would make the fuel last. 0: more than the town can spare */
  const enoughCutters=(room=s.b.reduce((n,b)=>n+(b.type==='woodlot'&&!b.left?B.woodlot.max-(b.on||0):0),0),busy=s.b.reduce((n,b)=>n+(b.type==='woodlot'||b.type==='coalpit'?b.on||0:0),0))=>{for(let n=1;n<=Math.min(room,s.crews-busy);n++)if(run(n).lasts)return n;return 0};
  const ice=stop?s.b.filter(b=>dark[b.id]>=HARM.freeze-1e-3):[],ill=Math.min(Math.max(0,s.pop+more-s.sick-8),Object.values(chill).reduce((n,c)=>n+Math.min(c.home,c.n*c.home/2),0));
  /* new buildings that will want heat in this storm */
  const end=parts[parts.length-1].town,news=jobs.filter(j=>j.b&&!j.thaw&&j.b.type!=='engine').map(j=>{const b=end.b.find(b=>b.id===j.b.id),now=j.up?s.needOf(j.b,T,force):0;return{b:j.b,type:b.type,at:j.at,during:j.at>comes,need:(end.needOf(b,T,force)-now)*Town.SHARE[end.setting(b)]}}).filter(n=>n.need>.5);
  return{ice,ill,news,more,T,cutters:enoughCutters,q,inDays,worst,wide,left,p,w,short,shortW,total:short*left,totalW:shortW*left,acc,fuelNeed,gather,dry,fuel,food,foodHave,stop,force,on:inDays<=.25,comes,ends:Math.max(1/24,q.at+q.len+.25-s.t)};
}
