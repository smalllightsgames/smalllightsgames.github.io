/* The map of the valley, and getting ready to go. */
import {SITES,SITE_ORDER,GROUND_NAMES,DANGERS} from './sites.js';
import {PEOPLE,KITS,TRAVELLERS} from './data.js';
import {place as standing,finished,why as tripWhy,travellers,kits,weather,draft,gear,kitWeight,FOOT,SLED,RATIONS,SIT} from './trip.js';
import {nextStorm} from './sim.js';
import {ic,face} from './icons.js';
import {hrs,goods,many,list,days} from './ui.js';

/* ---- the map: drawn like a railway poster. North is up, the engine is at 0,0 ---- */
const S=3.05,OX=112,OY=143,P=([x,y])=>[OX+x*S,OY-y*S];
const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const PINES=(()=>{let o='';const spots=[[-24,14,9,6,15],[-19,31,6,8,12],[4,13,6,2.6,6],[14,-14,9,5,15],[-9,-14,8,5,12],[26,-18,5,4,7],[-32,-13,5,6,9],[39,15,5,5,8],[47,-14,7,5,9]];let k=1;for(const [cx,cy,rx,ry,n] of spots)for(let i=0;i<n;i++){const a=rnd(k++)*6.283,r=Math.sqrt(rnd(k++)),[x,y]=P([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r]),h=5.5+rnd(k++)*3;o+=`M${x.toFixed(1)} ${(y-h).toFixed(1)}l${(h*.4).toFixed(1)} ${h.toFixed(1)}h${(-h*.8).toFixed(1)}z`}return o})();
const PEAKS=[[-30,-30,11],[-12,-36,13],[-3,-28,8],[12,-32,12],[22,-36,14],[38,-26,11],[44,-34,9],[-36,-22,7]].map(([x,y,h])=>{const [a,b]=P([x,y]);return`<path d="M${a-h} ${b}L${a} ${b-h*1.25}L${a+h} ${b}z" fill="#c9b88c"/><path d="M${a} ${b-h*1.25}L${a+h} ${b}H${a+h*.15}z" fill="#ab9a72"/><path d="M${a-h*.36} ${b-h*.8}L${a} ${b-h*1.25}l${h*.36} ${h*.45}-${h*.2}-${h*.06}-${h*.16} ${h*.18}-${h*.18}-${h*.14}z" fill="#fbf4e1"/>`}).join('');
const LAKE='M88 55c14-14 44-17 66-10 16 5 21 17 14 27-9 13-32 19-54 17-24-2-40-18-26-34z';
/* the lines that people walk. Each site and route has its own */
const WAYS={signal:[[[0,0],[-14,1],[-31,3]]],train:[[[0,0],[18,-1],[37,-2]]],station:[[[0,0],[18,-1],[37,-2],[52,4]]],
  halden:[[[0,0],[4,12],[6,20],[1,32],[-4,41]],[[0,0],[-13,9],[-22,20],[-20,33],[-4,41]]],weather:[[[0,0],[-8,-9],[-15,-20],[-19,-33]]],
  school:[[[0,0],[9,12],[16,22],[25,34]],[[0,0],[15,8],[29,18],[31,28],[25,34]]],keeper:[[[0,0],[10,-9],[20,-19],[30,-31]],[[0,0],[16,-6],[33,-13],[40,-24],[30,-31]]]};
const curve=l=>{const p=l.map(P);let d=`M${p[0].map(n=>n.toFixed(1)).join(' ')}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${(b[0]+(c[0]-a[0])/6).toFixed(1)} ${(b[1]+(c[1]-a[1])/6).toFixed(1)} ${(c[0]-(e[0]-b[0])/6).toFixed(1)} ${(c[1]-(e[1]-b[1])/6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`}return d};
/* where each name goes: x and y from the pin, and which end of the words is fixed */
const TAG={signal:[-11,17,'start'],train:[-2,17,'middle'],halden:[11,4,'start'],weather:[11,5,'start'],school:[11,4,'start'],keeper:[-1,17,'middle'],station:[13,-11,'end']};
const SHORT={signal:'Signal Box',train:'Stopped Train',halden:'Halden',weather:'Station 9',school:'Choir School',keeper:'Keeper’s House',station:'Station One'};
export function mapSVG(s,on,route=0){
  const seen=SITE_ORDER.filter(id=>s.sites[id].seen),[ex,ey]=P([0,0]);
  let ways='';for(const id of seen){if(id===on)continue;ways+=`<path d="${curve(WAYS[id][0])}" fill="none" stroke="#1d2f55" stroke-opacity=".3" stroke-width="1.6" stroke-dasharray="1.5 4" stroke-linecap="round"/>`}
  if(on)WAYS[on].forEach((w,k)=>{const y=k===route;ways+=`<path d="${curve(w)}" fill="none" stroke="${y?'#c2402c':'#1d2f55'}" stroke-opacity="${y?1:.35}" stroke-width="${y?3:1.8}" stroke-dasharray="${y?'7 4.5':'1.5 4.5'}" stroke-linecap="round"/>`});
  const pins=seen.map(id=>{const [x,y]=P(SITES[id].at),q=s.sites[id],R=Object.keys(SITES[id].rooms).length,n=finished(s,id),all=n>=R,[tx,ty,ta]=TAG[id],me=id===on;
    return`<g class="site" data-act="site" data-v="${id}" role="button" tabindex="0" aria-label="${SITES[id].n}, ${q.visits?`${n} of ${R} rooms searched`:'not visited yet'}"><circle cx="${x}" cy="${y}" r="17" fill="#fff" fill-opacity="0"/>${me?`<circle cx="${x}" cy="${y}" r="11.5" fill="none" stroke="#c2402c" stroke-width="2.5"/>`:''}<circle cx="${x}" cy="${y}" r="7.2" fill="${me?'#c2402c':all?'#8c8262':q.visits?'#2f7a73':'#1d2f55'}" stroke="#fbf4e1" stroke-width="2"/>${all?`<path d="m${x-3.4} ${y}2.6 2.7 4.4-5.2" fill="none" stroke="#fbf4e1" stroke-width="1.8"/>`:q.visits?`<path d="M${x} ${y-7.2}A7.2 7.2 0 ${n/R>.5?1:0} 1 ${(x+7.2*Math.sin(n/R*6.283)).toFixed(1)} ${(y-7.2*Math.cos(n/R*6.283)).toFixed(1)}L${x} ${y}z" fill="#ffce6b"/>`:`<circle cx="${x}" cy="${y}" r="2.6" fill="#ffce6b"/>`}<text x="${x+tx}" y="${y+ty}" text-anchor="${ta}" font-size="11.5" fill="${me?'#a92f1d':'#1d2f55'}" stroke="#e9dcb9" stroke-width="3.4" paint-order="stroke" stroke-linejoin="round">${SHORT[id]}</text></g>`}).join('');
  return`<svg class="map" viewBox="0 0 300 274" role="group" aria-label="Map of the valley"><rect width="300" height="274" fill="#e9dcb9"/>
    <path d="M0 226c40-16 70 8 118-2s84-30 122-20 40 8 60 0v70H0z" fill="#dccb9f"/><path d="M0 60c30 6 44 26 84 20M212 40c24 10 52 2 88 14" stroke="#d3c193" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>
    <path d="${LAKE}" fill="#a9c6d6"/><path d="${LAKE}" fill="none" stroke="#7fa3b8" stroke-width="1.3"/><path d="M104 59h16M126 53h20M112 75h24M142 69h12" stroke="#e6eff0" stroke-width="1.7" stroke-linecap="round"/>
    ${PEAKS}<path d="${PINES}" fill="#6f8462"/>
    ${seen.includes('school')?`<g fill="#a58a63"><path d="M172 37h7v7h-7zM182 31h6v13h-6zM203 28h8v9h-8zM214 35h7v8h-7zM170 49h9v6h-9zM209 45h9v7h-9z"/></g>`:''}
    <path d="${curve([[-41,4],[-31,3],[-14,1],[0,0],[18,-1],[37,-2]])}" fill="none" stroke="#1d2f55" stroke-width="4.4"/><path d="${curve([[-41,4],[-31,3],[-14,1],[0,0],[18,-1],[37,-2]])}" fill="none" stroke="#e9dcb9" stroke-width="2.2" stroke-dasharray="5 4"/>
    ${seen.includes('station')?`<path d="${curve([[37,-2],[44,0],[52,4]])}" fill="none" stroke="#1d2f55" stroke-width="4.4"/><path d="${curve([[37,-2],[44,0],[52,4]])}" fill="none" stroke="#e9dcb9" stroke-width="2.2" stroke-dasharray="5 4"/>`:''}
    ${ways}<g><path d="M${ex-9} ${ey+6}v-8l9-7.5 9 7.5v8z" fill="#c2402c" stroke="#fbf4e1" stroke-width="2"/><path d="M${ex-2.5} ${ey+6}v-6h5v6z" fill="#ffce6b"/><text x="${ex}" y="${ey+19}" text-anchor="middle" font-size="11.5" fill="#1d2f55" stroke="#e9dcb9" stroke-width="3.4" paint-order="stroke">Home</text></g>${pins}</svg>`.replace(/(\.\d*?[1-9])0+(?=\D)/g,'$1');
}

/* ---- choosing where to go ---- */
export function trailSheet(ui,s){
  const g=ui.g,o=g.pack,id=o.site,no=tripWhy(s,id||'signal');
  if(!s.has('trailhead'))return ui.sheet('Trail',`<p class="says">Trips start from a trailhead: a gate, a lamp and somewhere to pack.</p>${s.planned('trailhead')?'<p class="soft">Yours is being built.</p>':`<button class="btn wide" data-act="panel" data-v="build">Build a trailhead</button>`}<div style="margin-top:14px">${mapSVG(s,null)}</div>`);
  if(!id)return ui.sheet('Trail',`${mapSVG(s,null)}<p class="says" style="margin-top:12px">${no||'Choose a place on the map.'}</p>`);
  const q=SITES[id],st=standing(s,id),R=Object.keys(q.rooms).length,n=finished(s,id),w=weather(s,id,o.kit),D=draft(s,o),T=D.t,c=gear(T),full=kitWeight(T)+T.coal,trav=travellers(s),have=kits(s);
  const pack=o.packing;let x=mapSVG(s,id,o.route);
  if(!pack){
    x+=`<h3 style="margin-top:14px">${q.n}</h3>${no?`<p class="says bad">${no}.</p>`:''}<p>${q.x}</p><div class="tags" style="margin:10px 0"><span class="tag">${ic('pin')}${q.dist}</span><span class="tag">${ic('temp')}−${Math.abs(q.T)}°</span>${st.visits?`<span class="tag ${n>=R?'':'good'}">${ic(n>=R?'check':'clock')}${n} of ${R} rooms searched</span>`:''}${st.fire&&id==='halden'?`<span class="tag good">${ic('heat')}Boiler lit</span>`:''}${st.left?`<span class="tag good">${ic('weight')}Things left by the door</span>`:''}</div>`;
    if(id==='station'&&s.flags.survey&&!s.ending)x+=`<p class="says">${s.flags.stores?(s.flags.manual?'The stores are there. All three pump halls must be warm at the same moment, and each stays warm for two and a half hours.':'The stores are there. Without the valve manual from the Keeper’s House, the wheel only knows one setting: full.'):'It needs stores from home first. You will find them in Build.'}</p>`;
    if(id==='school'&&s.flags.choir==='half'){const d=s.due.find(d=>d.k==='choir');if(d)x+=`<p class="says">You promised to come back for the big ones. ${days(Math.max(0,d.at-s.t))} left.</p>`}
    return ui.sheet('Trail',x,`<button class="btn wide" data-act="packing" ${no?'disabled':''}>Pack for the trip</button>`);
  }
  x='';if(q.routes.length>1)x+=`<h3>The way there</h3><div class="picks" style="display:grid;gap:8px">${q.routes.map((r,k)=>{const d=draft(s,{...o,route:k}),dg=r.danger&&!st.calm[r.danger]?DANGERS[r.danger].sign:'';return`<button class="pick" style="${k===o.route?'box-shadow:inset 0 0 0 3px var(--red),0 3px 0 var(--red2)':''}" data-act="route" data-v="${k}" aria-pressed="${k===o.route}"><b>${r.n}</b><small>${hrs(d.out)} there. ${list(r.legs.map(([g,l])=>`${l} km ${GROUND_NAMES[g]}`))}.${dg?` <span class="bad">${dg}</span>`:''}</small></button>`}).join('')}</div>`;
  else{const r=q.routes[0],dg=r.danger&&!st.calm[r.danger]?DANGERS[r.danger].sign:'';x+=`<p class="says">${q.n}: ${list(r.legs.map(([g,l])=>`${l} km ${GROUND_NAMES[g]}`))}.${dg?` <span class="bad">${dg}</span>`:''}</p>`}
  x+=`<h3>Who goes</h3><div class="party">${TRAVELLERS.filter(k=>s.people[k]).map(k=>{const on=o.party.includes(k),ok=trav.includes(k);return`<button class="who ${on?'on':''} ${ok?'':'off'}" data-act="who" data-v="${k}" aria-pressed="${on}" ${ok?'':'disabled'}>${face(k)}<b>${PEOPLE[k].n}</b><small>${ok?PEOPLE[k].trade:'Resting'}</small></button>`}).join('')}${o.party.filter(k=>k==='v').map((_,k)=>`<div class="who on">${face('v',k)}<b>Volunteer</b><small>&nbsp;</small></div>`).join('')}</div><p class="soft" style="font-size:14.5px;margin-top:8px">${o.party.filter(k=>k!=='v').map(k=>`${PEOPLE[k].n}: ${PEOPLE[k].trail[0].toLowerCase()+PEOPLE[k].trail.slice(1)}`).join(' ')||'Four people always go, in two pairs.'}</p>`;
  x+=`<h3>What to take <span class="soft" style="font-size:15px">${o.kit.length} of 3</span></h3><div class="kits">${have.map(k=>{const on=o.kit.includes(k.k);return`<button class="kit ${on?'on':''}" data-act="kit" data-v="${k.k}" aria-pressed="${on}" ${k.why&&!on?'disabled':''}><b>${k.n}<span>${k.w} kg</span></b>${k.why&&!on?k.why:k.about}${k.cost&&!k.why?` ${goods(k.cost,s.res)}`:''}</button>`}).join('')}</div>`;
  const cold=Object.values(q.rooms).some(r=>r.cold)&&!st.fire,most=Math.min(30,Math.floor(s.res.coal),c.cap-kitWeight(T));if(s.res.coal>=1||o.coal)x+=`<div class="row"><span style="font-size:27px;line-height:1">${ic('coal')}</span><div><h4>Coal to take</h4><p>${id==='halden'&&!st.fire&&!st.dead?'The boiler there needs 6. ':''}${cold?'Frozen rooms need 1 each.':'For fires on the way.'}${w.more>.05?` A stove burns ${SIT.coal} if you have to sit out a squall.`:''}</p></div>${ui.step('coal','',o.coal,most,'Coal to take')}</div>`;
  const tight=D.stay<1.5,wm=w.l.map(([n,h])=>`${n.startsWith('Edda')?n:n.toLowerCase()} ${hrs(h)}`);
  x+=`<div class="sums"><div class="sum"><b>${hrs(D.out)}</b>there</div><div class="sum"><b>${hrs(D.home)}</b>back, if light</div><div class="sum ${tight?'bad':''}"><b>${D.stay>0?hrs(D.stay):'None'}</b>to search</div></div>
    <p class="soft" style="font-size:14.5px">${w.storm?(w.h>.1?`The storm comes in ${hrs(w.h)}, so that is all the time there is.`:'The storm is here.'):`Good weather for ${hrs(w.h)}${wm.length>1?`: ${list(wm)}`:''}.${w.more>.05?` It could hold ${hrs(w.more)} longer, but nobody can promise it.`:''}`} ${T.sled?`The sled carries ${SLED.cap} kg`:`Four people can carry ${FOOT.cap} kg`}, and ${full?`${full} kg is packed`:'nothing is packed yet'}.${s.res.food<RATIONS?' There is hardly any food to take.':''}</p>`;
  return ui.sheet('Pack',x,`<button class="btn alt" data-act="unpack" aria-label="Back to the map">${ic('back')}</button><button class="btn" style="flex:1" data-act="setoff" ${no||D.stay<=0?'disabled':''}>${no?no:D.stay<=0?'Not enough daylight':'Set off'}</button>`);
}
/* a sensible party and kit to start from */
export function freshPack(s,site,was={}){
  const trav=travellers(s),st=site&&standing(s,site),q=site&&SITES[site],have=kits(s).filter(k=>!k.why).map(k=>k.k),party=trav.slice(0,4);while(party.length<4)party.push('v');
  const need=site?Object.keys(q.rooms).filter(r=>!(st.done[r]||[]).length).map(r=>q.rooms[r]):[],kit=[];
  if(have.includes('rope')&&need.some(r=>r.rope))kit.push('rope');if(have.includes('tools')&&need.some(r=>r.opts.some(o=>o.half==='tools')))kit.push('tools');if(have.includes('tent')&&kit.length<3&&q?.window>9)kit.push('tent');
  let coal=0;if(site){const iced=need.filter(r=>r.cold).length;coal=st.fire?0:site==='halden'&&!st.dead?6+iced:site==='train'?4:iced;if(q.rooms.gallery&&need.includes(q.rooms.gallery))coal++;if(site==='weather'&&need.includes(q.rooms.radio))coal+=6;coal=Math.min(coal,Math.max(0,Math.floor(s.res.coal)))}
  return{site,route:0,party,kit:kit.slice(0,3),coal,packing:false,...was};
}
