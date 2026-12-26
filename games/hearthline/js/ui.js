/* Everything on top of the picture while you are in town: the dial, the panels, the messages and the cards. */
import {GOODS,CAP,TH,BUILDINGS as B,BOILER,BUILD_ORDER,TECH,TECH_ORDER,PEOPLE,GOALS,STOP,HARM} from './data.js';
import {HAND,stormPlan,nextStorm,named,people,N,STORES,FEATURES as F} from './sim.js';
import {SITES,SITE_ORDER,KEEPS} from './sites.js';
import {place as standing,finished,why as tripWhy,travellers} from './trip.js';
import {ic,face} from './icons.js';
import {$,morph} from './dom.js';
import {trailSheet} from './pack.js';

export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),r0=n=>Math.round(n),pct=n=>`${clamp(n*100,0,100).toFixed(1)}%`,esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
export const many=(n,a,b=a+'s')=>`${n} ${n===1?a:b}`;
/* 5.25 -> "5 h 15" */
export const hrs=h=>{let m=Math.round(Math.abs(h)*12)*5;const s=h<-.04?'−':'';if(m<60)return`${s}${m} min`;const k=m/60|0;m%=60;return`${s}${k} h${m?` ${String(m).padStart(2,'0')}`:''}`};
export const goods=(o,have,plus)=>`<span class="goods">${Object.keys(o).filter(k=>o[k]).map(k=>`<span${have&&(have[k]||0)<o[k]?' class="no"':''}>${ic(k)}${plus&&o[k]>0?'+':''}${Math.round(o[k]*10)/10}<span class="sr"> ${GOODS[k].one}</span></span>`).join('')}</span>`;
const clock=h=>{const m=Math.floor(h*60/15)*15;return`${String(m/60|0).padStart(2,'0')}:${String(m%60).padStart(2,'0')}`},deg=t=>`${t<0?'−':''}${Math.abs(Math.round(t))}°`;
const list=l=>l.length<2?l[0]||'':l.slice(0,-1).join(', ')+' and '+l[l.length-1];
const days=n=>n>=20?'20+ days':n>=3?`${Math.round(n)} days`:n>=1?`${Math.round(n*10)/10} days`:`${Math.max(0,Math.round(n*24))} hours`;
const cap=x=>x[0].toUpperCase()+x.slice(1);
/* what the next storm would do if nothing changed, in words. Nothing at all is good news */
export const clauses=l=>l.length<2?l[0]||'':`${l.slice(0,-1).join(', ')}, and ${l[l.length-1]}`;
export const fate=(s,P)=>[P.ice.length&&`${named(P.ice)} would freeze`,P.ill&&`${people(P.ill).toLowerCase()} would fall ill from the cold`,P.dry>.05&&'the fuel would run out',P.starve&&'the food would run out'].filter(Boolean);

/* what huddling closes, and what that costs afterwards. any: no storm yet, so say when it would matter */
const shuts=(s,stop,any)=>{const l=s.hushed();return l.length?` ${cap(named(l))} ${l.length>1?'shut':'shuts'} too${stop||any?`, and${stop?'':' after a storm'} a crew needs half a day to refill ${l.length>1?'the pipes of each one':'its pipes'}${stop?' afterwards':''}`:''}.`:''};
const quieted=s=>{const l=s.hushed();return l.length?`, and ${named(l)} ${l.length>1?'are':'is'} shut.${s.temp<STOP?` A crew will need half a day to refill ${l.length>1?'the pipes of each one':'its pipes'}.`:''}`:'.'};
/* what the storm would ask for with everyone in the Hall */
const huddled=(s,P)=>{const L=P.p.list,hall=s.b.find(b=>b.type==='hall'&&!b.left),t=Object.assign(Object.create(Object.getPrototypeOf(s)),s,{b:s.b.map(b=>L.find(q=>q.b.id===b.id)?.b||b).map(b=>b.id===hall.id?{...b,set:'warm'}:b),huddle:true});return t.plan(P.T,P.force).need};

export class UI{
  constructor(g){
    this.g=g;this.panel=null;this.toasts=[];this.el={top:$('#top'),goal:$('#goal'),sheet:$('#sheet'),tabs:$('#tabs'),bar:$('#bar'),toasts:$('#toasts'),modal:$('#modal'),trip:$('#trip'),marks:$('#marks')};this.thumbs={};this.goalOpen=null;
    document.addEventListener('click',e=>{const a=e.target.closest?.('[data-act]');if(!a||a.disabled||a.getAttribute('aria-disabled')==='true')return;e.preventDefault();g.sound?.wake();g.act(a.dataset.act,a.dataset.v,a.dataset)});
    for(const n of ['pointerdown','pointerup','pointermove','wheel','touchmove'])$('#ui').addEventListener(n,e=>{if(e.target!==$('#ui'))e.stopPropagation()},{passive:true});
  }
  get s(){return this.g.s}
  face(id,k){return face(id,k)}
  open(p,v){const same=this.panel===p&&this.v===v;this.panel=p;this.v=v;this.sure=null;if(!same){this.el.sheet._h=null;this.el.sheet.innerHTML='';this.el.sheet.style.animation='none';void this.el.sheet.offsetWidth;this.el.sheet.style.animation=''}this.draw()}
  close(){if(!this.panel)return;const was=this.panel;this.panel=null;this.v=null;this.sure=null;this.draw();const t=this.el.tabs.querySelector(`[data-v="${was}"]`);if(t&&document.activeElement===document.body)t.focus({preventScroll:true})}

  /* ---- all of it, whenever something may have changed ---- */
  /* The plan for the next storm runs the whole town ahead, so it is worked out once for each change, and about once a second while time passes */
  look(s){
    const now=performance.now(),k=[s.thawAt,nextStorm(s.t)?.at,s.storm>0].join();
    if(!this.seen||this.seen.s!==s||this.seen.k!==k||s.t!==this.seen.t&&now-this.seen.now>900)this.seen={s,k,t:s.t,now,P:stormPlan(s)};
    return this.seen.P;
  }
  /* tick: nothing was touched, only time has passed */
  draw(tick){
    if(tick!==true)this.seen=null;const g=this.g,s=this.s,town=g.mode==='town',E=this.el,placing=!!g.placing;
    document.body.classList.toggle('with-sheet',!!this.panel);
    E.top.hidden=!town;E.tabs.hidden=!town||placing;E.goal.hidden=!town||placing||!!this.panel&&(!g.wide||g.flat)||!!g.card;E.bar.hidden=!town||!placing;E.sheet.hidden=!town||!this.panel||placing;E.trip.hidden=!(g.mode==='trail'||g.mode==='site');
    if(town){
      this.top(s);if(!placing){this.tabs(s);this.goals(s)}else this.placing(s);
      if(!E.sheet.hidden){const h=this[this.panel]?.(s);if(h===undefined||h===null){this.close();return}E.sheet.classList.toggle('tall',this.panel==='trail');morph(E.sheet,h)}
    }
    g.tripUI?.draw();this.ring();if(E.toasts.firstChild)this.clear();
  }
  sheet(title,body,foot='',cls=''){return`<header><h2>${title}</h2><button class="x" data-act="close" aria-label="Close">${ic('close')}</button></header><div class="body ${cls}">${body}</div>${foot?`<div class="foot">${foot}</div>`:''}`}

  /* ---- the top ---- */
  dial(s,big){
    const h=s.heat,cap=h.cap,lit=s.flags.lit,k=!lit?0:cap?clamp(h.need/cap,0,1.24):1.24,a=-125+k/1.25*250,arc=(a0,a1,r)=>{const P=a=>{const t=(a-90)*Math.PI/180;return`${(44+Math.cos(t)*r).toFixed(1)} ${(44+Math.sin(t)*r).toFixed(1)}`};return`M${P(a0)}A${r} ${r} 0 ${a1-a0>180?1:0} 1 ${P(a1)}`},short=lit&&h.need>cap+.5;
    let ticks='';for(let i=0;i<=10;i++){const t=(-125+i*25-90)*Math.PI/180,l=i%2?31.5:29.5;ticks+=`<path d="M${(44+Math.cos(t)*34).toFixed(1)} ${(44+Math.sin(t)*34).toFixed(1)}L${(44+Math.cos(t)*l).toFixed(1)} ${(44+Math.sin(t)*l).toFixed(1)}"/>`}
    const tank=h.tank?`<path d="${arc(136,136+88*clamp(h.acc/h.tank,.02,1),39.2)}" stroke="#ffce6b" stroke-width="3.6" fill="none"/>`:'';
    return`<button class="dial${short?' short':''}" data-act="panel" data-v="heat" aria-label="Heat: the town needs ${r0(h.need)}, the engine can make ${r0(cap)}. Open the heat panel"><svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="43" fill="#1d2f55"/><circle class="rim" cx="44" cy="44" r="40" fill="#f3e7c9" stroke="${short?'#c2402c':'#c98d35'}" stroke-width="4"/>${tank}<path d="${arc(-125,75,34)}" stroke="#2f7a73" stroke-width="4" fill="none"/><path d="${arc(75,125,34)}" stroke="#c2402c" stroke-width="5.5" fill="none"/><g stroke="#1d2f55" stroke-width="1.5">${ticks}</g><g class="needle" style="transform:rotate(${a.toFixed(1)}deg)"><path d="M42.3 47 44 15l1.7 32z" fill="#c2402c"/></g><circle cx="44" cy="44" r="4.6" fill="#1d2f55"/><text x="44" y="65" text-anchor="middle" font-size="${lit?17:14}" fill="${short?'#b5311d':'#1d2f55'}">${lit?r0(h.need):'Cold'}</text><text x="44" y="75.5" text-anchor="middle" font-size="9.5" fill="#51607f">${lit?`of ${r0(cap)}`:''}</text></svg></button>`;
  }
  top(s){
    const g=this.g,h=s.heat,low={food:s.days('food')<2,wood:s.flags.lit&&s.days('fuel')<1.5,coal:s.flags.lit&&s.days('fuel')<1.5&&s.res.coal>0},seen=s.flags.goods=s.flags.goods||{};
    for(const k in GOODS)if(s.res[k]>=1)seen[k]=1;for(const k of ['food','wood'])seen[k]=1;
    const st=Object.keys(GOODS).filter(k=>seen[k]).map(k=>`<span data-k="${k}" class="${low[k]?'few':''}">${ic(k)}${Math.floor(s.res[k])}<span class="sr"> ${GOODS[k].one}</span></span>`).join('');
    const T=s.temp,wait=g.paused||this.panel||g.placing;
    let chips='';const q=s.thawAt===null?nextStorm(s.t):null,near=q&&q.at-s.t<(s.flags.eddaStays?7:s.home('edda')?6:5);
    if(near&&s.flags.lit){const P=this.look(s),bad=fate(s,P).length>0,on=P.on;chips+=`<button class="chip ${bad?'hot':'ok'}" data-act="panel" data-v="heat">${ic(on?'storm':'flake')}${on?(q.small?'Cold snap':q.great?'The Great Front':'Storm')+`, ${days(P.ends)} left`:`${q.small?'Cold snap':q.great?'Great Front':'Storm'} in ${days(P.comes)}`}</button>`}
    morph(this.el.top,this.dial(s)+
      `<button class="plate" data-act="panel" data-v="town" aria-label="Day ${s.day}, ${clock(s.hour)}, ${deg(T)}. ${s.pop} people. Open the town summary"><b>Day ${s.day}</b><small><span>${clock(s.hour)}</span><span>${deg(T)}</span></small></button>
       <div class="keys"><button class="key${g.paused?' on':''}" data-act="pause" aria-label="${g.paused?'Carry on':'Pause'}">${ic(g.paused?'play':'pause')}</button><button class="key" data-act="speed" aria-label="Speed ${g.speed} times. Change speed">${g.speed}×</button><button class="key" data-act="menu" aria-label="Settings">${ic('more')}</button></div>
       ${chips?`<div class="chips">${chips}</div>`:''}<button class="stores" data-act="panel" data-v="stores" aria-label="Stores">${st}</button>`);
  }
  tabs(s){
    const hint=this.hintTab(s),idle=s.flags.lit&&s.has('lodge')?Math.max(0,s.crews-s.b.reduce((n,b)=>n+(b.on||0),0)-s.builders):0,think=s.has('workshop')&&!s.idea&&TECH_ORDER.some(id=>!s.tech[id]&&TECH[id].stage<=s.stage),go=s.has('trailhead')&&SITE_ORDER.some(id=>s.sites[id].seen&&!s.sites[id].visits)&&!tripWhy(s,'signal');
    const T=[['build','Build',''],['crews','Crews',idle>0?idle:''],['ideas','Ideas',think?'!':''],['trail','Trail',go?'!':''],['diary','Diary','']];
    morph(this.el.tabs,T.map(([k,n,d])=>`<button class="tab${this.panel===k?' on':''}${hint===k&&this.panel!==k?' hint':''}" data-act="panel" data-v="${k}" data-k="${k}" ${this.panel===k?'aria-current="true"':''}>${ic(k==='crews'?'crew':k==='ideas'?'idea':k)}${n}${d?`<span class="dot">${d}</span>`:''}</button>`).join(''));
  }
  /* the tab that the next goal needs */
  hintTab(s){const id=GOALS[s.goal]?.id;if(this.panel||this.g.placing)return'';return id==='main'?(s.planned('shelter')?'':'build'):id==='shelter'?(s.planned('shelter')?'':'build'):id==='trail'?(s.planned('trailhead')?'':'build'):id==='work'?(s.has('lodge')&&s.has('woodlot')?'crews':s.planned('lodge')&&s.planned('woodlot')?'':'build'):id==='signal'&&!tripWhy(s,'signal')?'trail':id==='shop'?(s.has('workshop')?(!(s.on('workshop')>0)?'crews':s.idea?'':'ideas'):s.planned('workshop')?'':'build'):''}
  goals(s){
    const q=GOALS[s.goal];if(!q){morph(this.el.goal,s.ending?'':'');return}const open=this.goalOpen??s.goal<9;
    morph(this.el.goal,`<button class="goal sign${open?' open':''}${this.freshGoal===q.id?' fresh':''}" data-act="goal" data-k="g${q.id}" aria-expanded="${open}"><h3>${q.t}</h3>${open?`<p>${q.now?.(s)||q.how}</p>`:''}${ic('next','arrow')}</button>`);
  }
  /* a ring round the thing to tap first */
  ring(){
    const g=this.g,s=this.s;if(g.mode!=='town'||s.flags.lit||this.panel||g.card){if(this.ringOn){this.ringOn=false;this.el.marks.innerHTML=''}return}
    if(!this.ringOn){this.ringOn=true;this.el.marks.innerHTML='<div class="ring"></div>'}const p=g.town.w.toScreen(...g.spotOf(s.b[0]));this.el.marks.firstChild.style.cssText=`left:${p[0]}px;top:${p[1]}px`;
  }

  /* ---- short messages ---- */
  /* they keep clear of whatever is at the top of the screen, however tall it has grown */
  clear(){
    const e=this.el.toasts;e.style.top='';const a=e.getBoundingClientRect(),w=Math.min(420,a.width),x=getComputedStyle(e).alignItems==='center'?a.left+(a.width-w)/2:a.left;let y=a.top;
    for(const q of document.querySelectorAll('#top>*,.tt>*')){const r=q.getBoundingClientRect();if(r.width&&r.left<x+w&&r.right>x&&r.bottom+8>y&&r.top<y+50)y=r.bottom+8}
    if(y>a.top)e.style.top=y+'px';
  }
  toast(x,o={}){
    const t=document.createElement(o.act?'button':'div');t.className=`toast sign ${o.cls||''}`;t.innerHTML=`${ic(o.icon||'check')}<span>${x}</span>`;if(o.act){t.dataset.act=o.act;if(o.v)t.dataset.v=o.v}t.addEventListener('click',()=>gone(t));if(!this.el.toasts.firstChild)this.el.toasts.append(t),this.clear();
    const gone=q=>{if(q.classList.contains('gone'))return;q.classList.add('gone');setTimeout(()=>q.remove(),260)};this.el.toasts.append(t);const l=[...this.el.toasts.children].filter(q=>!q.classList.contains('gone'));if(l.length>3)gone(l[0]);setTimeout(()=>gone(t),o.ms||(3200+x.length*45));
  }

  /* ---- heat, fuel and the next storm ---- */
  heat(s){
    const h=s.heat,P=s.plan(s.temp),cap=h.cap,top=Math.max(cap,h.need,1)*1.04,short=h.need-cap,fuel=s.res.wood*TH.wood+s.res.coal*TH.coal;if(!s.flags.lit)return this.sheet('Heat',`<p class="says">The engine is cold. Tap the locomotive to light it.</p>`);
    const w=n=>`style="width:${(n/top*100).toFixed(1)}%"`,fl=s.days('fuel'),down=s.b.filter(b=>s.cut?.includes(b.id));
    let x=`<h3>Now, at ${deg(s.temp)}</h3><div class="bars"><div class="bar"><span>Needs</span><div class="meter"><i class="homes" ${w(P.homes)}></i><i class="work" ${w(P.work)}></i><i class="leak" ${w(P.leak)}></i><i class="water" ${w(P.water)}></i>${P.wind>.5?`<i class="gale" ${w(P.wind)}></i>`:''}</div><b class="${short>.5?'bad':''}">${r0(h.need)}</b></div><div class="bar"><span>Can make</span><div class="meter"><i class="fill" ${w(cap)}></i>${short>.5?`<i class="lack" ${w(short)}></i>`:''}</div><b>${r0(cap)}</b></div></div>
      <div class="key-list"><span><i class="homes"></i>Homes <b>${r0(P.homes)}</b></span><span><i class="work"></i>Work <b>${r0(P.work)}</b></span><span><i class="leak"></i>Pipe leaks <b>${r0(P.leak)}</b></span><span><i class="water"></i>Hot water <b>${r0(P.water)}</b></span>${P.wind>.5?`<span><i class="gale"></i>Wind <b>${r0(P.wind)}</b></span>`:''}</div>`;
    if(h.low)x+=`<p class="says bad">${h.cold?'There is nothing left to burn.':`The fuel is almost gone, so the engine makes only ${r0(h.fire)} heat a day.`} ${s.free>0?`${many(s.free,'free crew')} ${s.free===1?'is':'are'} gathering wood by hand. More hands would bring more heat.`:'Free some crews, and they will gather wood by hand.'}</p>`;
    else if(short>.5)x+=`<p class="says bad">${h.draw>.5?`The accumulator is making up the difference, and has ${r0(s.acc)} left.`:`The engine is ${r0(short)} short.${down.length?` Turned down: ${list([...new Set(down.map(b=>B[b.type].n.toLowerCase()))])}.`:''}`}</p>`;
    if(h.tank)x+=`<div class="bar" style="margin:8px 0"><span>Tank</span><div class="meter"><i style="width:${pct(s.acc/h.tank)};background:#e0a52f"></i></div><b>${r0(s.acc)}</b></div>`;
    x+=`<h3>Fuel for ${days(fl)}</h3><p class="soft">${r0(s.res.wood)} wood and ${r0(s.res.coal)} coal, burning ${r0(s.fireHeat)} heat a day.</p>${s.flags.goods?.coal?`<div class="row"><div><h4>Burn first</h4></div><div class="seg" role="group" aria-label="Burn first">${[['wood','Wood'],['coal','Coal']].map(([k,n])=>`<button data-act="burn" data-v="${k}" class="${s.burn===k?'on':''}" aria-pressed="${s.burn===k}">${n}</button>`).join('')}</div></div>`:''}
      <div class="row"><div><h4>If it runs short, turn down</h4><p>In a storm cold workplaces freeze, and people in cold homes fall ill.</p></div><div class="seg" role="group" aria-label="Turn down first">${[['work','Work'],['homes','Homes']].map(([k,n])=>`<button data-act="shed" data-v="${k}" class="${s.shed===k?'on':''}" aria-pressed="${s.shed===k}">${n}</button>`).join('')}</div></div>`;
    return this.sheet('Heat',this.storm(s)+x);
  }
  storm(s){
    const P=this.look(s);if(!P)return s.thawAt!==null?`<p class="says good">The winter is over. The wind from the south smells of mud, which nobody minds.</p>`:'';const q=P.q,far=P.inDays>9;if(far)return`<p class="says">The sky is clear for ${days(P.comes)} at least.</p>`;
    const top=Math.max(P.w.need,P.p.all,1)*1.04,w=n=>`style="width:${(n/top*100).toFixed(1)}%"`,make=P.on&&s.heat.low?s.heat.cap:P.p.all,lack=Math.max(0,P.p.need-make),row=(n,k)=>`<div class="bar"><span>${n}</span><div class="meter"><i class="homes" ${w(k.homes)}></i><i class="work" ${w(k.work)}></i><i class="leak" ${w(k.leak)}></i><i class="water" ${w(k.water)}></i>${k.wind>.5?`<i class="gale" ${w(k.wind)}></i>`:''}</div><b class="${k.need>make+.5?'bad':''}">${r0(k.need)}</b></div>`;
    const ok=(c,a,b)=>`<div class="row"><div><h4>${a}</h4><p class="${c?'good':'bad'}">${b}</p></div>${ic(c?'check':'flake',c?'good':'bad')}</div>`,name=q.small?'A cold snap':q.great?'The Great Front':'A storm';
    let x=`<h3>${P.on?P.ends<.06?`${name}, nearly over`:`${name}: ${days(P.ends)} to go`:`${name} in ${days(P.comes)}`}</h3><p class="soft">${P.on?`It will stay near ${deg(q.low)}.`:`It lasts ${days(q.len)}. The coldest night will be near ${deg(q.low)}, and at worst ${deg(P.worst)}.`} ${P.stop?'Most outdoor work stops until it has passed, and building goes at half speed.':'People can still work outside in this one.'}</p>
      <div class="bars" style="margin-top:10px">${row(P.on?'Needs':'Likely',P.p)}${P.on?'':row('At worst',P.w)}<div class="bar"><span>Can make</span><div class="meter"><i class="fill" ${w(make)}></i></div><b>${r0(make)}</b></div></div>${P.p.wind>.5?`<div class="key-list"><span><i class="gale"></i>The wind takes <b>${r0(P.p.wind)}</b></span></div>`:''}`;
    if(P.news.length)x+=`<p class="says">${P.news.map(n=>`${cap(named([{type:n.type}]))} will be finished ${n.during?'during the storm':'before the storm'} and will take ${r0(n.need)} heat a day.`).join(' ')} That is counted here.</p>`;if(P.more)x+=`<p class="soft" style="margin-top:8px">It also counts ${P.more} more people, who should be here by then.</p>`;
    const cover=lack*P.left<=P.acc+1,dry=P.dry>.05,fits=lack<=.5;x+=fits&&dry?ok(false,'Heat','The engine is big enough, but only while there is fuel.'):fits?ok(!P.ill,'Heat',P.ill?'The engine can keep up, but some people sleep where the heat is turned down.':'The engine can keep up.'):ok(cover&&!dry&&!P.ill,'Heat',cover?`${r0(lack)} short each day, and the accumulator will cover it${dry?' while there is fuel':''}.`:`${r0(lack)} short each day${P.acc>1?`, and the accumulator holds ${r0(P.acc)}`:''}. The town will turn things down.`);
    const enough=P.dry<=.05;x+=ok(enough,'Fuel',enough?`${P.on?`${r0(P.fuel)} heat in the store`:`There will be about ${r0(P.fuel)} heat in the store`}, and it will use ${r0(P.fuelNeed)}.${P.fuel<P.fuelNeed?` Free crews will gather about ${r0(P.gather)} more.`:''}`:`It will use ${r0(P.fuelNeed)} heat. ${P.on?'You have':'At this rate there will be about'} ${r0(P.fuel)}, so about ${P.less??=P.wood()} more wood would cover it.`);
    x+=ok(!P.starve,'Food',P.foodHave>=P.food?`${P.on?`${r0(P.foodHave)} in the store`:`There will be about ${r0(P.foodHave)} in the store`}, and people will eat ${r0(P.food)}.`:`People will eat ${r0(P.food)}, and ${P.on?'you have':'at this rate there will be about'} ${r0(P.foodHave)}.`);
    const hurt=fate(s,P);if(hurt.length)x+=`<p class="says bad">${P.on?'If nothing changes':'As things stand'}, ${clauses(hurt)}.${P.ice.length?' A frozen workplace takes a crew two days to thaw.':''}</p>`;else if(lack>.5)x+='<p class="says good">Nothing would freeze, and nobody would fall ill.</p>';
    const H=this.helps(s,P);if(H.length)x+=`<h3>What would help</h3>${H.map(o=>`<div class="row"><div><h4>${o.t}</h4><p>${o.s}</p></div>${o.act?`<button class="btn alt small" data-act="${o.act}" data-v="${o.v||''}">${o.b}</button>`:''}</div>`).join('')}`;
    return x;
  }
  /* sums done for you: what each thing would save in this storm */
  helps(s,P){
    const l=[],on=P.on||P.inDays<.5,L=P.p.list,shut=s.b.filter(b=>b.shut);
    const dry=P.dry>.05,huddle=()=>{const n=huddled(s,P);return{t:'Huddle in the Great Hall',s:`Saves about ${r0(P.p.need-n)} heat a day${dry?', so the fuel goes further':''}. The Hall has to stay warm, or people fall ill there too.${shuts(s,P.stop)} One night does little harm, but every night on the floor wears people down more.${on?'':' You can call them in when the storm is half a day away.'}`,...(on?{act:'huddle',b:'Huddle'}:{})}};
    if(dry){
      const less=P.less??=P.wood(),one=B.woodlot.out.wood*s.speed(),by=`Each cuts about ${r0(one)} wood a day.`,lots=s.b.filter(b=>b.type==='woodlot'&&!b.left),room=lots.reduce((n,b)=>n+B.woodlot.max-(b.on||0),0),n=P.on&&P.stop||!room?0:P.crew??=P.cutters();
      if(P.on&&P.stop)l.push({t:'Free crews to gather wood',s:`Each free crew brings in about ${r0(HAND(true)*s.speed())} wood a day, which is ${r0(HAND(true)*s.speed()*TH.wood)} heat. Take them off work that has stopped. Building waits until there is fuel to spare.`,act:'panel',v:'crews',b:'Crews'});
      else if(!lots.length)l.push({t:'A woodlot',s:`You need ${less} more wood. One crew there cuts about ${r0(one)} a day.`,act:'panel',v:'build',b:'Build'});
      else if(!room)l.push({t:'Another woodlot',s:`The ones you have are full. ${by}`,act:'panel',v:'build',b:'Build'});
      else l.push({t:n?`${n} more ${n===1?'crew':'crews'} on wood`:'Put every crew you can on wood',s:n?`At the woodlots now, ${n===1?'it':'they'} would make the fuel last. ${by}`:`It may not be enough to last, but every crew helps. ${by}`,act:'panel',v:'crews',b:'Crews'});
      if(!s.huddle&&s.has('hall'))l.push(huddle());
    }
    if(P.ice.length)l.push({t:`Shut ${named(P.ice)}`,s:`Empty pipes can’t freeze, but a crew needs half a day to fill ${P.ice.length>1?'each one':'them'} again. Thawing takes two days. ${on?'':'They do no work while they are shut, so leave it until the last few hours. '}${P.ice.length>1?'They open':'It opens'} after the storm.`,act:'shutice',b:'Shut'});
    if(P.short>.5)for(const n of P.news)if(!B[n.type].home&&!B[n.type].max)l.push({t:`Leave ${named([n])} unheated`,s:`Saves ${r0(n.need)} heat a day. The building goes on, and it warms up after the storm.`,act:'leavecold',v:n.b.id,b:'Leave it'});
    if(shut.length&&!P.on)l.push({t:`Open ${named(shut)} for now`,s:'Shut for the storm. They open by themselves when it has passed.',act:'openwork',b:'Open'});
    if(s.huddle)l.push({t:'Everyone is in the Great Hall',s:s.bedside(s.b[1])>=1?`Homes are asleep${quieted(s)}`:'The Hall is not warm enough, so people will fall ill there as they would at home.',act:'huddle',b:'Send them home'});
    else if(s.has('hall')&&P.short>.5&&!dry)l.push(huddle());
    /* the town banks things by itself when heat runs short, so doing it by hand only helps to save fuel */
    if(dry){
      const w=L.filter(q=>!q.home&&q.b.set==='warm'),save=w.reduce((n,q)=>n+q.full*.4,0);if(s.tech.banked&&save>1&&!s.huddle)l.push({t:'Bank the workplaces',s:`Saves up to ${r0(save)} heat a day. They work at three quarters speed.`,act:'bankwork',b:'Bank'});
    }else if(P.short>.5){      // these cost wood or hands, so they wait until the fuel is safe
      if(!s.boiler&&s.stage>0&&!s.b[0].up)l.push({t:'A second fire for the engine',s:`${BOILER[1].make-BOILER[0].make} more heat a day, for good.`,act:'pickb',v:s.b[0].id,b:'Look'});
      if(!s.planned('auxiliary')&&s.stage>0)l.push({t:'An auxiliary boiler',s:'40 more heat a day.',act:'panel',v:'build',b:'Build'});
      if(!s.planned('spring')&&s.stage>0)l.push({t:'A spring house',s:'40 more heat a day, and it burns nothing.',act:'panel',v:'build',b:'Build'});
      if(P.p.wind>4){let best=0;for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(s.spot('windbreak',i,j).ok)best=Math.max(best,s.shields(i,j,P.q).save);if(best>2)l.push({t:'A windbreak',s:`The wind takes ${r0(P.p.wind)} heat a day. One in the right place would save ${r0(best)}.`,act:'place',v:'windbreak',b:'Build'})}
      if(s.tech.storage&&!s.planned('accumulator'))l.push({t:'An accumulator',s:'Saves up spare heat before the storm.',act:'panel',v:'build',b:'Build'});
    }
    const bare=[...s.hot].filter(k=>!s.lagged[k]).length;if(P.short>.5&&!dry&&s.tech.lagging&&bare&&!s.lagJob)l.push({t:'Lag the mains',s:`Saves ${r0(bare*.4)} a day. Uses ${Math.min(bare,Math.floor(s.res.felt))} felt.`,act:'lag',b:'Lag them'});
    if(s.b.some(b=>b.set==='banked')&&P.short<=.5&&P.p.spare>8)l.push({t:'Some buildings are banked',s:'There is heat to spare now.',act:'unbank',b:'Warm all'});
    return l;
  }

  /* ---- the town at a glance ---- */
  town(s){
    const m=s.mood(),goal=clamp(m.reduce((n,q)=>n+q[1],0),0,100),why={beds:`New people need four warm beds free. There ${s.warmBeds-s.pop===1?'is':'are'} ${Math.max(0,s.warmBeds-s.pop)}.`,food:'New people come when there is food for two or three days.',storm:'Nobody travels in a storm.',mood:`Nobody new stays while Resolve is under ${HARM.offer}.`}[s.waiting];
    const sick=s.ill.reduce((n,q)=>n+q.n,0),hurt=Object.keys(s.hurt).filter(id=>s.hurt[id]>s.t);
    return this.sheet('Our town',`<div class="sums" style="margin-top:0"><div class="sum"><b>${s.pop}</b>people</div><div class="sum ${s.pop>s.warmBeds?'bad':''}"><b>${s.warmBeds}</b>warm beds</div><div class="sum"><b>${s.crews}</b>${s.crews===1?'crew':'crews'} of four</div></div>
      <p class="says ${why||!s.flags.bramDone?'':'good'}">${s.thaw>0&&!why?'People are coming up the road again.':why||(s.flags.bramDone?'There is room, so more people are on their way.':'Somebody will see the smoke before long.')}</p>
      ${sick?`<div class="row"><div><h4>${many(sick,'person','people')} ill</h4><p>Better in ${days(Math.max(...s.ill.map(q=>q.until))-s.t)}.</p></div></div>`:''}${hurt.map(id=>`<div class="row">${face(id)}<div><h4>${PEOPLE[id].n} is resting</h4><p>Better in ${days(s.hurt[id]-s.t)}.</p></div></div>`).join('')}
      <h3>Resolve: ${r0(s.resolve)} of 100</h3><div class="meter thin marks"><i class="${s.resolve<HARM.offer?'homes':'teal'}" style="width:${s.resolve}%"></i><b style="left:${HARM.stay}%"></b><b style="left:${HARM.offer}%"></b></div>${s.resolve<HARM.stay?`<p class="says bad" style="margin-top:9px">People are packing. Four leave each day until Resolve is over ${HARM.stay}.</p>`:s.resolve<HARM.offer?`<p class="says bad" style="margin-top:9px">Nobody offers to go far, and nobody new stays, until Resolve is over ${HARM.offer}.</p>`:''}${s.gone>0?`<p class="says" style="margin-top:9px">${people(s.gone)} went down the valley to wait for better days. They come back when there are warm beds and Resolve is over ${HARM.offer}.</p>`:''}<p class="soft" style="margin:7px 0 4px">When people are in good heart they work faster. ${s.resolve>=HARM.offer?`Under ${HARM.offer} nobody goes far, and under ${HARM.stay} people leave. `:''}${Math.abs(goal-s.resolve)<2?'It is steady.':goal>s.resolve?`It is rising towards ${r0(goal)}.`:`It is falling towards ${r0(goal)}.`}</p>
      ${m.slice(1).map(([n,v])=>`<div class="row" style="min-height:0;padding:6px 0"><div><h4>${n}</h4></div><b class="num ${v<0?'bad':'good'}">${v>0?'+':'−'}${Math.abs(v)}</b></div>`).join('')}
      ${this.folkList(s)}`);
  }
  folkList(s){const l=Object.keys(PEOPLE).filter(id=>s.people[id]);if(!l.length)return'';return`<h3>People you know</h3>${l.map(id=>`<div class="row">${face(id)}<div><h4>${PEOPLE[id].n}, ${PEOPLE[id].trade.toLowerCase()}</h4><p>${PEOPLE[id].home}${PEOPLE[id].trail?`<br>On the trail: ${PEOPLE[id].trail[0].toLowerCase()+PEOPLE[id].trail.slice(1)}`:''}</p></div></div>`).join('')}`}
  stores(s){
    const use={food:'Everyone eats one a day.',wood:`Builds things. Burns for ${TH.wood} heat.`,coal:`Burns for ${TH.coal} heat, and thaws frozen rooms.`,scrap:'Builds things, and smelts into metal.',metal:'Second fires, spring houses and valves.',felt:'Warmer walls, lagged pipes and coats.',med:'Two of these halve an illness.',rec:'Old plans and letters. Bigger ideas need them.'},seen=s.flags.goods||{};
    return this.sheet('Stores',Object.keys(GOODS).filter(k=>seen[k]).map(k=>{let m=(s.make?.[k]||0);if(k==='food')m-=s.eatRate();if(k==='wood'||k==='coal'){const f=s.fireHeat||0,first=s.burn==='coal'&&s.res.coal>12?'coal':'wood';if(k===first)m-=f/TH[k]}m=Math.round(m*10)/10;return`<div class="row"><span style="font-size:27px;line-height:1">${ic(k)}</span><div><h4>${GOODS[k].n}</h4><p>${use[k]}</p></div><div style="flex:none;text-align:right"><b class="num" style="font-size:20px">${Math.floor(s.res[k])}</b><p class="${m<0?'bad':m>0?'good':''}">${m?`${m>0?'+':'−'}${Math.abs(m)} a day`:'steady'}</p></div></div>`}).join('')+`<p class="soft" style="margin-top:10px">The stores hold ${CAP} of each.</p>`);
  }

  /* ---- build ---- */
  build(s){
    const groups={Heat:[],Homes:[],Work:[]},later=[];
    for(const t of BUILD_ORDER){const d=B[t],why=s.locked(t);if(why==='One is enough')continue;if(why&&(d.stage>s.stage||d.tech&&!s.tech[d.tech]||d.need)){later.push([t,why]);continue}groups[d.group].push(t)}
    const card=(t,why)=>{const d=B[t],short=s.short(d.cost),no=why||'';return`<button class="card${why?' off':''}${this.wantCard(s)===t?' hint':''}" data-act="place" data-v="${t}" data-k="${t}" ${why?'disabled':''}>${this.thumb(t)}<div><h4>${d.n}</h4><p>${this.gist(t)}</p>${goods(d.cost,s.res)}${no?`<p class="why">${no}</p>`:short.length?`<p class="why">${list(short.map(([k,n])=>`${n} more ${GOODS[k].one}`))} needed</p>`:''}</div></button>`};
    let x='';if(s.flags.survey&&!s.ending)x+=`<h3>Station One</h3>${this.storeCard(s)}`;
    const order=s.goal<2?['Heat','Homes','Work']:s.goal<4?['Homes','Work','Heat']:['Work','Homes','Heat'];
    for(const k of order)if(groups[k].length)x+=`<h3>${k==='Work'?'Work and gathering':k}</h3>${groups[k].map(t=>card(t)).join('')}`;
    if(later.length)x+=`<h3>Not yet</h3>${later.map(([t,w])=>card(t,w)).join('')}`;
    return this.sheet('Build',x);
  }
  gist(t){const d=B[t];return d.about+(d.heat&&t!=='hall'?` Uses ${d.heat} heat at −30°.`:d.heat?` Uses ${d.heat} heat.`:'')}
  wantCard(s){const id=GOALS[s.goal]?.id;return id==='main'?(Object.keys(s.mains).length<2?'main':s.planned('shelter')?'':'shelter'):id==='shelter'?(s.planned('shelter')?'':'shelter'):id==='work'?(s.planned('lodge')?s.planned('woodlot')?'':'woodlot':'lodge'):id==='trail'?(s.planned('trailhead')?'':'trailhead'):id==='shop'&&!s.planned('workshop')?'workshop':id==='hall'&&!s.locked('hall')&&!s.planned('hall')?'hall':''}
  storeCard(s){
    const j=s.stores;if(s.flags.stores)return`<p class="says good">Everything is at Station One, ready for the burner.</p>`;if(j)return`<div class="row"><div><h4>Station stores</h4><div class="meter thin" style="margin-top:6px"><i class="fill" style="width:${pct(1-j.left/j.all)}"></i></div></div></div>`;
    const sh=s.short(STORES.cost);return`<button class="card" data-act="stock" ${sh.length?'disabled':''}><span style="font-size:44px;line-height:1;padding:8px">${ic('sled')}</span><div><h4>Station stores</h4><p>Valves, coal and timber, packed and sent up the line. Everything Station One needs to run again.</p>${goods(STORES.cost,s.res)}${sh.length?`<p class="why">${list(sh.map(([k,n])=>`${n} more ${GOODS[k].one}`))} needed</p>`:''}</div></button>`;
  }
  thumb(t){return`<img class="thumb" alt="" src="${this.thumbs[t]||'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}">`}
  /* what this lot would be like */
  placing(s){
    const g=this.g,q=g.placing,t=q.type,d=B[t];if(t==='main'){
      const n=q.laid.length;morph(this.el.bar,`<h3>Heat main ${goods({wood:Math.floor(s.res.wood),scrap:Math.floor(s.res.scrap)})}</h3><p>${q.say||(n?`${many(n,'length')} laid. Tap one to take it up again.`:'Draw a line that starts beside the engine or another main.')}</p><div class="go"><button class="btn alt" data-act="undo" ${n?'':'disabled'}>${ic('undo')}Undo</button><button class="btn" data-act="done">Done</button></div>`);return}
    const p=q.p;let tags='';if(p){const T=(x,c,i)=>`<span class="tag ${c}">${ic(i)}${x}</span>`;if(!p.ok)tags=T(p.why,'bad','close');else{
      if(d.heat||d.touch)tags+=p.near?T(d.heat?'Warm':'On the main','good','heat'):p.soon?T('Warm when the main is done','good','heat'):T('No heat main beside it','bad','flake');if(d.heat&&p.snug)tags+=T(`Snug: ${p.snug*6}% less heat`,'good','home');
      if(p.soot&&(d.home||t==='glasshouse'))tags+=T('In the smoke','bad','smoke');if(p.lee)tags+=T(d.heat?'Out of the wind':'Sheltered','good','wall');if(t==='windbreak'){const w=s.shields(p.L[0][0],p.L[0][1]);tags+=w.l.length?T(`Keeps the wind off ${named(w.l)}`,'good','wall')+(w.save>.5?T(`Saves ${r0(w.save)} heat a day in the next storm`,'good','heat'):''):T('No warm building to its east','','wall')}if(p.old)tags+=T('Old footings: built sooner','good','build');if(p.wreck)tags+=T('Beside the wreck: a quarter more','good','scrap');if(!tags)tags=T('It can stand here','good','check')}}
    morph(this.el.bar,`<h3>${d.n} ${goods(d.cost,s.res)}</h3>${p?`<div class="tags">${tags}</div>`:`<p>${g.touch?'Tap':'Choose'} a lot.${d.where==='trees'?' It has to stand beside the trees.':d.where==='seam'?' It has to stand on the coal seam.':d.where==='spring'?' It has to stand on the hot spring.':d.heat?' Lots beside a heat main are marked in yellow.':''}</p>`}<div class="go"><button class="btn alt" data-act="cancel">Not now</button><button class="btn" data-act="putdown" ${p?.ok?'':'disabled'}>Build here</button></div>`);
  }

  /* ---- crews ---- */
  crews(s){
    const W=s.b.filter(b=>B[b.type].max&&!b.left),jobs=s.jobs(),on=W.reduce((n,b)=>n+(b.on||0),0),spare=s.crews-on;
    if(!W.length&&!jobs.length)return this.sheet('Crews',`<p class="says">Four people make a crew. You have ${many(s.crews,'crew')}, and nothing for them to do yet. Build something.</p>`);
    const rate=b=>{const d=B[b.type],r=(b.on?b.rate:s.speed())??0;return Object.keys(d.out).map(k=>`${b.on?Math.round(d.out[k]*r*b.on*10)/10:Math.round(d.out[k]*s.speed()*10)/10} ${k==='study'?'study':GOODS[k].one}`).join(' and ')+(b.on?' a day':' a day for each crew')};
    const shut=s.storm>0?[]:W.filter(b=>b.shut);
    return this.sheet('Crews',`${shut.length?`<div class="row" style="padding-top:0"><div><h4>${cap(named(shut))} ${shut.length>1?'are':'is'} shut</h4><p>For the storm, and open again after it.</p></div><button class="btn small" data-act="openwork">Open</button></div>`:''}<p class="says">${many(s.crews,'crew')}: ${on} at work${s.builders?`, ${s.builders} building`:''}${spare-s.builders>0?`, ${spare-s.builders} ${s.stoke?`gathering wood. ${s.builders?'Other building':'Building'} waits until there is fuel to spare`:'free. Free crews build, or gather wood'}`:''}${s.away?', and four people are away':''}.</p>
      <h3>At work</h3>${W.map(b=>{const d=B[b.type],w=s.why?.[b.id]||'';if(b.frozen)return`<div class="row" data-k="${b.id}">${this.thumb(b.type)}<div><h4>${d.n}</h4><p class="bad">${w}</p></div>${ic('flake','bad')}</div>`;return`<div class="row" data-k="${b.id}">${this.thumb(b.type)}<div><h4>${d.n}</h4><p class="${b.on&&w?'bad':''}">${b.on&&w?w:rate(b)}</p>${b.crew>b.on?'<p class="bad">Not enough people for this crew</p>':''}</div>${this.step('crew',b.id,b.crew,d.max,d.n,spare<=0&&b.crew>=b.on)}</div>`}).join('')||'<p class="soft">No workplaces yet.</p>'}
      ${jobs.length?`<h3>${s.stoke&&!s.builders?'Waiting for fuel':jobs.every(j=>j.thaw)?'Repairs now':'Building now'}</h3>${jobs.map((j,k)=>`<div class="row" data-k="j${j.k}"><div><h4>${j.n}</h4>${s.stoke&&s.builders&&!s.pressing(j)?'<p>Waits for fuel</p>':''}<div class="meter thin" style="margin-top:6px"><i class="fill" style="width:${pct(1-j.left/j.all)}"></i></div></div>${jobs.length>1?(k===0?s.stoke&&!s.pressing(j)?'':'<span class="tag good">First</span>':`<button class="btn alt small" data-act="first" data-v="${j.k}">Do first</button>`):''}</div>`).join('')}`:''}`,
      W.length?`<button class="btn alt wide" data-act="share">${ic('crew')}Share out for me</button>`:'');
  }
  step(act,id,n,max,label,full){return`<div class="step" role="group" aria-label="${label}"><button data-act="${act}" data-v="${id}" data-n="-1" ${n<=0?'disabled':''} aria-label="One fewer">${ic('minus')}</button><b>${n}<small>/${max}</small></b><button data-act="${act}" data-v="${id}" data-n="1" ${n>=max||full?'disabled':''} aria-label="One more">${ic('plus')}</button></div>`}

  /* ---- ideas ---- */
  ideas(s){
    if(!s.has('workshop'))return this.sheet('Ideas',`<p class="says">Ideas come from a workshop with a crew in it. It has to stand beside a heat main.</p>${s.planned('workshop')?'<p class="soft">Yours is being built.</p>':`<button class="btn wide" data-act="panel" data-v="build">Build a workshop</button>`}`);
    const rate=s.make?.study||0,open=TECH_ORDER.filter(id=>!s.tech[id]&&TECH[id].stage<=s.stage),later=TECH_ORDER.filter(id=>!s.tech[id]&&TECH[id].stage>s.stage),done=TECH_ORDER.filter(id=>s.tech[id]),q=s.idea&&TECH[s.idea];
    let x='';if(q){const need=q.rec>s.res.rec,left=q.study-s.study;x+=`<div class="says"><h4 style="font-size:19px">${q.n}</h4><p>${q.about}</p><div class="meter" style="margin:9px 0 6px"><i class="fill" style="width:${pct(s.study/q.study)}"></i></div><p class="${rate&&!need?'soft':'bad'}">${left<=0&&need?`Ready, but it needs ${q.rec} Records. Trips bring them home.`:rate?`Ready in ${days(left/rate)}.${need?` It will also need ${q.rec} Records, and you have ${Math.floor(s.res.rec)}.`:''}`:'Nobody is in the workshop. Give it a crew.'}</p>${rate?'':`<button class="btn alt small" data-act="panel" data-v="crews" style="margin-top:8px">Crews</button>`}</div>`}
    else x+=`<p class="says">${rate?TECH_ORDER.every(id=>s.tech[id])?'Everything has been worked out. Its crew can go and do something else.':'The workshop is waiting for something to think about.':TECH_ORDER.every(id=>s.tech[id])?'Everything has been worked out.':'Choose an idea, then give the workshop a crew.'}</p>`;
    const L=s.tech.lagging&&!s.ending,bare=[...s.hot].filter(k=>!s.lagged[k]).length,extra=[];if(s.tech.coats&&!s.coats)extra.push(`<div class="row"><div><h4>Sew four felt coats</h4><p>Every trip stays warmer. ${goods({felt:16},s.res)}</p></div><button class="btn small" data-act="sew" ${s.afford({felt:16})?'':'disabled'}>Sew</button></div>`);if(L&&bare&&!s.lagJob)extra.push(`<div class="row"><div><h4>Lag the mains</h4><p>${many(bare,'length')} still bare. ${goods({felt:Math.min(bare,Math.max(1,Math.floor(s.res.felt)))},s.res)}</p></div><button class="btn small" data-act="lag" ${s.res.felt>=1?'':'disabled'}>Lag</button></div>`);
    if(extra.length)x+=`<h3>Ready to make</h3>${extra.join('')}`;
    const row=(id,off)=>{const d=TECH[id];return`<div class="row" data-k="${id}"><div><h4>${d.n}</h4><p>${d.about}</p><span class="goods" style="margin-top:3px"><span>${ic('idea')}${d.study} study</span>${d.rec?`<span class="${s.res.rec<d.rec?'no':''}">${ic('rec')}${d.rec} Records</span>`:''}</span></div>${off?'':s.idea===id?'<span class="tag good">Now</span>':`<button class="btn alt small" data-act="learn" data-v="${id}">Choose</button>`}</div>`};
    if(open.length)x+=`<h3>To work out</h3>${open.map(id=>row(id)).join('')}`;if(later.length)x+=`<h3>After the Great Hall</h3>${later.map(id=>row(id,1)).join('')}`;if(done.length)x+=`<h3>Worked out</h3><div class="tags">${done.map(id=>`<span class="tag good">${ic('check')}${TECH[id].n}</span>`).join('')}</div>`;
    return this.sheet('Ideas',x);
  }
  trail(s){return trailSheet(this,s)}

  /* ---- diary ---- */
  diary(s){
    const l=s.log.slice().reverse(),K=s.keeps.filter(k=>KEEPS[k]);
    return this.sheet('Diary',`${K.length?`<div class="keeps">${K.map(k=>`<div class="keep"><h4>${KEEPS[k].n}</h4>${KEEPS[k].x}</div>`).join('')}</div>`:''}${l.length?`<ul class="log" style="margin-top:${K.length?10:0}px">${l.map((q,i)=>`<li data-k="l${l.length-i}"><b>Day ${q.d}</b><span class="${q.s?'s':''}">${q.x}</span></li>`).join('')}</ul>`:'<p class="soft">Nothing has been written down yet.</p>'}`);
  }

  /* ---- one building ---- */
  thing(s){
    const b=s.b.find(b=>b.id===+this.v);if(!b)return null;const d=B[b.type],busy=b.left>0;let x='';
    if(b.type==='engine')return this.engine(s,b);
    const need=s.needOf(b,s.temp),set=s.setting(b),st=busy?['Being built',''] :!d.heat?[d.touch?(b.near?'On the main':'It needs a heat main beside it'):'',d.touch&&!b.near?'bad':'good']:!b.near?['No heat main beside it, so it is cold','bad']:s.heat.cold?['The engine has gone out','bad']:b.dry?['Its pipes are empty','bad']:b.frozen?['Frozen','bad']:b.set==='off'?[b.shut?'Shut for the storm':'Switched off','']:b.empty&&!b.heat?['Empty, so not heated','']:set==='asleep'?['Asleep: everyone is in the hall','']:b.heat>=1?['Warm','good']:b.heat>0?['Banked: 60% of the heat','']:['Switched off to save heat','bad'];
    x+=`<div class="row" style="padding-top:0">${this.thumb(b.type)}<div><p>${d.about}</p></div></div>`;
    if(busy||b.up){const j=b.up||b,n=s.builders&&(!s.stoke||s.pressing({b}));x+=`<div class="says"><h4>${busy?'Being built':b.up.to==='house'?'Becoming a House':b.up.to==='row'?'Becoming Row houses':'Being rebuilt'}</h4><div class="meter" style="margin:7px 0"><i class="fill" style="width:${pct(1-j.left/j.all)}"></i></div>${n?'':`<p class="bad">${s.stoke?'Free crews gather wood first, until there is fuel to spare.':'No free crews are building. Free some in Crews.'}</p>`}${s.jobs().length>1&&s.jobs()[0].b!==b?`<button class="btn alt small" data-act="first" data-v="${(b.up?'u':'b')+b.id}">Do this first</button>`:''}</div>`}
    if(b.dry)x+=`<div class="says"><h4>Filling its pipes</h4><div class="meter" style="margin:7px 0"><i class="fill" style="width:${pct(1-b.frozen/HARM.refill)}"></i></div><p>It was shut during the storm. ${s.why?.[b.id]||'Its pipes are empty'}. It takes one crew half a day.</p></div>`;
    else if(b.frozen)x+=`<div class="says bad"><h4>Frozen in the storm</h4><div class="meter" style="margin:7px 0"><i class="fill" style="width:${pct(1-b.frozen/HARM.thaw)}"></i></div><p>${s.why?.[b.id]||'Frozen'}. It takes one crew two days.</p></div>`;
    const tags=[];if(!busy&&st[0])tags.push(`<span class="tag ${st[1]}">${ic(st[1]==='bad'?'flake':'heat')}${st[0]}</span>`);if(!busy&&d.heat&&b.near)tags.push(`<span class="tag">${ic('heat')}${Math.round(need*(set==='warm'?1:set==='banked'?.6:set==='asleep'?.12:0)*10)/10} heat a day now</span>`);if(b.snug&&!busy)tags.push(`<span class="tag good">${ic('home')}Snug: ${b.snug*6}% less heat</span>`);if(b.soot&&(d.home||b.type==='glasshouse'))tags.push(`<span class="tag bad">${ic('smoke')}In the smoke</span>`);if(b.lee&&(d.heat||!d.inside))tags.push(`<span class="tag good">${ic('wall')}${d.heat?'Out of the wind':'Sheltered'}</span>`);if(d.home)tags.push(`<span class="tag">${ic('crew')}Beds for ${d.home}</span>`);if(b.wreck)tags.push(`<span class="tag good">${ic('scrap')}A quarter more from the wreck</span>`);if(d.free)tags.push(`<span class="tag good">${ic('heat')}${d.free} free heat a day</span>`);if(d.make)tags.push(`<span class="tag good">${ic('heat')}${d.make} more heat a day</span>`);if(b.type==='accumulator'&&!busy)tags.push(`<span class="tag">${ic('heat')}${r0(s.acc)} of ${s.heat.tank} saved</span>`);
    if(tags.length)x+=`<div class="tags" style="margin:4px 0 8px">${tags.join('')}</div>`;
    if(!busy&&d.max&&!b.frozen){const w=s.why?.[b.id]||'',free=s.crews-s.b.reduce((n,o)=>n+(o.on||0),0);x+=`<div class="row"><div><h4>Crews</h4><p class="${b.on&&w?'bad':''}">${b.on&&w?w:Object.keys(d.out).map(k=>`${Math.round(d.out[k]*(b.on?b.rate*b.on:s.speed())*10)/10} ${k==='study'?'study':GOODS[k].one}`).join(' and ')+(b.on?' a day':' a day for each')}</p></div>${this.step('crew',b.id,b.crew,d.max,d.n,free<=0&&b.crew>=b.on)}</div>`}
    if(!busy&&d.heat&&b.type!=='carriage'&&!b.frozen){const no=!s.tech.banked;x+=`<div class="row"><div><h4>Heat</h4>${no?'<p>“Banked fires” is an idea for the workshop.</p>':''}</div><div class="seg" role="group" aria-label="Heat">${[['warm','Warm'],['banked','Banked'],['off','Off']].map(([k,n])=>`<button data-act="setheat" data-v="${b.id}" data-to="${k}" class="${b.set===k?'on':''}" aria-pressed="${b.set===k}" ${k==='banked'&&no?'disabled':''}>${n}</button>`).join('')}</div></div>`}
    if(!busy&&!b.up&&d.up){const u=B[d.up],ok=s.tech[u.tech],sh=s.short(u.upCost);x+=`<div class="row"><div><h4>Make it ${d.up==='house'?'a House':'Row houses'}</h4><p>Beds for ${u.home} instead of ${d.home}. ${goods(u.upCost,s.res)}</p>${ok?'':`<p class="bad">Needs the idea “${TECH[u.tech].n}”</p>`}</div><button class="btn small" data-act="upgrade" data-v="${b.id}" ${ok&&!sh.length?'':'disabled'}>Rebuild</button></div>`}
    if(b.type==='trailhead'&&!busy)x+=`<button class="btn wide" data-act="panel" data-v="trail" style="margin-top:6px">${ic('trail')}Open the map</button>`;if(b.type==='workshop'&&!busy)x+=`<button class="btn alt wide" data-act="panel" data-v="ideas" style="margin-top:8px">${ic('idea')}${s.idea?`Working out ${TECH[s.idea].n.toLowerCase()}`:'Choose an idea'}</button>`;
    if(b.type==='hall'&&!busy)x+=`<div class="row"><div><h4>Huddle</h4><p>Everyone sleeps here, and stays well for as long as it is warm. Homes go almost cold, which saves a lot of heat.${s.huddle?'':shuts(s,s.temp<STOP,true)} Every night on the floor wears people down more than the last.</p></div><button class="btn alt small" data-act="huddle">${s.huddle?'Send them home':'Huddle'}</button></div>`;
    if(b.frozen&&!b.dry)x+='<p class="soft" style="margin-top:14px;text-align:center">It can’t be taken down until it has thawed.</p>';
    else if(!d.fixed&&!(b.type==='hall'&&!busy)){const u=b.up;x+=`<button class="btn alt wide" data-act="remove" data-v="${b.id}" style="margin-top:14px">${this.sure===b.id?(u?'Yes, stop the work':'Yes, take it down'):u?'Stop this work':busy?'Stop building it':'Take it down'}</button><p class="soft" style="font-size:14.5px;margin-top:8px;text-align:center">Everything it cost comes back.</p>`}
    return this.sheet(d.n,x);
  }
  engine(s,b){
    const q=BOILER[1],sh=s.short(q.cost),h=s.heat;return this.sheet('The engine',`<div class="row" style="padding-top:0">${this.thumb('engine')}<div><p>${s.boiler?'Two fires, and a whistle that scares the crows.':'The old locomotive makes heat for everyone.'}</p></div></div><div class="tags" style="margin:4px 0 8px"><span class="tag good">${ic('heat')}Makes up to ${r0(h.fire)} a day</span><span class="tag">${ic('heat')}Making ${r0(s.fireHeat)} now</span>${s.home('ilse')?`<span class="tag good">${ic('build')}Ilse’s tuning: 10 more</span>`:''}</div>
      ${b.up?`<div class="says"><h4>Fitting the second fire</h4><div class="meter" style="margin:7px 0"><i class="fill" style="width:${pct(1-b.up.left/b.up.all)}"></i></div></div>`:s.boiler?'':`<div class="row"><div><h4>Give it a second fire</h4><p>${q.make-BOILER[0].make} more heat a day. ${goods(q.cost,s.res)}</p>${s.stage<1?'<p class="bad">Needs the Great Hall</p>':''}</div><button class="btn small" data-act="upgrade" data-v="${b.id}" ${s.stage>0&&!sh.length?'':'disabled'}>Rebuild</button></div>`}
      <button class="btn alt wide" data-act="panel" data-v="heat" style="margin-top:10px">${ic('heat')}See where the heat goes</button>`);
  }

  /* ---- settings ---- */
  menu(s){
    const o=this.g.set,row=(k,n,x,l)=>`<div class="row"><div><h4>${n}</h4>${x?`<p>${x}</p>`:''}</div><div class="seg" role="group" aria-label="${n}">${l.map(([v,t])=>`<button data-act="option" data-v="${k}" data-to="${v}" class="${String(o[k])===String(v)?'on':''}" aria-pressed="${String(o[k])===String(v)}">${t}</button>`).join('')}</div></div>`;
    return this.sheet('Settings',`${row('sound','Sound','',[[1,'On'],[0,'Off']])}${row('music','Music','',[[1,'On'],[0,'Off']])}${row('calm','Movement','Calm stops the camera from drifting.',[[0,'Full'],[1,'Calm']])}${row('sharp','Picture','Light is easier on the battery.',[[1,'Sharp'],[0,'Light']])}
      ${this.g.wide?'<h3>Keys</h3><p class="soft">Space pauses. 1, 2 and 3 change the speed. B, C, I, T and D open the panels. Drag to look round, scroll to come closer, and use Q and E to turn.</p>':'<h3>Looking round</h3><p class="soft">Drag to move, pinch to come closer, and twist two fingers to turn.</p>'}
      <h3>This winter</h3><p class="soft">The game saves itself on this device all the time.</p><button class="btn alt wide" data-act="restart" style="margin-top:10px">${this.sure==='new'?'Yes, start again from day 1':'Start a new winter'}</button>${this.sure==='new'?'<p class="bad" style="margin-top:8px;text-align:center">This town will be gone for good.</p>':''}
      <p class="soft" style="margin-top:16px;font-size:14px">Drawn with three.js. Lettering in Hammersmith One and Cabin. <a href="LICENCES.txt" target="_blank" rel="noopener" style="color:inherit">Licences</a></p>`);
  }

  /* ---- a question ---- */
  ask(e){
    const s=this.s;this.modal(`<div class="ask sign" role="dialog" aria-modal="true" aria-label="${esc(e.t)}"><div class="head">${e.pic?face(e.pic):''}<h2>${e.t}</h2></div><p>${e.x}</p><div class="picks">${e.c.map((c,k)=>{const no=c.cost&&!s.afford(c.cost);return`<button class="pick" data-act="answer" data-v="${k}" ${no?'disabled':''}><b>${c.t}</b>${c.s?`<small class="${no?'bad':''}">${c.s}${no?'. You don’t have enough':''}</small>`:''}</button>`}).join('')}</div></div>`);
  }
  modal(html,cls=''){const m=this.el.modal;m.className=cls;m.hidden=!html;m._h=null;m.innerHTML=html||'';if(html)requestAnimationFrame(()=>m.querySelector('button:not(:disabled)')?.focus({preventScroll:true}))}
}
export {clock,deg,list,days};
