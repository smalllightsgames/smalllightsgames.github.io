/* Ties the rules, the pictures, the panels and the sound together. */
import {Town,B,EVENTS,TECH,GOALS,FEATURES as F,START,nextStorm,stormPlan,named,people,word,N} from './sim.js';
import {DAY,PEOPLE,GOODS,BOILER,HARM} from './data.js';
import {SITES,DANGERS} from './sites.js';
import {place as standing,options,searched,depart,advance,assign,wait,recall,settle,leave,drop,pile,margin,draft,sit} from './trip.js';
import {TownView,X,Z,lotAt} from './town.js';
import {UI,goods,many,hrs,clamp,fate,clauses,list,days} from './ui.js';
import {TripUI,homecoming,windCard} from './tripui.js';
import {freshPack} from './pack.js';
import {Sound} from './audio.js';
import {bakeThumbs} from './thumbs.js';
import {$} from './dom.js';

const HURRY=24;                         // how much faster a wait goes by once it is skipped
const SAVE='hearthline.save',SET='hearthline.set',HOUR=2.5;              // seconds for an hour on the trail
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
/* a save that has been cut short or changed by hand should start a new winter, not a broken one */
const whole=s=>!!s&&typeof s==='object'&&['t','pop','resolve','goal','seq'].every(k=>Number.isFinite(s[k]))&&s.t>=0&&s.pop>0&&Array.isArray(s.b)&&s.b[0]?.type==='engine'&&s.b.every(b=>B[b.type]&&Number.isFinite(b.i)&&Number.isFinite(b.j))&&!!s.res&&Object.values(s.res).every(Number.isFinite)&&['mains','sites','flags','tech','people'].every(k=>s[k]&&typeof s[k]==='object');
const cap=x=>x[0].toUpperCase()+x.slice(1);
const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;

class Game{
  constructor(){
    this.canvas=$('#view');this.set={sound:1,music:1,calm:quiet?1:0,sharp:1,...read(SET,{})};this.saved=read(SAVE,null);let s=null;if(!whole(this.saved?.s))this.saved=null;else try{s=new Town(this.saved.s);s.step(0)}catch(e){console.error(e);s=null;this.saved=null}
    this.s=s||new Town();this.fresh=!s;this.speed=[1,2,4].includes(this.saved?.speed)?this.saved.speed:1;this.paused=false;this.mode='title';this.card=null;this.placing=null;this.pack=freshPack(this.s,null);this.size();this.touch=matchMedia('(pointer:coarse)').matches;
    this.sound=new Sound();this.sound.set(this.set);
  }
  /* wide: panels sit beside the picture. flat: a phone held sideways */
  size(){this.flat=innerWidth>=600&&innerHeight<=520;this.wide=innerWidth>=900||this.flat}
  start(){
    const low=(navigator.hardwareConcurrency||8)<=4;
    try{this.town=new TownView(this.canvas,{people:low?22:34,calm:!!this.set.calm})}catch(e){console.error(e);document.body.classList.remove('booting');$('.start').innerHTML='<p>Hearthline draws its town in 3D, and this browser has that switched off. It works in an up-to-date Chrome, Safari, Edge or Firefox.</p>';return}
    this.w=this.town.w;this.w.maxDpr=this.set.sharp?2:1.25;this.w.resize();this.ui=new UI(this);this.tripUI=new TripUI(this.ui);this.ui.tripUI=this.tripUI;document.body.classList.toggle('calm',!!this.set.calm);
    this.home(true);this.town.sync(this.s,true);this.input();this.last=performance.now();this.uiAt=0;this.syncAt=0;this.slow=[];
    addEventListener('resize',()=>{this.size();this.w.resize();if(this.mode==='title')this.home(true);this.ui.draw()});
    addEventListener('visibilitychange',()=>{if(document.hidden)this.save();else this.last=performance.now();this.sound.sleep?.(document.hidden)});addEventListener('pagehide',()=>this.save());
    this.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.save();this.lost=true});this.canvas.addEventListener('webglcontextrestored',()=>location.reload());
    this.title();requestAnimationFrame(t=>this.tick(t));setTimeout(()=>{bakeThumbs(this.town,this.s,this.ui.thumbs);this.ui.draw()},400);
  }
  /* ---- the title ---- */
  title(){
    this.mode='title';document.body.classList.remove('booting');const T=$('#title');T.hidden=false;T.classList.remove('gone');const s=this.s,go=!this.fresh;
    $('.start').innerHTML=go?`<button class="btn" data-act="begin">Carry on: day ${s.day}</button><button class="btn alt" data-act="again">Start a new winter</button>`:`<button class="btn" data-act="begin">Begin</button>`;this.dream=go?null:{from:5.2,t:0};this.ui.draw();
  }
  begin(){
    const T=$('#title');T.classList.add('gone');setTimeout(()=>T.hidden=true,750);this.mode='town';this.sound.play('page');
    if(this.s.trip){this.enter(this.s.trip.phase==='site'||this.s.trip.phase==='dig'&&this.s.trip.inside?'site':'trail',true);return}
    if(this.fresh){this.dream={from:this.dream?.now??5.2,t:0,go:true};this.home();this.show({kind:'intro'})}else this.home();this.ui.draw();
  }
  again(){
    const T=$('.start');if(!this.sureNew&&!this.fresh){this.sureNew=true;T.querySelector('[data-act=again]').textContent='Yes, start again from day 1';return}this.renew();
  }
  renew(){this.sureNew=false;this.s=new Town();this.fresh=true;this.saved=null;try{localStorage.removeItem(SAVE)}catch{}this.pack=freshPack(this.s,null);this.ui.panel=null;this.ui.sure=null;this.ui.goalOpen=null;this.card=null;this.ui.modal('');this.placing=null;this.town.hideGhost();this.town.select(null);this.town.sync(this.s,true);this.mode='title';this.title();this.begin()}
  save(){if(this.fresh&&!this.s.flags.lit)return;write(SAVE,{v:1,s:this.s.data(),speed:this.speed,at:Date.now()});this.savedAt=performance.now()}

  /* ---- the clock ---- */
  get waiting(){return this.paused||!!this.card||!!this.ui.panel||!!this.placing||!this.s.flags.lit}
  tick(now){
    requestAnimationFrame(t=>this.tick(t));let dt=(now-this.last)/1000;this.last=now;if(document.hidden||this.lost)return;this.pace(dt);dt=Math.min(dt,.1);this.step(dt,now);
  }
  /* everything that happens in one frame. Kept apart so it can be driven by a test */
  step(dt,now){
    const s=this.s;
    if(this.mode==='town'&&!this.waiting&&!s.trip&&!this.fading){s.run(dt*this.speed/DAY);this.syncSoon=true}
    else if((this.mode==='trail'||this.mode==='site')&&!this.paused&&!this.card&&!this.fading&&s.trip&&!this.tripUI.load&&!(this.mode==='site'&&this.tripUI.room)){if(this.hurry&&s.trip.phase!=='dig')this.hurry=false;if(advance(s,dt*(this.hurry?HURRY:this.speed)/HOUR))this.moved=true}
    const heard=s.hear();if(heard.length){for(const n of heard)this.react(n);this.syncAt=0;this.uiAt=0;this.ui.seen=null}
    if(this.mode==='town'&&!this.card&&!this.ui.panel&&!this.placing&&!this.fading&&!s.trip){const e=s.event();if(e&&(this.eventWait=(this.eventWait||0)+dt)>.8){this.eventWait=0;this.show({kind:'event',e})}else if(!e)this.warn(now)}
    if((this.mode==='town'||this.mode==='title')&&now>this.syncAt){this.syncAt=now+300;this.town.sync(s)}
    if(now>this.uiAt){this.uiAt=now+(this.mode==='site'||this.mode==='trail'?120:200);this.ui.draw(true);this.sound.mood({s,mode:this.mode,speed:this.speed,wait:this.mode==='town'?this.waiting:this.paused||!!this.card})}
    if(now-(this.savedAt||0)>9000&&this.mode!=='title')this.save();
    this.draw(dt);
  }
  /* two days before a storm that would hurt somebody, say so. Once for each storm */
  warn(now){
    const s=this.s,q=s.thawAt===null&&s.flags.lit?nextStorm(s.t,true):null,k=q&&'warn'+q.at,to=q?q.at-.25-s.t:99;if(!q||to>2||to<.4||s.told[k]||now<(this.warnAt||0))return;this.warnAt=now+700;
    const P=stormPlan(s);if(P.q!==q||!fate(s,P).length)return;s.told[k]=1;this.sound.play('low');this.show({kind:'warn',P});
  }
  hour(){
    const s=this.s,h=((s.t+(s.debt||0)+START)*24)%24,d=this.dream;if(!d)return h;d.t+=.016;if(!d.go){d.now=d.from+Math.sin(d.t*.05)*.2;return d.now}const k=clamp(d.t/3.2);if(k>=1){this.dream=null;return h}return d.from+(h-d.from)*k*k*(3-2*k);
  }
  draw(dt){
    const s=this.s,h=this.hour();
    if(this.mode==='trail'&&this.trail){this.trail.hour=h;this.trail.render(dt,s,!this.paused)}
    else if(this.mode==='site'&&this.site){this.site.hour=h;this.site.render(dt,s);if(now2()-this.labelAt>40||!this.labelAt){this.labelAt=now2();this.tripUI.place()}}
    else{this.look(dt);const sun=Math.floor(h*2);if(sun!==this.sunAt){this.sunAt=sun;this.town.sunMoved()}this.town.frame(dt,{hour:h,speed:this.waiting&&this.mode==='town'?.6:this.speed});this.w.render(dt)}
  }
  /* lower the sharpness if frames come too slowly. Never the other way, so it cannot flicker between the two */
  pace(dt){
    if(dt>.25||this.mode==='title')return;const l=this.slow;l.push(dt);if(l.length<70)return;const a=l.slice().sort((x,y)=>x-y)[35];l.length=0;const steps=[2,1.6,1.3,1],w=this.w,cur=Math.min(devicePixelRatio||1,w.maxDpr);
    if(a>.0265){const n=steps.find(q=>q<cur-.05);if(n){w.maxDpr=n;w.resize()}else if(!w.plain){w.plain=true;w.flakeMul=.5;this.town.max=16}}
  }

  /* ---- what the town tells us ---- */
  react(n){
    const s=this.s,ui=this.ui,say=(x,icon='check',cls='good',o={})=>ui.toast(x,{icon,cls,...o}),at=this.mode,S=(k,o)=>this.sound.play(k,o);
    switch(n.k){
      case'lit':S('light');this.pulse(s.b[0],2.4);say('The engine is lit.','heat','big');break;
      case'lay':S('pipe');break;case'main':S('hiss',{v:.3});{const [i,j]=n.at.split(',').map(Number);this.town.burst(X(i),.3,Z(j),.5,9,.4)}break;
      case'place':S('place');if(n.b)this.town.pop(n.b);break;case'gone':S('undo');break;
      case'built':S('built');this.town.pop(n.b);if(at==='town'){const b=n.b,d=B[b.type],idle=d.max&&!b.crew;say(`${d.n} finished.${idle?' It needs a crew.':''}`,'build','good',idle?{act:'pickb',v:b.id}:{})}break;
      case'boiler':S('light');this.town.pop(s.b[0]);say(`The engine has a second fire: ${BOILER[s.boiler].make-BOILER[0].make} more heat a day.`,'heat','big');break;
      case'arrive':S('arrive');this.town.folk.welcome(4);if(at==='town')say(n.back?'Four of the people who left have come back.':'Four people came up the track to stay.','crew');break;
      case'left':S('low');say('Four people packed and went down the valley. They will be back when things are better.','crew','',{act:'panel',v:'town'});break;
      case'froze':S('hiss');say(`${cap(named(n.l))} froze. ${n.l.length>1?'Each one takes':'It takes'} a crew two days to thaw.`,'flake','',{act:'panel',v:'heat'});break;
      case'refill':S('hiss');say(`${cap(named(n.l))} ${n.l.length>1?'have':'has'} empty pipes. A crew needs half a day to fill ${n.l.length>1?'each one':'them'}.`,'heat','',at==='town'?{act:'panel',v:'crews'}:{});break;
      case'thawed':S('built');this.town.pop(n.b);if(at==='town')say(`The ${B[n.b.type].n.toLowerCase()} ${n.dry?'is working again':'has thawed out'}.`,'heat');break;
      case'idea':S('idea');say(`Worked out: ${TECH[n.id].n.toLowerCase()}.`,'idea','good',at==='town'?{act:'panel',v:'ideas',ms:7000}:{});break;
      case'ill':S('low');say(`${people(n.n)} fell ill from the cold.${n.med?' There was medicine for them.':''}`,'flake','',{act:'panel',v:'heat'});break;case'well':say('The sick are up and about again.','hands');break;case'healed':say(`${PEOPLE[n.id]?.n||'Somebody'} is well again.`,'hands');break;
      case'relief':S('arrive');say('Lowgate sent food. We owe them.','food');break;case'lagged':S('built');say('The mains are lagged, so they leak half as much.','heat');break;case'coats':S('built');say('Four felt coats are ready for the trail.','check');break;
      case'stores':S('whistle');say('The stores have reached Station One.','sled','big');break;case'word':S(n.d.k==='ward'?'arrive':'low');say(s.log[s.log.length-1].x,'hands','',{ms:9000});if(n.d.k==='ward')this.town.folk.welcome(3);break;
      case'stormIn':{const q=nextStorm(s.t);S('storm');say(q.small?'The cold snap is here.':q.great?'The Great Front is here.':'The storm is here.','storm','big',at==='town'?{act:'panel',v:'heat'}:{});break}
      case'stormOut':{S('clear');const h=[n.ill&&`${people(n.ill).toLowerCase()} fell ill`,n.ice&&`${word(n.ice)} workplace${n.ice>1?'s':''} froze`].filter(Boolean);
        say(`${n.q.great?'The Great Front has passed.':n.q.small?'The cold snap is over.':'The storm has blown itself out.'}${n.well?' Nothing froze, and nobody fell ill.':h.length?` ${cap(list(h))}.`:''}`,'check','big good');
        if(n.open?.length&&!n.open.some(b=>b.drained))say(`${cap(named(n.open))} ${n.open.length>1?'are':'is'} open again.`,'heat','good');break}
      case'goal':S('goal');ui.goalOpen=null;ui.freshGoal=GOALS[s.goal]?.id;setTimeout(()=>{ui.freshGoal=null},900);break;
      case'end':S('end');this.town.sunMoved();break;
      /* the trail */
      case'wind':{const m=margin(s);S('storm');if(m.due>-.1)say('The wind has turned, but the gate is in sight.','storm','big');else{this.tripUI.reset();this.show({kind:'wind'})}break}
      case'depart':S('depart');break;case'there':this.enter('site');break;case'pair':S('door');break;
      case'done':this.found(n);break;case'failed':S('low');this.tripUI.note={k:Math.random(),t:'The burner went out',x:`Hall ${n.cold.join(' and hall ')} had frozen again. All three must be warm when it catches.`};this.tripUI.room=null;break;
      case'danger':S(n.id==='wolves'||n.id==='ice'?n.id:'danger');this.tripUI.load=false;break;case'settled':S('step');this.tripUI.note={k:Math.random(),x:n.o.r};break;
      case'leaving':S('depart');this.tripUI.reset();this.enter('trail');break;case'dig':S('storm');this.tripUI.reset();if(!s.trip.inside)this.enter('trail');break;
      case'back':this.back(n.out);break;
    }
  }
  found(n){
    const T=this.tripUI,o=n.o,s=this.s,t=s.trip;T.room=null;T.sure=null;let g='';if(o.gives)g=goods(o.gives,null,1);const rest=n.rest&&Object.keys(n.rest).length?`<br><span class="soft">${goods(n.rest)} would not fit, and waits by the door.</span>`:'';const news=(o.finds||[]).filter(f=>t.finds.includes(f)).map(f=>SITES[f].n);
    T.note={k:Math.random(),t:o.x?SITES[t.site].rooms[n.room]?.n:'',x:(o.x||(o.pile?'Loaded.':''))+(news.length?` <b>On the map: ${news.join(' and ')}.</b>`:''),g:g+rest};T.sel=n.p;
    this.sound.play(o.fire||o.burner||o.hall?'light':o.end?'end':o.joins||o.people?'arrive':o.keep?'goal':o.story||o.set==='logTold'||o.set==='logKept'?'idea':'found');
    if(o.end){T.note.t='The wheel turns';T.note.x=o.end==='simmer'?'A quarter turn, and it stops with a click. Far away, one pipe begins to hum.':o.end==='shared'?'Half way round. The hum goes out along the Line in both directions.':'All the way round, until it will not go any further. The whole hall begins to sing.'}
    this.site?.sync(s);
  }

  /* ---- moving between the town and the trail ---- */
  async enter(mode,now){
    const s=this.s;const go=async()=>{if(!s.trip)return;
      if(mode==='trail'){if(!this.trail){const {TrailScene}=await import('./trailscene.js');this.trail=new TrailScene(this.w)}this.trail.build(s);this.trail.pads={l:0,r:0,t:120,b:190}}
      if(mode==='site'){if(!this.site){const {SiteScene}=await import('./sitescene.js');this.site=new SiteScene(this.w)}this.site.build(s,s.trip.site);this.site.sync(s);this.site.dist=0;this.tripUI.reset()}
      this.mode=mode;this.ui.panel=null;this.ui.draw();if(mode==='site')this.ui.draw()};
    if(now){await go();return}await this.fade(go);
  }
  fade(fn){return this.queue=(this.queue||Promise.resolve()).then(()=>this.dip(fn)).catch(e=>{console.error(e);this.fading=false})}
  async dip(fn){
    this.fading=true;const f=$('#fade')||Object.assign(document.createElement('div'),{id:'fade'});if(!f.isConnected){f.style.cssText='position:fixed;inset:0;background:#0c1740;opacity:0;pointer-events:none;transition:opacity .28s';document.body.append(f);void f.offsetWidth}
    f.style.opacity=1;await new Promise(r=>setTimeout(r,this.quick?0:300));await fn();f.style.opacity=0;this.fading=false;
  }
  async back(out){
    this.sound.play('arrive');this.fade(async()=>{this.mode='town';this.w.cam.clearViewOffset();this.home();this.town.sync(this.s,true);this.pack=freshPack(this.s,null);this.show({kind:'back',out});this.save();this.town.folk.welcome(Math.min(5,4))});
  }

  /* ---- cards ---- */
  show(c){
    this.card=c;const s=this.s,ui=this.ui;if(c.kind==='event')ui.ask(c.e);
    else if(c.kind==='intro')ui.modal(`<div class="ask sign" role="dialog" aria-modal="true" aria-label="Day 1"><h2 style="margin-bottom:10px">The train stopped in the night</h2><p>There is no more track worth the name, and the pipes that used to warm this valley went cold seventy years ago. Behind you: one locomotive and one carriage. In it: eight people, and forty days of winter to come.</p><div class="picks"><button class="btn wide" data-act="introdone">Get out and look</button></div></div>`);
    else if(c.kind==='wind')ui.modal(windCard(s));
    else if(c.kind==='warn'){const P=c.P,h=fate(s,P);ui.modal(`<div class="ask sign" role="dialog" aria-modal="true" aria-label="A storm is coming"><h2 style="margin-bottom:10px">${P.q.great?'The Great Front is coming':'A storm is coming'}</h2><p>It will be here in ${days(P.comes)} and stay for ${days(P.q.len)}. As things stand, ${clauses(h)}.${P.news.length?` That counts ${named(P.news)}, which will be finished ${P.news.every(n=>!n.during)?'before it comes':'by the time it ends'} and need${P.news.length>1?'':'s'} heat too.`:''}</p><p style="margin-top:8px">There is still time to do something about it.</p><div class="picks two"><button class="btn wide" data-act="plan">See what would help</button><button class="btn alt wide" data-act="stayon">Carry on</button></div></div>`)}
    else if(c.kind==='back')ui.modal(homecoming(s,c.out),'home');else if(c.kind==='end')ui.modal(this.ending(),'home');this.ui.draw();
  }
  unshow(){this.card=null;this.ui.modal('');this.eventWait=0;this.ui.draw()}
  ending(){
    const s=this.s,f=s.flags,e=s.ending,T={simmer:'A quarter turn',shared:'Half way',full:'All the way'}[e],moved=f.lowmoved;
    const x=e==='simmer'?'The wheel stands a quarter open. Our pipes are warm, and they will stay warm for as long as somebody keeps the burner fed. Down the valley the snow lies as deep as ever, and the lamps in Lowgate burn small.':e==='shared'?'The wheel stands half way. In Lowgate they came out into the street and took their gloves off. The snow is going, a little each day, and the river keeps to its banks. Nobody is as warm as they could be. Everybody is warm.':moved?'Heat came down the Line as if it had never been away. The river came back for the streets of Lowgate, and found nobody at home. Twenty people watched it from our hill, and one of them played the piano.':'Heat came down the Line as if it had never been away. Here the grass was up in four days. In Lowgate the river came back for its streets, and people watched it from the roofs. They are walking up the hill now with what they can carry. There will be a lot to say.';
    const l=[];if(s.people.wren)l.push(['wren','Wren lit the signal lamp the evening the first train could have come. She says it was only practice.']);if(f.choir&&f.choir!=='lowgate')l.push(['v','The choir sang at the gate, and every voice was there.']);if(s.keeps.includes('clock')&&s.people.ilse)l.push(['ilse','Ilse took the station clock apart and set it going. It is not ten past four any more.']);if(s.people.holt)l.push(['holt','Dr Holt has nobody left to look after, and has started on the dogs.']);if(s.baby)l.push(['v',`${s.baby} has never seen ${e==='simmer'?'a winter this warm':'snow melt'} before. Neither has anybody else.`]);
    const st=s.stats;return`<div class="ask sign" role="dialog" aria-modal="true" aria-label="The end of the winter"><p class="soft num" style="color:var(--red)">Day ${s.day}</p><h2 style="font-size:30px;margin:2px 0 12px">${T}</h2><p>${x}</p>${l.length?`<div class="list" style="margin-top:14px">${l.slice(0,4).map(([k,x],i)=>`<div>${this.ui.face(k,i)}<span>${x}</span></div>`).join('')}</div>`:''}<div class="sums" style="margin:16px 0 0"><div class="sum"><b>${s.pop}</b>people</div><div class="sum"><b>${st.rooms}</b>rooms searched</div><div class="sum"><b>${Math.round(st.km)}</b>km walked</div></div><div class="picks two"><button class="btn wide" data-act="stay">Stay a while</button><button class="btn alt wide" data-act="over">Start a new winter</button></div></div>`;
  }

  /* ---- everything a button can do ---- */
  act(a,v,d){
    const s=this.s,ui=this.ui,T=this.tripUI,S=k=>this.sound.play(k),b=()=>s.b.find(q=>q.id===+v),again=()=>{this.syncAt=0;ui.draw();this.soon()};
    if(a!=='remove'&&a!=='restart')ui.sure=null;if(a!=='leave'&&a!=='turn')T.sure=null;
    switch(a){
      case'begin':this.begin();break;case'again':this.again();break;case'introdone':this.unshow();S('tick');break;
      case'panel':{if(ui.panel===v&&v!=='build'){ui.close();S('tick');this.town.select(null);break}if(v==='trail'&&!this.pack.site)this.pack=freshPack(s,null);if(v==='trail')this.pack.packing=false;this.town.select(null);ui.open(v);S('page');break}
      case'close':ui.close();this.town.select(null);S('tick');break;case'menu':ui.panel==='menu'?ui.close():ui.open('menu');S('page');break;
      case'pause':this.paused=!this.paused;S('tick');ui.draw();break;case'speed':this.setSpeed(this.speed===1?2:this.speed===2?4:1);break;
      case'goal':ui.goalOpen=!(ui.goalOpen??s.goal<9);S('tick');ui.draw();break;
      case'burn':s.burn=v;S('tick');again();break;case'shed':s.shed=v;S('tick');again();break;case'huddle':s.gather();S('door');again();break;
      case'bankwork':for(const q of s.b)if(B[q.type].heat&&!B[q.type].home&&!q.left&&q.set==='warm')s.set(q,'banked');S('hiss');again();break;case'shutice':{const P=stormPlan(s),l=P?P.ice:[];s.shut(l);S('hiss');again();if(l.length)ui.toast(`${cap(named(l))} ${l.length>1?'are':'is'} shut, and can’t freeze.`,{icon:'check',cls:'good'});break}case'leavecold':{const q=b();if(q){s.shut([q]);S('hiss');again();ui.toast(`${cap(named([q]))} will stay unheated until the storm has passed.`,{icon:'check',cls:'good'})}break}case'openwork':{const l=s.reopen();S('door');again();if(l.length)ui.toast(`${cap(named(l))} ${l.length>1?'are':'is'} open again.`,{icon:'heat',cls:'good'});break}
      case'plan':this.unshow();ui.open('heat');S('page');break;case'stayon':this.unshow();S('tick');break;case'unbank':for(const q of s.b)if(q.set==='banked')s.set(q,'warm');S('hiss');again();break;
      case'lag':if(s.lagAll())S('place');again();break;case'sew':s.sew();again();break;case'learn':if(s.learn(v))S('page');again();break;case'stock':s.stock();again();break;
      case'crew':{const q=b();s.crew(q,q.crew+ +d.n);S('step');again();break}case'share':{const k=s.share();S('step');again();ui.toast(k&&(s.heat.low||s.stoke)?`Shared out, with ${many(k,'crew')} left to gather wood.`:k?`Shared out, with ${many(k,'crew')} left to build.`:'Shared out.',{icon:'crew',cls:'good'});break}
      case'first':s.first=v;S('tick');again();break;case'setheat':s.set(b(),d.to);S('hiss');again();break;case'upgrade':if(s.upgrade(b()))S('place');again();break;
      case'remove':{const q=b();if(ui.sure!==q.id){ui.sure=q.id;ui.draw();break}ui.sure=null;const up=!!q.up;s.remove(q);if(!up){ui.close();this.town.select(null)}S('undo');again();break}
      case'pickb':{const q=b();if(q)this.pick(q);break}
      case'place':this.place(v);break;case'putdown':this.putDown();break;case'cancel':this.stopPlacing();S('tick');break;case'done':this.stopPlacing();S('tick');break;case'undo':this.undoMain();break;
      case'option':{const n=+d.to;this.set[v]=n;write(SET,this.set);this.sound.set(this.set);if(v==='sharp'){this.w.maxDpr=n?2:1.25;this.w.resize()}if(v==='calm'){this.w.calm=!!n;document.body.classList.toggle('calm',!!n)}S('tick');ui.draw();break}
      case'restart':if(ui.sure!=='new'){ui.sure='new';ui.draw();break}this.renew();break;
      case'answer':{const e=this.card?.e;if(!e)break;const x=s.answer(e,+v);if(x===null)break;S('page');this.unshow();if(x)ui.toast(x,{icon:'diary',ms:6000});if(e.id==='bram'||e.id==='tomas')this.town.folk.welcome(4);if(e.id==='lowmove'&&s.flags.lowmoved){for(let k=0;k<4;k++)this.town.folk.welcome(5)}again();break}
      case'welcome':{S('door');const end=s.ending&&!s.flags.seenEnd;if(end){s.flags.seenEnd=1;this.show({kind:'end'})}else this.unshow();this.save();break}
      case'stay':this.unshow();S('door');break;case'over':this.renew();break;
      /* packing */
      case'site':{const was=this.pack;this.pack=was.site===v?{...was,packing:false}:freshPack(s,v);S('tick');ui.draw();$('.body',ui.el.sheet)?.scrollTo?.({top:0,behavior:'smooth'});break}
      case'packing':this.pack=freshPack(s,this.pack.site,{packing:true});S('page');ui.draw();ui.el.sheet.querySelector('.body').scrollTop=0;break;case'unpack':this.pack.packing=false;S('tick');ui.draw();break;
      case'route':this.pack.route=+v;S('tick');ui.draw();break;
      case'who':{const P=this.pack.party,i=P.indexOf(v);if(i>=0){P.splice(i,1);P.push('v')}else{const k=P.indexOf('v');if(k>=0)P[k]=v}P.sort((x,y)=>(x==='v')-(y==='v'));S('tick');ui.draw();break}
      case'kit':{const K=this.pack.kit,i=K.indexOf(v);if(i>=0)K.splice(i,1);else if(K.length<3)K.push(v);else ui.toast('Three kits is all they can manage. Leave one behind first.',{icon:'weight'});S('tick');ui.draw();break}
      case'coal':this.pack.coal=Math.max(0,this.pack.coal+ +d.n);S('step');ui.draw();break;
      case'setoff':if(depart(s,this.pack)){ui.panel=null;this.save();T.reset();this.enter('trail')}else ui.draw();break;
      /* out there */
      case'room':this.goRoom(v);break;case'unroom':T.room=null;S('tick');ui.draw();break;case'pair':{const p=+v;if(s.trip.pairs[p].left>0){recall(s,p);this.site.sync(s)}T.sel=p;S('tick');ui.draw();break}
      case'choose':if(assign(s,T.sel,T.room,+v)){T.room=null;T.note=null;const o=1-T.sel;if(!(s.trip.pairs[o].left>0))T.sel=o;s.trip.pairs.forEach(q=>{delete q.wait})}ui.draw();break;
      case'pickup':if(assign(s,T.sel,'pile',0)){T.note=null;if(!(s.trip.pairs[1-T.sel].left>0))T.sel=1-T.sel}ui.draw();break;case'wait':{const p=s.trip.pairs.findIndex(q=>!(q.left>0));if(p>=0)wait(s,p);T.note=null;S('tick');ui.draw();break}
      case'cargo':T.load=!T.load;S('tick');ui.draw();break;case'drop':drop(s,v,10);S('undo');ui.draw();break;
      case'leave':{const busy=s.trip.pairs.some(q=>q.left>0);if((busy||margin(s).due<-.02&&!s.trip.free||!s.trip.did.length&&!s.trip.free)&&T.sure!=='leave'){T.sure='leave';ui.draw();break}leave(s);break}
      case'push':this.unshow();if(s.trip&&s.trip.phase!=='home')leave(s);else S('step');break;case'sit':if(this.card)this.unshow();if(!sit(s))ui.draw();break;case'skip':if(s.trip?.phase==='dig'){this.hurry=true;this.paused=false;S('tick')}ui.draw();break;
      case'turn':if(T.sure!=='turn'){T.sure='turn';ui.draw();break}leave(s);break;case'settle':settle(s,+v);ui.draw();break;
    }
  }
  /* keep what was just done, a second or so from now */
  soon(){this.savedAt=Math.min(this.savedAt||0,performance.now()-7800)}
  setSpeed(n){this.speed=n;this.paused=false;this.sound.play('tick');this.ui.draw()}
  goRoom(k){const T=this.tripUI,s=this.s;if(this.mode!=='site'||s.trip?.phase!=='site')return;const q=s.trip.pairs;if(q[0].left>0&&q[1].left>0)T.sel=0;else if(q[T.sel].left>0)T.sel=1-T.sel;T.room=T.room===k?null:k;T.load=false;this.sound.play('tick');this.ui.draw();const l=$('.low',T.el);if(l)l.scrollTop=0}

  /* ---- choosing and building ---- */
  spotOf(b){return[X(b.i+((b.w||1)-1)/2),b.type==='engine'?.6:.4,Z(b.j+((b.h||1)-1)/2)]}
  pick(b){this.ui.open('thing',b.id);this.town.select(b);this.glide(this.spotOf(b));this.sound.play('tick')}
  tap(px,py){
    const s=this.s;if(this.mode==='site'){const k=this.site?.pick(px,py);if(k)this.goRoom(k);else if(this.tripUI.room){this.tripUI.room=null;this.ui.draw()}return}
    if(this.mode!=='town'||this.card)return;const p=this.w.pick(px,py);if(!p)return;const [i,j]=lotAt(p.x,p.z);
    if(this.placing){this.aim(i,j,true);return}
    /* buildings are tall, so look a little below the finger too */
    const under=(x,y)=>{const q=this.w.pick(x,y);if(!q)return null;const [a,c]=lotAt(q.x,q.z);return s.at(a,c)};const b=under(px,py+9)||under(px,py)||under(px,py+20);
    if(b){if(b.type==='engine'&&!s.flags.lit){s.light();this.syncAt=0;this.fresh=false;this.save();return}if(this.ui.panel==='thing'&&+this.ui.v===b.id){this.ui.close();this.town.select(null);return}this.pick(b);return}
    if(this.ui.panel){this.ui.close();this.town.select(null);return}
    const has=(l)=>l.some(q=>q[0]===i&&q[1]===j),tip=(x,icon)=>this.ui.toast(x,{icon});
    if(j===F.wreck.j&&i>=F.wreck.i&&i<F.wreck.i+F.wreck.w)tip('The rest of the train. A salvage yard beside it finds a quarter more scrap.','scrap');else if(has(F.seam)&&!s.at(i,j))tip('A coal seam. A coal pit can stand here once there is a Great Hall.','coal');else if(F.spring[0]===i&&F.spring[1]===j)tip('A hot spring. A spring house here gives heat and burns nothing.','heat');
    else if(has(F.old)&&!s.at(i,j))tip('Old footings. Anything built on them goes up faster.','build');else if(s.mains[i+','+j]!==undefined)tip(s.mains[i+','+j]<1?'This length of main is still being laid.':s.hot.has(i+','+j)?'A heat main. Anything beside it is warm.':'This main does not reach the engine.','heat');else if(has(F.forest))tip('Pines. A woodlot can stand beside them.','wood');
  }
  place(type){
    const s=this.s;if(s.locked(type))return;if(type!=='main'&&!s.afford(B[type].cost)){this.ui.toast('There is not enough in the stores for that yet.',{icon:'wood'});this.sound.play('low');return}
    this.placing={type,laid:[],p:null};this.ui.panel=null;this.town.select(null);this.sound.play('page');this.marks();this.canvas.classList.add('set');if(this.view().d<this.fit(9))this.glide([-1.5,0,0],this.fit(11));this.ui.draw();
  }
  /* show where it could go: yellow where it would be warm */
  marks(){
    const s=this.s,q=this.placing,l=[];if(!q)return;const t=q.type,d=B[t];
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){if(t==='main'){if(s.spot('main',i,j).ok&&s.joins(i,j))l.push([i,j,'#ffce6b',.75]);continue}const p=s.preview(t,i,j);if(!p.ok)continue;const warm=p.near||p.soon;l.push([i,j,d.heat||d.touch?(warm?'#ffce6b':'#ffffff'):d.where?'#ffce6b':'#ffffff',d.heat||d.touch?(warm?.8:.28):d.where||p.wreck?.8:.4])}
    this.town.mark(l);
  }
  aim(i,j,tap){
    const s=this.s,q=this.placing;if(!q)return;if(q.type==='main'){if(tap)this.drawMain(i,j,true);return}
    const w=B[q.type].size||1;if(w>1){i=clamp(i,0,N-w);j=clamp(j,0,N-w)}if(i<0||j<0||i>=N||j>=N)return;const same=q.i===i&&q.j===j;if(tap&&same&&q.p?.ok&&(q.shown||!this.touch)){this.putDown();return}
    if(!same||tap){q.i=i;q.j=j;q.p=s.preview(q.type,i,j);q.shown=tap;this.town.showGhost(q.type,i,j,q.p,s);if(tap)this.sound.play('step');this.ui.draw();if(tap&&!this.touch&&q.p.ok)this.putDown()}
  }
  putDown(){
    const s=this.s,q=this.placing;if(!q||!q.p?.ok)return;const b=s.place(q.type,q.i,q.j);if(!b)return;this.stopPlacing();this.soon();if(!s.jobs().length||s.crews-s.b.reduce((n,o)=>n+(o.on||0),0)<=0)this.ui.toast('Every crew is busy, so nobody is free to build it. Free one in Crews.',{icon:'crew',act:'panel',v:'crews',ms:7000});this.syncAt=0;
  }
  stopPlacing(){if(!this.placing)return;this.soon();this.placing=null;this.town.hideGhost();this.canvas.classList.remove('set');this.syncAt=0;this.ui.draw()}
  /* drawing a run of pipe */
  drawMain(i,j,tap){
    const s=this.s,q=this.placing,k=i+','+j;if(i<0||j<0||i>=N||j>=N)return;q.say='';
    if(s.mains[k]!==undefined){if(tap){s.unlay(i,j);q.laid=q.laid.filter(x=>x!==k);this.sound.play('undo');this.afterMain()}return}
    const p=s.spot('main',i,j);if(!p.ok){if(tap){q.say=p.why+'.';this.ui.draw()}return}if(!s.joins(i,j)){if(tap){q.say='It has to join on to the engine or another main.';this.ui.draw()}return}
    if(!s.afford(B.main.cost)){q.say='Not enough wood or scrap for more.';this.ui.draw();return}
    if(s.lay([[i,j]])){q.laid.push(k);this.town.burst(X(i),.25,Z(j),.5,7,0);this.afterMain()}
  }
  undoMain(){const q=this.placing,k=q?.laid.pop();if(!k)return;const [i,j]=k.split(',').map(Number);this.s.unlay(i,j);this.sound.play('undo');this.afterMain()}
  afterMain(){this.town.sync(this.s);this.syncAt=performance.now()+300;this.marks();this.ui.draw()}

  /* ---- the camera ---- */
  view(){return this.goalView||(this.goalView={...this.w.view})}
  fit(wide){const tan=Math.tan(this.w.cam.fov*Math.PI/360),a=this.w.w/this.w.h;return clamp(wide/(2*tan*a),15,62)}
  home(snap){
    const tall=this.w.w<this.w.h,s=this.s,xs=s.b.filter(b=>b.type!=='woodlot').flatMap(b=>[X(b.i),X(b.i+(b.w||1)-1)]),zs=s.b.flatMap(b=>[Z(b.j),Z(b.j+(b.h||1)-1)]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),wide=tall?clamp((x1-x0)*.72+4,9.5,14.5):clamp((x1-x0)*1.3+13,22,34);
    const v=this.goalView={x:(x0+x1)/2-(tall?0:this.mode==='title'?0:1.6),z:(z0+z1)/2+(tall?.4:.6),d:this.fit(wide),yaw:-.52,pitch:tall?.84:.74};if(this.flat)v.d=clamp(Math.max(v.d,((z1-z0)*.7+8)/(2*Math.tan(this.w.cam.fov*Math.PI/360))),15,62);if(snap)Object.assign(this.w.view,v);
  }
  glide([x,,z],d){const v=this.view();v.x=x;v.z=z;if(d)v.d=d}
  look(dt){
    const w=this.w,v=w.view,g=this.view(),k=1-Math.exp(-dt*(this.held?30:7)),E=this.ui.el;g.x=clamp(g.x,-12,12);g.z=clamp(g.z,-12,12);g.d=clamp(g.d,13,64);g.pitch=clamp(g.pitch,.42,1.25);
    const K=this.keysDown;if(K?.size){const sp=g.d*.55*dt,s=Math.sin(v.yaw),c=Math.cos(v.yaw),fx=(K.has('arrowright')||K.has('d')&&false?1:0)-(K.has('arrowleft')?1:0),fz=(K.has('arrowdown')?1:0)-(K.has('arrowup')?1:0);g.x+=(fx*c+fz*s)*sp;g.z+=(-fx*s+fz*c)*sp;if(K.has('q'))g.yaw-=dt*1.4;if(K.has('e'))g.yaw+=dt*1.4;if(K.has('+')||K.has('='))g.d*=1-dt*1.2;if(K.has('-'))g.d*=1+dt*1.2}
    if(this.fling&&!this.held){g.x+=this.fling.x*dt;g.z+=this.fling.z*dt;const f=Math.exp(-dt*5);this.fling.x*=f;this.fling.z*=f;if(Math.hypot(this.fling.x,this.fling.z)<.05)this.fling=null}
    for(const n of ['x','z','d','yaw','pitch'])v[n]+=(g[n]-v[n])*k;
    /* keep the middle of the town in the part of the screen that is free */
    let l=0,r=0,t=0,b=0;if(this.mode==='town'){if(this.wide){if(this.ui.panel||this.placing)r=16+((E.sheet.hidden?E.bar.offsetWidth:E.sheet.offsetWidth)||404);else if(this.flat)t=34}else if(!E.sheet.hidden){t=126;b=innerHeight-E.sheet.getBoundingClientRect().top}else if(this.placing){t=120;b=170}else{t=110;b=150}}
    const P=this.padNow=this.padNow||{l:0,r:0,t:0,b:0};P.r+=(r-P.r)*k;P.t+=(t-P.t)*k;P.b+=(b-P.b)*k;const c=w.cam;c.aspect=w.w/w.h;c.setViewOffset(w.w,w.h,(P.r-P.l)/2,(P.b-P.t)/2,w.w,w.h);
    const swing=this.mode==='title'&&!w.calm?Math.sin(w.t*.07)*.16:0;v.yaw+=swing;w.place();v.yaw-=swing;this.swing=swing;w.haze=Math.max(0,v.d-27);
  }
  pulse(b,r=1.3){const [x,,z]=this.spotOf(b);this.town.pop(b);this.town.burst(x,.4,z,r,60,.7)}
  input(){
    const c=this.canvas,P=new Map();let start=null,pinch=null;this.keysDown=new Set();
    const at=e=>[e.clientX,e.clientY],ground=(x,y)=>{this.w.place();return this.w.pick(x,y)},inTown=()=>this.mode==='town'&&!this.card;
    c.addEventListener('pointerdown',e=>{
      this.sound.wake();c.setPointerCapture?.(e.pointerId);P.set(e.pointerId,at(e));this.fling=null;if(P.size===1){const [x,y]=at(e);start={x,y,t:performance.now(),moved:false,turn:e.button===2||e.button===1,mouse:e.pointerType==='mouse'};if(inTown()){start.grab=ground(x,y);this.held=true;if(this.placing?.type==='main'&&!start.turn){start.main=true}}}
      else if(P.size===2){start&&(start.moved=true,start.main=false);const [a,b]=[...P.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),a:Math.atan2(b[1]-a[1],b[0]-a[0]),mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2,v:{...this.view()}};if(inTown())pinch.grab=ground(pinch.mx,pinch.my)}});
    c.addEventListener('pointermove',e=>{
      const [x,y]=at(e);if(!P.has(e.pointerId)){if(e.pointerType==='mouse'&&inTown())this.hover(x,y);return}const was=P.get(e.pointerId);P.set(e.pointerId,[x,y]);if(!start)return;
      if(P.size===2&&pinch){if(!inTown())return;const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),g=this.view();g.d=clamp(pinch.v.d*pinch.d/Math.max(20,d),13,64);let t=Math.atan2(b[1]-a[1],b[0]-a[0])-pinch.a;t=Math.atan2(Math.sin(t),Math.cos(t));g.yaw=pinch.v.yaw+t;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,s=Math.sin(g.yaw),q=Math.cos(g.yaw),u=g.d*2*Math.tan(this.w.cam.fov*Math.PI/360)/this.w.h,dx=(pinch.mx-mx)*u,dz=(pinch.my-my)*u*1.35;g.x=pinch.v.x+dx*q+dz*s;g.z=pinch.v.z-dx*s+dz*q;return}
      if(!start.moved&&Math.hypot(x-start.x,y-start.y)<(start.mouse?5:9))return;if(!start.moved){start.moved=true;c.classList.add('drag');if(start.main){const p=ground(start.x,start.y);if(p){const [i,j]=lotAt(p.x,p.z);this.drawMain(i,j)}}}
      if(!inTown())return;const g=this.view();
      if(start.main){const p=ground(x,y);if(p){const [i,j]=lotAt(p.x,p.z);const l=start.lot;if(!l||l[0]!==i||l[1]!==j){if(l)this.between(l,[i,j]);start.lot=[i,j];this.drawMain(i,j)}}return}
      if(start.turn){g.yaw-=(x-was[0])*.006;g.pitch+=(y-was[1])*.004;return}
      const p=ground(x,y);if(p&&start.grab){const dx=start.grab.x-p.x,dz=start.grab.z-p.z;g.x=this.w.view.x+dx;g.z=this.w.view.z+dz;this.w.view.x=g.x;this.w.view.z=g.z;const n=performance.now(),q=Math.max(8,n-(start.last||n-16))/1000;start.last=n;start.v=start.v?{x:start.v.x*.6+dx/q*.4,z:start.v.z*.6+dz/q*.4}:{x:0,z:0}}});
    const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size===0&&start){c.classList.remove('drag');this.held=false;if(!start.moved&&e.type==='pointerup'&&!start.turn)this.tap(start.x,start.y);else if(start.v&&!start.main&&performance.now()-start.last<60&&!this.w.calm){const m=Math.hypot(start.v.x,start.v.z),k=Math.min(1,22/(m||1));this.fling={x:start.v.x*k,z:start.v.z*k}}start=null}if(P.size<2)pinch=null};
    c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('wheel',e=>{e.preventDefault();if(!inTown())return;const g=this.view(),p=ground(e.clientX,e.clientY),k=Math.exp(clamp(e.deltaY,-120,120)*(e.ctrlKey?.01:.0016)),d=clamp(g.d*k,13,64),r=1-d/g.d;if(p){g.x+=(p.x-g.x)*r;g.z+=(p.z-g.z)*r}g.d=d},{passive:false});
    addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase(),btn=document.activeElement?.closest?.('button,a,[role=button]');this.sound.wake();
      if((k==='enter'||k===' ')&&document.activeElement?.matches?.('[role=button]:not(button)')){e.preventDefault();const t=document.activeElement;this.act(t.dataset.act,t.dataset.v,t.dataset);return}
      if(this.mode==='title')return;if(k==='escape'){if(this.placing)this.stopPlacing();else if(this.ui.panel){this.ui.close();this.town.select(null)}else if(this.tripUI.room){this.tripUI.room=null;this.ui.draw()}return}
      if(this.card){if(k==='tab')this.trap(e);return}if(k===' '&&!btn){e.preventDefault();this.act('pause')}else if(k==='1')this.setSpeed(1);else if(k==='2')this.setSpeed(2);else if(k==='3')this.setSpeed(4);
      else if(this.mode==='town'&&{b:1,c:1,i:1,t:1,d:1}[k]&&!this.placing)this.act('panel',{b:'build',c:'crews',i:'ideas',t:'trail',d:'diary'}[k]);else if(['arrowup','arrowdown','arrowleft','arrowright','q','e','+','=','-'].includes(k)){if(!btn||!k.startsWith('arrow')){this.keysDown.add(k)}}});
    addEventListener('keyup',e=>this.keysDown.delete(e.key.toLowerCase()));addEventListener('blur',()=>this.keysDown.clear());
  }
  trap(e){const l=[...this.ui.el.modal.querySelectorAll('button:not(:disabled)')];if(!l.length)return;const i=l.indexOf(document.activeElement);e.preventDefault();l[(i+(e.shiftKey?-1:1)+l.length)%l.length].focus()}
  /* lots that a quick finger skipped over */
  between(a,b){let [i,j]=a;let n=0;while((i!==b[0]||j!==b[1])&&n++<30){const dx=b[0]-i,dy=b[1]-j;if(Math.abs(dx)>=Math.abs(dy))i+=Math.sign(dx);else j+=Math.sign(dy);if(i!==b[0]||j!==b[1])this.drawMain(i,j)}}
  hover(x,y){const p=this.w.pick(x,y);if(!p)return;const [i,j]=lotAt(p.x,p.z);if(this.placing){if(this.placing.type!=='main')this.aim(i,j);else this.town.select(null,clamp(i,0,N-1),clamp(j,0,N-1));return}this.canvas.classList.toggle('on',!!this.s.at(i,j))}
}
const now2=()=>performance.now();
const game=new Game(),test=/[?&]test/.test(location.search);if(test)window.game=game;
/* keep a copy on the device once the game is up, so that it opens without a connection */
if(!test&&'serviceWorker'in navigator&&location.protocol==='https:')addEventListener('load',()=>setTimeout(()=>navigator.serviceWorker.register('sw.js').catch(()=>{}),4000));
document.fonts?.ready.then(()=>game.start(),()=>game.start());
