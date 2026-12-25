/* What you see and press while the party is out: the hours left, the walk, the rooms and the choices in them. */
import {SITES,DANGERS,GROUND_NAMES} from './sites.js';
import {PEOPLE,GOODS} from './data.js';
import {place as standing,options,searched,finished,open,known,frozen,hours,blocked,preview,margin,ahead,price,way,length,legs,speed,gear,weight,dangerWhy,pile,hallsWarm,coalFor,odds,sitWhy,holdWhy,SIT} from './trip.js';
import {ic,face} from './icons.js';
import {morph,$} from './dom.js';
import {hrs,goods,many,clamp,list} from './ui.js';

const nm=id=>id==='v'?'a volunteer':PEOPLE[id].n,pairName=(t,p)=>{const l=t.party.slice(p*2,p*2+2);return l[0]==='v'&&l[1]==='v'?(p?'The other two':'Two volunteers'):l.map(id=>id==='v'?'a volunteer':PEOPLE[id].n).sort((a,b)=>(a==='a volunteer')-(b==='a volunteer')).join(' and ')};
/* shorter names for narrow rooms. The whole name is on the panel */
const BRIEF={'Signal mast':'Mast','Lever room':'Levers','Lamp room':'Lamp','Bunk room':'Bunks','Tool locker':'Tools','Coal bunker':'Coal','The warm carriage':'Warm','Locomotive':'Engine','Mail van':'Mail','Dining car':'Dining','Luggage car':'Luggage','Baggage van':'Baggage','Guard’s van':'Guard','Station clock':'Clock','Records office':'Records','Linen store':'Linen','Plant room':'Plant','Boiler room':'Boiler','Pipe gallery':'Pipes','Instrument deck':'Deck','Radio room':'Radio','Chart room':'Charts','Battery store':'Battery','Generator shed':'Shed','Bell tower':'Bell','Music room':'Music','Lamp gallery':'Lamp','Glass porch':'Porch','Valve cellar':'Cellar','Trunk valve':'Valve','Pump hall 1':'Hall 1','Pump hall 2':'Hall 2','Pump hall 3':'Hall 3','Control room':'Control','Burner hall':'Burner','Crew room':'Crew'};
const fits=(n,w,k)=>n.length*k*.56+16<=w?n:BRIEF[n]||n;
const kg=n=>Math.round(n),cap1=x=>x[0].toUpperCase()+x.slice(1),low1=x=>/^Tomas/.test(x)?x:x[0].toLowerCase()+x.slice(1);
/* what staying past the sure hours means: a chance until the wind turns, and a certainty after that */
const gamble=(s,m,o)=>{const P=price(s,m.worst);return m.late||!P?P?`${P.t}.`:'':`A ${odds(m.risk)} chance of a squall before you are home. At worst, ${low1(P.t)}.${refuge(s,o)}`};
/* and the way out of it, when they have one: with coal they can stop anywhere, with only a lit boiler they have to be indoors when it comes */
const refuge=(s,o={})=>{
  const coal=o.coal??s.trip.coal,fire=o.fire??(s.trip.phase==='site'&&!!standing(s,s.trip.site).fire);if(!holdWhy(s,{coal,fire:false}))return` Or you could sit it out${fire?'':` with ${SIT.coal} coal`}: a day and a half, and nobody hurt.`;
  return fire&&!holdWhy(s,{coal,fire})?' If it comes while you are still here, you could sit it out by the boiler: a day and a half, and nobody hurt.':'';
};
/* "Too late" once, even when the price begins with it */
const tooLate=x=>/^Too late/.test(x)?x:`Too late. ${x}`;

export class TripUI{
  constructor(ui){this.ui=ui;this.g=ui.g;this.el=$('#trip');this.sel=0;this.room=null;this.note=null;this.load=false;this.sure=null}
  reset(){this.sel=0;this.room=null;this.note=null;this.load=false;this.sure=null}
  draw(){
    const g=this.g,s=g.s,t=s.trip,on=t&&(g.mode==='trail'||g.mode==='site');if(!on){if(this.was){this.was=false;morph(this.el,'');if(!this.ui.ringOn)morph(this.ui.el.marks,'')}return}
    this.was=true;morph(this.el,this.top(s,t)+(g.mode==='trail'||t.phase==='dig'?this.road(s,t):this.site(s,t)));if(g.mode==='site'&&t.phase==='site')this.labels(s,t);else morph(this.ui.el.marks,'');this.pads();
  }
  /* tell the picture how much of the screen is covered */
  pads(){
    const g=this.g,sc=g.mode==='site'?g.site:g.trail,W=innerWidth,H=innerHeight,a=$('.tt',this.el)?.getBoundingClientRect(),b=$('.low',this.el)?.getBoundingClientRect();if(!sc||!a||!b)return;
    const p=g.flat?{l:0,r:W-Math.min(a.left,b.left>W/3?b.left:W)+4,t:8,b:8}:g.wide?{l:g.mode==='site'?a.right+6:0,r:W-b.left+6,t:g.mode==='site'?12:30,b:g.mode==='site'?12:30}:{l:0,r:0,t:a.bottom+(g.mode==='site'?-14:0),b:H-b.top+4};if(g.wide&&!g.flat&&W-p.l-p.r<420)p.l=0,p.t=a.bottom;Object.assign(sc.pads,p);
  }
  /* ---- the hours left ---- */
  top(s,t){
    const g=this.g,out=t.phase==='out',A=out?ahead(s,t):null,m=out?A.m:margin(s,t),c=gear(t),w=weight(t),late=m.m<-.02&&!t.free,dig=t.phase==='dig',name=SITES[t.site].n,past=late&&!m.late;
    /* the hours run from the gate to the end of the weather you can be sure of, which is marked, and then on into the hours nobody can promise */
    const go=out?A.go:0,free=Math.max(0,m.m),edge=t.turned?t.turn:t.window,more=t.turned?0:t.more,end=t.h+go+m.home,all=Math.max(edge+more,end,.1),pc=n=>`${(Math.max(0,n)/all*100).toFixed(2)}%`,W=n=>`style="width:${pc(n)}"`,over=Math.min(m.home,Math.max(0,end-edge,-m.warmth));
    let big,sub;if(dig){big=`${hrs(t.dig)}`;sub='until the wind drops'}else if(t.free){big='The wind is warm';sub=''}else if(past){big=`${hrs(-m.m)} past safe`;sub=''}else if(late){big=`${hrs(-m.m)} too late`;sub=''}
    else if(out){big=hrs(m.m);sub='to search when you arrive'}else if(t.phase==='site'){big=hrs(m.m);sub=m.by==='warmth'?'before you are too cold':m.by==='storm'?'before the storm':'to spare'}else{big=hrs(m.m);sub='to spare'}
    const bar=dig||t.free?'':`<div class="span" role="img" aria-label="Spent ${hrs(t.h)}, to spare ${hrs(free)}, way home ${hrs(m.home)}${more?`. The weather could hold ${hrs(more)} longer`:''}">${more?`<i class="maybe" style="left:${pc(edge)};width:${pc(more)}"></i>`:''}<i class="spent" ${W(t.h+go)}></i><i class="free" ${W(free)}></i><i class="back" ${W(m.home-over)}></i><i class="over${past?' doubt':''}" ${W(over)}></i>${more?`<b style="left:${pc(edge)}"></b>`:''}</div><div class="span-key"><span>${out?`${hrs(go)} to go`:`${hrs(t.h)} so far`}</span><span>${t.phase==='home'?`home in ${hrs(m.home)}`:`${hrs(m.home)} home`}</span></div>`;
    return`<div class="tt night"><div class="margin sign${late?' late':''}">${(g.wide||t.phase!=='site')&&!g.flat?`<h2><span>${name}</span></h2>`:''}<span class="big">${big}${sub?` <small>${sub}</small>`:''}</span>${bar}${g.flat?'':this.risk(s,t,m)}
      <div class="kitline"><span class="${t.warm<25&&!t.free?'bad':''}">${ic('temp')}${clamp(Math.round(t.warm),0,100)}% warm</span><button data-act="cargo" style="display:inline-flex;gap:4px;align-items:center" aria-label="Load: ${kg(w)} of ${c.cap} kilos. Look at the load"><span class="${w>c.cap*.97?'bad':''}">${ic('weight')}${kg(w)}/${c.cap} kg</span></button>${t.coal||Object.keys(SITES[t.site].rooms).some(r=>frozen(s,t.site,r))?`<span>${ic('coal')}${t.coal}<span class="sr"> coal</span></span>`:''}</div></div>
      <div class="keys"><button class="key${g.paused?' on':''}" data-act="pause" aria-label="${g.paused?'Carry on':'Pause'}">${ic(g.paused?'play':'pause')}</button><button class="key" data-act="speed" aria-label="Speed ${g.speed} times. Change speed">${g.speed}×</button></div></div>`;
  }
  /* what the bar means in words, once it matters */
  risk(s,t,m){
    if(t.free||t.phase==='dig')return'';const p=(c,x)=>`<p class="${c}" style="font-size:14.5px;line-height:1.3;margin-top:6px">${x}</p>`,more=t.turned?0:t.more;
    return m.m<-.02?p('bad',gamble(s,m)):more&&(t.phase==='site'?m.m<1.5:m.m<.5)&&m.by!=='warmth'?p('soft',`After that the weather could hold ${hrs(more)} more, or not.`):'';
  }
  /* ---- walking ---- */
  road(s,t){
    if(this.load)return this.cargo(s,t);
    if(t.ask){const d=DANGERS[t.ask];return`<div class="low night asks"><h3>${d.t}</h3><p>${d.x}</p><div class="picks">${d.opts.map((o,k)=>{const no=dangerWhy(s,t,o);if(o.who&&no&&!s.people[o.who])return'';return`<button class="pick" data-act="settle" data-v="${k}" ${no?'disabled':''}><b>${o.t}</b>${no?`<small class="bad">${no}</small>`:o.s?`<small>${o.s}</small>`:''}<div class="facts"><span>${ic('clock')}${o.h?hrs(o.h):'No time lost'}</span>${o.food?`<span>${ic('food')}${o.food}<span class="sr"> food</span></span>`:''}${o.coal?`<span>${ic('coal')}${o.coal}<span class="sr"> coal</span></span>`:''}</div></button>`}).join('')}</div></div>`}
    const D=length(t),out=t.phase==='out',L=legs(t),home=t.phase==='home';let km=0,here='pines';for(const [g,l] of L){if(t.at<=km+l+1e-6){here=g;break}km+=l}
    const togo=out?ahead(s,t).go:way(s,t).h;let x=0;const seg=L.map(([g,l])=>{const a=x/D*300;x+=l;return`<path d="M${a.toFixed(1)} 20H${(x/D*300).toFixed(1)}" stroke="${{rails:'#c9a46a',pines:'#5f9a78',lake:'#8fc3ea',ridge:'#e6eef8',street:'#c08a72'}[g]}" stroke-width="5" ${g==='rails'?'stroke-dasharray="5 3"':''}/>`}).join('');
    const strip=`<div class="way"><svg viewBox="-8 0 316 40" preserveAspectRatio="none"><g>${seg}</g></svg><svg viewBox="-8 0 316 40" style="position:absolute;inset:0"><g fill="#ffce6b" stroke="#14234a" stroke-width="2"><path d="M-6 26v-8l8-7 8 7v8z"/><path d="M291 26V13h15v13z"/></g><g style="transform:translateX(${(t.at/D*300).toFixed(1)}px);transition:transform .25s linear"><circle cx="0" cy="20" r="8.5" fill="#ffce6b" stroke="#14234a" stroke-width="2.5"/><circle cx="0" cy="20" r="3" fill="#c2402c"/></g></svg></div>`;
    const say=t.phase==='dig'?t.inside?'Everyone is in round the boiler, with the dogs asleep against it.':`Dug in behind ${t.sled?'the sled':'a drift'}, with the stove lit and ${t.sled?'the dogs on top of everyone':'everyone very close together'}.`:t.delay>0&&this.note?this.note.x:`${cap1(GROUND_NAMES[here])}. ${hrs(togo)} to go.`;
    return`<div class="low night"><h3>${out?`On the way to ${SITES[t.site].n.replace(/^The /,'the ')}`:t.phase==='dig'?'Waiting out the storm':'On the way home'}</h3><p>${say}</p>${t.inside&&t.phase==='dig'?'':strip}${this.g.flat?this.risk(s,t,out?ahead(s,t).m:margin(s,t)):''}${t.phase==='dig'?`<div class="go2"><button class="btn alt" data-act="skip" ${this.g.hurry?'disabled':''}>${this.g.hurry?'The hours go by…':'Skip the wait'}</button></div>`:''}${out||this.can(s)?`<div class="go2">${this.can(s)?`<button class="btn alt" data-act="sit">Dig in and sit it out</button>`:''}${out?`<button class="btn alt" data-act="turn">${this.sure==='turn'?'Yes, turn back':'Turn back'}</button>`:''}</div>`:''}</div>`;
  }
  /* a squall can be waited out at any moment, not only when it arrives */
  can(s){return margin(s).due<-.02&&!sitWhy(s)}
  /* ---- searching ---- */
  site(s,t){
    if(this.load)return this.cargo(s,t);
    const id=t.site,st=standing(s,id),busy=t.pairs.map(q=>q.left>0);if(this.room)return this.choices(s,t);
    const idle=busy.findIndex((b,p)=>!b&&!t.pairs[p].wait),both=!busy[0]&&!busy[1],R=Object.keys(SITES[id].rooms).length,n=finished(s,id);if(idle>=0&&busy[this.sel])this.sel=idle;
    const cards=[0,1].map(p=>{const q=t.pairs[p],b=q.left>0;return`<button class="pair${this.sel===p&&idle>=0?' on':''}" data-act="pair" data-v="${p}" data-k="p${p}" aria-pressed="${this.sel===p}" aria-label="${pairName(t,p)}: ${b?q.o.t:q.wait?'waiting':'choose a room'}"><span class="two">${[0,1].map(k=>face(t.party[p*2+k],p*2+k)).join('')}</span><b>${b?SITES[id].rooms[q.room]?.n||'At the door':q.wait?'Waiting':'Choose a room'}</b>${b?`<small>${q.o.t}</small><div class="meter thin"><i style="width:${(100-q.left/q.all*100).toFixed(1)}%"></i></div>`:`<small>${pairName(t,p)}</small>`}</button>`}).join('');
    const f=this.note,note=f?`<div class="found" data-k="n${f.k}"><div>${f.t?`<h4>${f.t}</h4>`:''}${f.x||''}${f.g?`<div>${f.g}</div>`:''}</div></div>`:'',P=pile(s);
    const halls=id==='station'&&s.flags.stores&&!st.lit?hallsWarm(t):null;
    const hint=both&&!f&&n===0&&!t.did.length?`<p style="margin-bottom:9px">${SITES[id].x} Two pairs can search two rooms at once.</p>`:'';
    const why=!s.ending&&id==='station'&&s.flags.survey&&!s.flags.stores?`<p style="margin-bottom:9px">It could run again. It needs metal, coal and wood from home. Look in Build when you get back.</p>`:'';
    const risk=this.g.flat?this.risk(s,t,margin(s,t)):'';
    return`<div class="low night">${note}${risk?risk.replace('margin-top:6px','margin:0 0 8px'):hint}${why}${halls&&halls.some(h=>h>0)?`<div class="kitline" style="margin:0 0 9px">${halls.map((h,k)=>`<span class="${h>0?'':'bad'}">${ic('heat')}Hall ${k+1}: ${h>0?hrs(h):'cold'}</span>`).join('')}</div>`:''}
      <div class="pairs">${cards}</div>${P&&!both?'':''}
      <div class="go2">${P&&idle>=0?`<button class="btn alt" data-act="pickup" ${blocked(s,t,this.sel,'pile',P)?'disabled':''}>Load what you left</button>`:''}${busy.some(Boolean)&&idle>=0?`<button class="btn alt" data-act="wait" style="padding:8px 10px;font-size:16px">Wait for the others</button>`:''}${this.can(s)?`<button class="btn alt" data-act="sit" style="padding:8px 10px;font-size:16px">Sit it out</button>`:''}<button class="btn${n&&(margin(s).m<1.2||n===R)||s.ending?'':' alt'}" data-act="leave">${this.sure==='leave'?(busy.some(Boolean)?'Yes, drop everything and go':'Yes, go home'):'Go home'}</button></div></div>`;
  }
  choices(s,t){
    const id=t.site,k=this.room,r=SITES[id].rooms[k],p=this.sel,O=options(s,id,k),is=open(s,id,k),kn=known(s,id,k),fr=frozen(s,id,k),other=t.pairs[1-p].room===k&&t.pairs[1-p].left>0,mine=t.pairs[p].room===k&&t.pairs[p].left>0;
    const head=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><button class="key" data-act="unroom" aria-label="Back" style="flex:none">${ic('back')}</button><div style="flex:1"><h3>${r.n}</h3><p class="soft" style="font-size:14.5px">${other||mine?'Somebody is in there now.':searched(s,id,k)&&!O.length?'Nothing left here.':`For ${pairName(t,p).replace(/^T(?=he |wo )/,'t')}`}</p></div></div>`;
    if(!kn&&!is)return`<div class="low night">${head}<p>Nobody can see into it from here. Search a room beside it first.</p></div>`;
    let x='';if(!is)x+=`<p style="margin-bottom:8px">You can see in, but not get in. Search a room beside it first.</p>`;if(fr&&is)x+=`<p style="margin-bottom:8px">${ic('flake')} The door is frozen shut. Thawing it with a stove takes 1 coal and 30 minutes more.</p>`;if(r.hint&&!searched(s,id,k))x+=`<p style="margin-bottom:8px">${r.hint}</p>`;
    x+=`<div class="picks">${O.map((o,i)=>{const no=mine?'You are already in there':blocked(s,t,p,k,o),v=preview(s,t,p,k,o),m=v.m.m,part=standing(s,id).part[k]?.o===o.t,c=v.coal;return`<button class="pick" data-act="choose" data-v="${i}" ${no?'disabled':''}><b>${o.t}</b>${o.s?`<small>${o.s}</small>`:''}<div class="facts"><span>${ic('clock')}${hrs(v.h)}${part?' left':''}</span>${o.gives?goods(o.gives,null,1):''}${o.load?`<span>${ic('weight')}${o.load} kg</span>`:''}${c?`<span>${ic('coal')}uses ${c}</span>`:''}</div>${no?`<small class="bad">${no}</small>`:v.full?`<small class="bad">Only ${kg(v.fit)} kg will fit. The rest can wait by the door</small>`:''}${!no&&!o.end&&!t.free?`<small class="${m<-.02?'bad':''}">${m<-.02?v.m.late?tooLate(gamble(s,v.m)):`${hrs(-m)} past safe. ${gamble(s,v.m,{coal:t.coal-c,fire:!!standing(s,id).fire||!!o.fire})}`:`Leaves you ${hrs(m)} to spare`}</small>`:''}</button>`}).join('')}</div>`;
    return`<div class="low night">${head}${x}</div>`;
  }
  cargo(s,t){
    const K=Object.keys(t.cargo).filter(k=>t.cargo[k]>0),at=t.phase==='site';return`<div class="low night"><div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><button class="key" data-act="cargo" aria-label="Back" style="flex:none">${ic('back')}</button><h3 style="flex:1">The load</h3></div><p class="soft">${kg(weight(t))} of ${gear(t).cap} kg. Going ${Math.round(speed(t)*10)/10} km an hour${weight(t)>gear(t).cap/2?'. A lighter load is faster':''}.</p>
      ${K.map(k=>`<div class="row">${ic(k)}<div><h4>${Math.round(t.cargo[k])} ${GOODS[k].one}</h4></div>${at?`<button class="btn alt small" data-act="drop" data-v="${k}">Leave ${Math.min(10,Math.ceil(t.cargo[k]))}</button>`:''}</div>`).join('')||'<p style="margin-top:8px">Nothing yet.</p>'}${t.folk||t.joins.length?`<div class="row"><div><h4>Coming home with you</h4><p>${[...t.joins.map(j=>PEOPLE[j].n),t.folk?many(t.folk,'other person','others'):''].filter(Boolean).join(', ')}</p></div></div>`:''}</div>`;
  }
  /* names and contents, pinned to the rooms */
  labels(s,t){
    const id=t.site,R=SITES[id].rooms,sc=this.g.site,small=!this.g.wide||this.g.flat;let h='';
    for(const k in R){
      const r=R[k],O=options(s,id,k),is=open(s,id,k),kn=known(s,id,k),dn=searched(s,id,k)&&!O.length,here=t.pairs.some(q=>q.room===k&&q.left>0),q=sc.toScreen(k);if(!q)continue;
      let x='';if(kn&&!dn&&O.length){const o=O[0],g=o.gives||{};x=Object.keys(g).map(n=>`<span>${ic(n)}${g[n]}</span>`).join('')+(o.joins||o.people||O.some(o=>o.joins||o.people)?ic('crew'):'')+(o.keep?ic('hands'):'')+(o.set==='sled'?ic('sled'):'')+(o.fire||o.burner||o.hall?ic('heat'):'')+(o.finds&&!o.finds.every(f=>s.sites[f].seen)&&!small?ic('pin'):'')+(o.story||o.set==='survey'||o.set==='manual'?ic('diary'):'');if(frozen(s,id,k))x=ic('flake')+x}
      h+=`<button class="room ${this.room===k?'sel':dn?'done':is&&O.length?'can':''}" data-k="${k}" data-act="room" data-v="${k}" style="left:${((q.l+q.r)/2).toFixed(1)}px;top:${(q.y+3).toFixed(1)}px;width:${Math.max(60,q.r-q.l-6).toFixed(0)}px" aria-label="${r.n}${dn?', searched':is?'':', not reached yet'}"><span class="nm">${dn?'✓ ':''}${fits(r.n,q.r-q.l-(dn?14:0),small?12.5:14)}${!dn&&is&&O.length&&!here&&!small?` · ${hrs(hours(s,t,this.sel,k,O[0]))}`:''}</span>${x&&!here?`<span class="in">${x}</span>`:!kn&&!is?'<span class="in">?</span>':''}</button>`;
    }
    morph(this.ui.el.marks,h);
  }
  place(){
    const g=this.g;if(g.mode!=='site'||!g.site)return;for(const e of this.ui.el.marks.children){const q=g.site.toScreen(e.dataset.k);if(!q)continue;e.style.left=((q.l+q.r)/2).toFixed(1)+'px';e.style.top=(q.y+3).toFixed(1)+'px';e.style.width=Math.max(60,q.r-q.l-6).toFixed(0)+'px'}
  }
}
/* the wind has turned while they are out: push on and pay for it, or wait it out */
export function windCard(s){
  const t=s.trip,m=margin(s),P=price(s,m.due),at=t.phase==='site',fire=at&&standing(s,t.site).fire,no=sitWhy(s);
  return`<div class="ask sign" role="dialog" aria-modal="true" aria-label="The wind has turned"><div class="head"><span style="font-size:44px;line-height:1;display:flex">${ic('storm')}</span><h2>The wind has turned</h2></div><p>It came over the ridge in ten minutes, with the snow in it. Home is <span style="white-space:nowrap">${hrs(m.home)}</span> away.</p>
    <div class="picks"><button class="pick" data-act="push"><b>${at?'Pack up and go now':t.phase==='out'?'Turn back now':'Push on for home'}</b><small class="bad">${P?`${P.t}.`:'You would just make it.'}</small></button>
    <button class="pick" data-act="sit" ${no?'disabled':''}><b>${fire?'Stay in by the boiler':'Dig in and sit it out'}</b><small class="${no?'bad':''}">${no?`${no}.`:`It takes a day and a half, and nobody is hurt.${fire?'':` The stove burns ${SIT.coal} coal.`}`}</small></button>
    ${at?'<button class="pick" data-act="stayon"><b>Keep searching</b><small>The longer you stay out in it, the worse the way home gets.</small></button>':''}</div></div>`;
}
/* the summary at the gate */
export function homecoming(s,o){
  const q=SITES[o.site],C=Object.keys(o.cargo).filter(k=>o.cargo[k]>=1),name=q.n.replace(/^The /,'the ');let l='';
  for(const id of o.joins)l+=`<div>${face(id)}<span>${PEOPLE[id].n}, ${{Scout:'a scout',Hunter:'a hunter',Engineer:'an engineer',Medic:'a medic',Doctor:'a doctor',Forecaster:'a forecaster'}[PEOPLE[id].trade]}, has come to stay.</span></div>`;if(o.folk)l+=`<div>${face('v',1)}<span>${many(o.folk,'more person','more people')} came home with you.</span></div>`;
  if(o.dug)l+=`<div>${ic('storm')}<span>${o.dug===2?`They sat out a squall ${o.inside?'round the boiler':'in the snow, with the stove lit'}. It cost a day and a half.`:'They could not have walked home in that, so they dug in for two days.'}</span></div>`;
  if(o.price)l+=`<div class="bad">${ic('flake')}<span>${o.price.who||o.price.t}.</span></div>`;const all=finished(s,o.site),R=Object.keys(q.rooms).length;
  for(const f of o.finds)l+=`<div>${ic('pin')}<span>${SITES[f].n} is on the map now.</span></div>`;
  return`<div class="ask sign" role="dialog" aria-modal="true" aria-label="Back home"><div class="head"><span style="font-size:40px;line-height:1;display:flex">${ic('sled')}</span><h2>${s.ending&&!s.flags.seenEnd?'Home from Station One':`Back from ${name}`}</h2></div><p class="soft">${hrs(o.h)} out. ${all>=R?'Every room is searched.':`${all} of ${R} rooms searched.`}</p>${C.length?`<div class="haul">${C.map(k=>`<span>${ic(k)}+${Math.floor(o.cargo[k])}</span>`).join('')}</div>`:`<p style="margin-top:10px">${s.ending&&!s.flags.seenEnd?'Nothing on the sled but the four of them, and they have their hoods down.':o.joins.length||o.folk||o.finds.length?'The sled is empty, but nobody minds.':'Nothing on the sled this time, but everyone is back.'}</p>`}${l?`<div class="list">${l}</div>`:''}<div class="picks"><button class="btn wide" data-act="welcome">Come in and get warm</button></div></div>`;
}
