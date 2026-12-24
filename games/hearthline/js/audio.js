/* All the sound in the game. There are no recordings: every note, gust and hammer tap is worked out here.
   Three layers: weather and engine that never stop, short sounds when something happens, and music that
   comes and goes. The music gives way as a storm comes near, and it stops while the storm is here. */
import {nextStorm} from './sim.js';
import {blowing} from './trip.js';
const SR=32000,TAU=Math.PI*2,hz=m=>440*2**((m-69)/12),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,seed=n=>{sd=n*7919+13},roll=Math.random;
const mk=s=>new Float32Array(Math.ceil(s*SR));

/* ---- the three things every sound is made of ---- */
/* a note that rings and dies. d is how long it takes to fade to a third */
function ring(o,t0,f,d,a,at=.002){
  if(f>SR*.44)return;const w=TAU*f/SR,c=2*Math.cos(w),k=Math.exp(-1/(d*SR)),A=Math.max(1,at*SR);let y1=-Math.sin(w),y0=0,e=a;
  for(let i=Math.max(0,t0*SR|0),n=0;i<o.length&&e>a*.0008;i++,n++){const y=c*y0-y1;o[i]+=y0*e*(n<A?.5-.5*Math.cos(Math.PI*n/A):1);y1=y0;y0=y;e*=k}
}
/* a tone whose pitch moves. f(p) in hertz and env(p) in 0..1 for p from 0 to 1. harm: strength of each overtone */
function glide(o,t0,len,f,env,a,harm=[1]){
  let ph=0;const s=t0*SR|0,n=len*SR|0;for(let i=0;i<n&&s+i<o.length;i++){const p=i/n;ph+=f(p)/SR;let v=0;for(let k=0;k<harm.length;k++)v+=harm[k]*Math.sin(TAU*ph*(k+1));o[s+i]+=v*a*env(p)}
}
/* breath, snow, steam and cloth: noise with the bottom and the top taken off */
function hiss(o,t0,len,a,lo,hi,env){
  const s=t0*SR|0,n=len*SR|0,kl=1-Math.exp(-TAU*lo/SR);let l=0,h1=0,h2=0;for(let i=0;i<n&&s+i<o.length;i++){const p=i/n,kh=1-Math.exp(-TAU*(typeof hi==='function'?hi(p):hi)/SR),w=rnd()*2-1;l+=(w-l)*kl;h1+=(w-l-h1)*kh;h2+=(h1-h2)*kh;o[s+i]+=h2*a*env(p)}
}
const fall=k=>p=>Math.exp(-p*k)*(1-p),swell=(a,b)=>p=>Math.min(1,p/a)*Math.min(1,(1-p)/b),hump=p=>Math.sin(Math.PI*p);

/* ---- instruments. Each makes one long note, which is then played faster or slower ---- */
const INST={
  /* a piano with felt over the strings */
  felt:{step:4,len:3.6,make(o,f){const B=.0004;for(let k=1;k<13;k++){const g=f*k*Math.sqrt(1+B*k*k),a=.5*k**-1.35*Math.exp(-k*f/2100),d=(.35+1.9*Math.sqrt(180/f))/(1+.5*(k-1));ring(o,0,g,d*.28,a*.55,.006);ring(o,0,g,d,a*.45,.006);if(k<4)ring(o,0,g*1.0007,d*.9,a*.3,.007)}hiss(o,0,.05,.1,90,900,fall(5))}},
  /* a music box */
  box:{step:5,len:2.6,make(o,f){ring(o,0,f,.62,.34);ring(o,0,f*1.002,.5,.12);ring(o,0,f*2.76,.16,.1);ring(o,0,f*5.4,.05,.07);ring(o,0,f*2,.3,.05);hiss(o,0,.012,.05,1800,7000,fall(3))}},
  /* a plucked string: a loop of noise that wears itself smooth */
  pluck:{step:5,len:2.4,make(o,f){const n=SR/f,N=Math.floor(n-.5),fr=n-.5-N,b=new Float32Array(N+1);let l=0;for(let i=0;i<=N;i++){l+=((rnd()*2-1)-l)*.42;b[i]=l*1.5}let i=0,ap=0,px=0;const damp=.9965-Math.min(.012,f/60000),c=(1-fr)/(1+fr);for(let k=0;k<o.length;k++){const j=(i+1)%(N+1),x=(b[i]*.5+b[j]*.5)*damp,y=c*(x-ap)+px;px=x;ap=y;o[k]+=b[i]*.62;b[i]=y;i=j}const A=SR*.002;for(let k=0;k<A;k++)o[k]*=k/A}},
  /* a wooden flute that nobody plays loudly */
  flute:{step:4,len:4,loop:true,make(o,f){f=Math.round(f*4)/4;let ph=0,l=0,h=0;for(let i=0;i<o.length;i++){const t=i/SR,v=Math.sin(TAU*5*t)*.0032;ph+=f*(1+v)/SR;const w=rnd()*2-1;l+=(w-l)*.24;h+=(l-h)*.05;o[i]+=.3*Math.sin(TAU*ph)+.05*Math.sin(TAU*2*ph)+.028*Math.sin(TAU*3*ph)+(l-h)*.022}}},
  /* three people singing one note without words */
  choir:{step:4,len:4,loop:true,make(o,f){
    const F=[[430,95,1],[880,130,.5],[2500,260,.16],[3300,300,.08]],N=2048,q=x=>Math.round(x*4)/4,tab=new Float32Array(N+1);for(let k=1;k*f<4300;k++){let a=0;for(const [c,w,g] of F)a+=g/(1+((k*f-c)/w)**2);a*=k**-.55;const p=k*k*1.7;for(let i=0;i<=N;i++)tab[i]+=a*Math.sin(TAU*k*i/N+p)}let m=0;for(const v of tab)m=Math.max(m,Math.abs(v));
    [[-7,5,0],[2,5.5,2.1],[8,4.75,4.4]].forEach(([c,vib,p0],s)=>{const g=q(f*2**(c/1200));for(let i=0;i<o.length;i++){const t=i/SR,x=(g*t+g*.0035/vib*(1-Math.cos(TAU*vib*t+p0))+s*.31)%1,y=(x<0?x+1:x)*N,k=y|0;o[i]+=(tab[k]+(tab[k+1]-tab[k])*(y-k))/m*.2*(1+.12*Math.sin(TAU*(.25+s*.25)*t+s))}})}},
};

/* ---- one-off sounds ---- */
const bells=(o,t,v=1)=>{for(const [f,d,a] of [[3150,.05,.05],[4380,.06,.06],[5230,.045,.04],[6890,.03,.03]])ring(o,t,f*(1+rnd()*.012),d,a*v)};
const chime=(o,t,m,a=.3,d=.7)=>{const f=hz(m);ring(o,t,f,d,a);ring(o,t,f*1.003,d*.8,a*.4);ring(o,t,f*2.76,d*.22,a*.22);ring(o,t,f*5.4,.05,a*.14)};
const knock=(o,t,f,a)=>{ring(o,t,f,.032,a);ring(o,t,f*2.36,.014,a*.45);hiss(o,t,.02,a*.6,300,3000,fall(4))};
const crunch=(o,t,a)=>{for(let k=0;k<3;k++)hiss(o,t+k*.028+rnd()*.012,.05,a*(.6+rnd()*.6),600+rnd()*500,2600+rnd()*1600,hump)};
/* a steam whistle: three pipes that take a moment to find their pitch */
const whistle=(o,t,len,a)=>{const pitch=k=>p=>k*(p<.12?.93+.07*Math.sin(p/.12*1.57):p>.86?1-.05*(p-.86)/.14:1),e=swell(.07,.16);[311,392,466,623].forEach((k,i)=>glide(o,t,len,pitch(k*(1+i*.0012)),e,a*[.3,.27,.22,.12][i],[1,.22,.1,.05]));hiss(o,t,len,a*.35,700,3600,e)};
const FX={
  tick:[.09,.5,o=>{ring(o,0,1750,.007,.35);ring(o,0,830,.013,.4);hiss(o,0,.006,.2,800,6000,fall(3))}],
  page:[.24,.5,o=>{hiss(o,0,.13,.42,1100,p=>2200+3600*p,hump);hiss(o,.09,.12,.26,1500,5200,hump)}],
  step:[.24,.5,o=>{knock(o,0,310,.4);knock(o,.085,270,.28)}],
  door:[.4,.42,o=>{hiss(o,0,.1,.12,200,1200,hump);ring(o,.1,92,.09,.8);ring(o,.1,147,.05,.4);hiss(o,.1,.05,.5,90,900,fall(4));knock(o,.17,520,.14)}],
  pipe:[.4,.6,o=>{ring(o,0,1480,.075,.2);ring(o,0,2215,.055,.13);ring(o,0,3740,.03,.08);ring(o,0,176,.035,.5);hiss(o,0,.018,.3,900,6000,fall(4))}],
  hiss:[1.2,.5,o=>{hiss(o,0,1.15,.5,2400,p=>9000-4500*p,p=>Math.min(1,p*22)*Math.exp(-p*4.2)*(1-p))}],
  place:[.42,.8,o=>{ring(o,0,150,.055,.8);knock(o,0,392,.4);hiss(o,.02,.22,.3,300,2600,fall(4))}],
  undo:[.3,.5,o=>{glide(o,0,.16,p=>560-250*p,fall(2.4),.32,[1,.2]);hiss(o,0,.14,.14,700,3000,hump)}],
  built:[1.6,.55,o=>{knock(o,0,430,.5);knock(o,.14,460,.55);chime(o,.3,74,.26,.5);chime(o,.33,81,.2,.55)}],
  arrive:[1.9,.5,o=>{[0,.13,.27,.4].forEach((t,k)=>bells(o,t,k%2?.7:1));[0,.24,.47,.72].forEach(t=>crunch(o,t,.14));chime(o,.2,69,.2,.6);chime(o,.44,74,.22,.7)}],
  idea:[1.7,.44,o=>{chime(o,0,81,.24,.4);chime(o,.1,86,.24,.45);chime(o,.2,90,.26,.6)}],
  low:[1.4,.52,o=>{for(const [t,f] of [[0,293.7],[.22,233.1]]){ring(o,t,f,.34,.34,.01);ring(o,t,f*2,.14,.1,.01);ring(o,t,f*.5,.2,.16,.01)}}],
  storm:[4.4,1,o=>{hiss(o,0,3.6,1.1,70,p=>300+900*hump(p),p=>hump(p)**1.4);for(const [k,d,a] of [[1,1.5,.34],[2.01,1,.2],[2.43,.8,.16],[3.02,.5,.1],[4.4,.25,.07]])ring(o,.25,98*k,d,a,.004);ring(o,.25,61,1,.3,.02)}],
  clear:[2.8,.48,o=>{[74,78,81,86].forEach((m,k)=>chime(o,k*.15,m,.2,.7+k*.1));hiss(o,0,2.4,.16,400,1500,p=>(1-p)**2*Math.min(1,p*9))}],
  goal:[2.4,.48,o=>{[69,74,76,78].forEach((m,k)=>chime(o,[0,.17,.34,.51][k],m+12,[.2,.2,.2,.28][k],k===3?.9:.4));ring(o,.51,hz(66),.6,.14,.01);ring(o,.51,hz(62),.7,.14,.01)}],
  light:[3.6,1,o=>{hiss(o,0,1.1,.8,60,p=>180+1700*p,p=>Math.min(1,p*3)*(1-p));ring(o,.35,54,.42,.95,.02);ring(o,.35,81,.3,.4,.02);hiss(o,.35,.5,.5,60,420,fall(4));whistle(o,1.05,1.7,.5)}],
  whistle:[2.6,.8,o=>{whistle(o,0,.42,.45);whistle(o,.62,1.5,.5)}],
  depart:[2.4,.9,o=>{for(let k=0;k<8;k++)bells(o,k*.21,k%2?.7:1);for(let k=0;k<7;k++)crunch(o,.1+k*.27,.13);knock(o,0,240,.3)}],
  danger:[2.4,.9,o=>{ring(o,0,73.4,.75,.6,.01);ring(o,0,77.8,.7,.34,.01);ring(o,0,146.8,.3,.16,.01);hiss(o,0,1.6,.22,120,700,p=>hump(p))}],
  wolves:[4.2,.5,o=>{const w=(t,k,l,a)=>glide(o,t,l,p=>k*(p<.24?.62+.38*Math.sin(p/.24*1.57):p>.72?1-.2*((p-.72)/.28)**1.4:1)*(1+Math.sin(p*l*TAU*5.2)*.006),p=>Math.min(1,p*7)*Math.min(1,(1-p)*3.2),a,[1,.3,.1,.05]);w(0,512,2.4,.24);w(1.15,430,2.5,.16)}],
  ice:[2.2,.8,o=>{for(const [t,f,a] of [[0,900,.3],[.34,640,.24],[.95,1100,.18]]){glide(o,t,.32,p=>f*.16+f*Math.exp(-p*7),fall(3),a,[1,.5,.35,.2,.12]);hiss(o,t,.03,a,900,7000,fall(3))}ring(o,.4,58,.5,.4,.02)}],
  found:[1.5,.48,o=>{[0,.1,.19].forEach(t=>hiss(o,t,.08,.2,700,2600,hump));chime(o,.3,74,.2,.4);chime(o,.42,78,.22,.55)}],
  end:[7,.9,o=>{ring(o,0,49,2.4,.6,.05);ring(o,0,73.4,2,.3,.05);hiss(o,0,5,.25,100,p=>300+1500*p,p=>hump(p));[62,69,74,78,81,86].forEach((m,k)=>chime(o,.6+k*.28,m,.17,1.6));whistle(o,2.6,2.4,.34)}],
  /* work going on in the town */
  hammer:[.5,.3,o=>{knock(o,0,420+rnd()*80,.5)}],axe:[.5,.34,o=>{ring(o,0,168,.05,.5);knock(o,0,620,.4);hiss(o,.01,.1,.2,700,3600,fall(5))}],clink:[.6,.2,o=>{for(const [f,a] of [[1840,.3],[2795,.2],[4120,.12]])ring(o,0,f,.09,a);knock(o,0,300,.2)}],
  crackle:[.4,.3,o=>{for(let k=0;k<4;k++)hiss(o,rnd()*.25,.004+rnd()*.006,.3+rnd()*.5,700,5200,fall(3))}],walk:[.24,.3,o=>crunch(o,0,.5)],jingle:[.4,.9,o=>bells(o,0,1)],
};
const WET={built:.3,arrive:.35,idea:.4,low:.35,storm:.4,clear:.5,goal:.5,light:.35,whistle:.55,danger:.4,wolves:.9,ice:.5,found:.35,end:.6,hammer:.3,axe:.4,clink:.3,jingle:.25};

/* ---- the music ----
   A tune is a line of notes with their lengths in beats, and a chord for each bar. */
const K={C:0,D:2,E:4,F:5,G:7,A:9,B:11},midi=n=>{const m=/^([A-G])([#b]?)(\d)$/.exec(n);return K[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1)};
const chord=c=>{const [a,b]=c.split('/'),m=/^([A-G])([#b]?)(m|sus)?$/.exec(a),r=K[m[1]]+(m[2]==='#'?1:0),q=b?K[b[0]]+(b[1]==='#'?1:0):r;return{root:r,bass:q,third:r+(m[3]==='m'?3:m[3]==='sus'?5:4),fifth:r+7}};
const line=x=>{let t=0;const o=[];for(const w of x.split(/[\s|]+/)){if(!w)continue;const [n,d]=w.split(':');if(n!=='r')o.push([t,midi(n),+d||1]);t+=+d||1}return o};
const TUNES={
  hearth:{beats:3,bpm:86,ch:'D D/F# G D D Bm Asus A G A Bm F#m G A D D',tune:'A4 D5 E5 | F#5:2 E5 | D5:2 B4 | A4:3 | A4 D5 E5 | F#5:2 A5 | E5:3 | r:3 | G5:2 F#5 | E5:2 D5 | B4:2 D5 | A4:3 | A4 D5 E5 | F#5:2 E5 | D5:3 | r:3'},
  snow:{beats:3,bpm:76,ch:'Bm G D A D G D A G D Em F#m G A D D',tune:'F#5:3 | E5 D5 B4 | D5:3 | r:2 E5 | F#5:2 A5 | B5:2 A5 | F#5:3 | E5:3 | D5:2 E5 | F#5:2 D5 | B4:3 | A4:2 B4 | D5:2 E5 | F#5:2 E5 | D5:3 | r:3'},
  lamplight:{beats:4,bpm:66,ch:'G D Em Bm G D/F# A D',tune:'B4 D5 G5:2 | F#5:2 D5:2 | E5 G5 B5:2 | A5 F#5 D5:2 | B4 D5 E5:2 | F#5:2 A5:2 | E5 D5 E5 F#5 | D5:4'},
  still:{beats:4,bpm:58,ch:'D A/C# Bm G D A G D',tune:'F#5:4 | E5:3 C#5 | D5:2 F#5:2 | B4:4 | A4:2 D5:2 | E5:4 | D5:2 B4:2 | D5:4'},
  kettle:{beats:3,bpm:112,ch:'D G D A D G D D G D A Bm D A D D',tune:'D5 F#5 A5 | B5:2 A5 | F#5:2 D5 | E5:3 | D5 F#5 A5 | B5:2 D6 | A5:3 | r:3 | G5:2 B5 | A5:2 F#5 | E5 F#5 E5 | D5:2 B4 | A4 D5 F#5 | E5:2 D5 | D5:3 | r:3'},
  sledge:{beats:4,bpm:92,ch:'Bm Bm G A Bm Bm Em F#m G A Bm Bm',tune:'r:4 | r:4 | F#5:3 E5 | C#5:4 | D5:2 B4:2 | D5:3 B4 | G5:2 E5:2 | C#5:4 | B4 D5 F#5:2 | E5:2 C#5:2 | B4:4 | r:4'},
  ridge:{beats:4,bpm:80,ch:'Em D Bm Bm Em G D A Bm Bm',tune:'r:4 | r:4 | F#5:4 | D5:2 E5:2 | B4:4 | D5:3 E5 | F#5:2 A5:2 | E5:4 | D5:2 C#5:2 | B4:4'},
};
/* write a tune out for some players: a list of [time in seconds, instrument, note, length, loudness] */
export function score(name,o={}){
  const q=TUNES[name],b=60/(q.bpm*(o.pace||1)),B=q.beats,C=q.ch.split(' ').map(chord),n=[],put=(t,i,m,d,v)=>n.push([t*b+(roll()-.5)*.018,i,m,d*b,v*(.88+roll()*.24)]),near=(k,lo)=>{let m=k%12;while(m<lo)m+=12;return m};
  const M=line(q.tune),lead=o.lead||'felt',up=o.up||0;M.forEach(([t,m,d])=>{const on=t%B===0?1:.86;put(t,lead,m+up,d,(o.v??.5)*on);if(o.double)put(t,o.double,m+(o.dup??12),d,(o.dv??.16)*on)});
  C.forEach((c,k)=>{
    const t=k*B,bass=near(c.bass,38),f=near(c.fifth,bass+5),h=near(c.third,54);
    if(o.comp==='waltz'){put(t,'pluck',bass,1.6,.5);for(const s of [1,2])for(const m of [h,near(c.fifth,h)])put(t+s,'pluck',m,.7,.24)}
    else if(o.comp==='walk'){const l=[bass,f,bass+12,f,near(c.third,bass+13),f,bass+12,f];l.forEach((m,j)=>put(t+j*.5,'pluck',m,.8,j%4?.28:.46))}
    else if(o.comp!=='none'){put(t,'felt',bass,B*.95,.34);put(t+1,'felt',f,B*.8,.2);if(B>2)put(t+2,'felt',h,B*.6,.2);if(B>3&&roll()<.5)put(t+3,'felt',near(c.fifth,h),1,.14)}
    if(o.pad)for(const m of [near(c.root,o.padLow||50),near(c.fifth,o.padLow||50),near(c.third,(o.padLow||50)+6)])put(t,o.pad,m,B*1.02,o.pv??.1);
  });
  return{n:n.sort((a,b)=>a[0]-b[0]),len:C.length*B*b+1.5};
}
/* what to play where */
const SETS={
  title:()=>['hearth',{lead:'box',comp:'none',v:.5,pace:.82,pad:'choir',pv:.09}],
  day:s=>pickOne([['hearth',{double:roll()<.5?'box':null}],['snow',{}],['lamplight',{double:'box',dv:.1}],['kettle',{comp:'waltz',lead:roll()<.5?'box':'felt',v:.42}],['kettle',{comp:'waltz',lead:'flute',v:.36}]],s.resolve<38?[1]:null),
  night:s=>pickOne([['still',{lead:'box',v:.5,pad:'choir',pv:.09,comp:'none'}],['lamplight',{pace:.86,lead:'box',v:.42}],['snow',{pace:.84,v:.4}],['still',{lead:'felt',v:.44}],...(s.flags.choir?[['still',{lead:'choir',up:0,v:.2,pad:'choir',pv:.06}],['hearth',{lead:'choir',v:.2,pace:.8}]]:[])]),
  trail:()=>pickOne([['sledge',{lead:'flute',comp:'walk',v:.36}],['ridge',{lead:'flute',comp:'walk',v:.36}],['ridge',{lead:'felt',v:.36}]]),
  thaw:()=>pickOne([['hearth',{pad:'choir',pv:.08,double:'box'}],['kettle',{comp:'waltz',lead:'flute',v:.34,double:'box',dup:0,dv:.16}],['hearth',{lead:'choir',v:.24,comp:'waltz'}]]),
  end:()=>['hearth',{pad:'choir',pv:.13,double:'choir',dup:0,dv:.2,pace:.84}],
};
let lastPick='';
function pickOne(l,only){let c=only?only.map(i=>l[i]):l;const f=c.filter(q=>q[0]!==lastPick);if(f.length)c=f;const q=c[roll()*c.length|0];lastPick=q[0];return q}

export class Sound{
  constructor(ctx){this.o={sound:1,music:1};this.fx=new Map();this.bank=new Map();this.now={};this.at={};this.want='title';this.gust=.5;this.lull=0;this.next=0;if(ctx){this.ctx=ctx;this.build()}}
  /* phones only allow sound after a touch */
  wake(){
    if(!this.ctx){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A||!this.o.sound&&!this.o.music)return;try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}try{this.ctx=new A({latencyHint:'interactive'});this.build()}catch{this.ctx=null;return}this.timer=setInterval(()=>this.tick(),110)}
    if(this.ctx.state!=='running'&&!this.asleep)this.ctx.resume?.().catch(()=>{});
  }
  sleep(on){this.asleep=on;if(!this.ctx)return;(on?this.ctx.suspend?.():this.ctx.resume?.())?.catch?.(()=>{})}
  set(o){this.o={...this.o,...o};if(this.ctx){const t=this.ctx.currentTime;this.out.fxs.gain.setTargetAtTime(this.o.sound?1:0,t,.08);this.out.amb.gain.setTargetAtTime(this.o.sound?1:0,t,.2);this.out.mus.gain.setTargetAtTime(this.o.music?1:0,t,.25)}if(!this.o.music)this.stopTune(.4)}

  build(){
    const c=this.ctx,g=(v,to)=>{const n=c.createGain();n.gain.value=v;if(to)n.connect(to);return n};seed(5);
    const end=c.createDynamicsCompressor();end.threshold.value=-15;end.knee.value=12;end.ratio.value=3.2;end.attack.value=.006;end.release.value=.22;const all=g(.56,c.destination);end.connect(all);
    const O=this.out={end,fxs:g(this.o.sound?1:0,end),amb:g(this.o.sound?1:0,end),mus:g(this.o.music?1:0,end)};
    /* a valley to ring in */
    const L=2.7*c.sampleRate|0,ir=c.createBuffer(2,L,c.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let l=0;for(let i=0;i<L;i++){const p=i/L,w=rnd()*2-1,k=.62-.5*p;l+=(w-l)*k;d[i]=l*Math.exp(-p*6.2)*(i<c.sampleRate*.012?i/(c.sampleRate*.012):1)}}
    const rev=c.createConvolver();rev.buffer=ir;const wet=g(.85,end);rev.connect(wet);O.rev=rev;O.fxWet=g(1);O.fxs.connect(O.fxWet);O.fxWet.gain.value=0;
    O.wetFx=g(this.o.sound?1:0,rev);O.wetMus=g(.3);O.mus.connect(O.wetMus);O.wetMus.connect(rev);
    /* wind, twice: a body and a whistle in the wires */
    const N=4*SR,nb=c.createBuffer(1,N,SR),nd=nb.getChannelData(0);{let a=0,b=0,q=0;const X=SR*.5|0,tmp=new Float32Array(N+X);for(let i=0;i<N+X;i++){const w=rnd()*2-1;a=.997*a+w*.05;b=.96*b+w*.12;q=.7*q+w*.3;tmp[i]=(a*1.6+b+q*.35)*.42}for(let i=0;i<N;i++){const k=i<X?i/X:1;nd[i]=tmp[i]*Math.sqrt(k)+(i<X?tmp[N+i]*Math.sqrt(1-k):0)}}
    const loop=(r=1)=>{const s=c.createBufferSource();s.buffer=nb;s.loop=true;s.playbackRate.value=r;s.start(0,rnd()*3);return s},filt=(type,f,Q,to)=>{const n=c.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=Q;n.connect(to);return n};
    const W=this.wind={g:g(0,O.amb)};W.f=filt('bandpass',420,.55,W.g);W.l=filt('lowpass',1400,.3,W.f);loop().connect(W.l);const H=this.wire={g:g(0,O.amb)};H.f=filt('bandpass',980,16,H.g);loop(1.2).connect(H.f);const H2=this.wire2={g:g(0,O.amb)};H2.f=filt('bandpass',1460,20,H2.g);loop(.9).connect(H2.f);
    /* the engine, breathing */
    const E=this.eng={g:g(0,O.amb)},puff=g(.55,E.g),lo=filt('lowpass',150,.8,puff);loop(.5).connect(lo);const os=c.createOscillator(),od=g(.4,puff.gain);os.frequency.value=.92;os.connect(od);os.start();const steam=filt('highpass',3200,.4,g(.05,E.g));loop(1.5).connect(steam);this.puff=os;
    /* the Line itself: a hum that only wakes at the end of the track */
    const J=this.line={g:g(0,O.amb)};[[55,.5],[110,.32],[165,.14],[220.6,.09],[277.2,.05]].forEach(([f,a])=>{const o=c.createOscillator();o.frequency.value=f;o.connect(g(a,J.g));o.start()});
    /* sled runners on snow */
    const R=this.run={g:g(0,O.amb)};R.f=filt('bandpass',2300,.7,R.g);loop(1.4).connect(R.f);
  }
  to(node,v,k=.6){if(this.now[node]===v)return;this.now[node]=v;const [a,b]=node.split('.');this[a][b][b==='g'?'gain':'frequency'].setTargetAtTime(v,this.ctx.currentTime,k)}
  buf(f,len,ch){const b=this.ctx.createBuffer(1,f.length,SR);b.getChannelData(0).set(f);return b}

  /* ---- short sounds ---- */
  play(k,o={}){
    if(!this.ctx||!this.o.sound||this.ctx.state==='suspended'&&!o.force)return;const q=FX[k];if(!q)return;const c=this.ctx,t=c.currentTime+(o.in||0);if(t-(this.at[k]||-9)<(o.gap??.05))return;this.at[k]=t;
    let b=this.fx.get(k);if(!b){seed(k.length*31+k.charCodeAt(0));const a=mk(q[0]);q[2](a);const n=a.length,e=Math.min(n,SR*.02|0);for(let i=0;i<e;i++)a[n-1-i]*=i/e;b=this.buf(a);this.fx.set(k,b)}
    const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=(o.rate||1)*(o.vary?1+(roll()-.5)*o.vary:1);g.gain.value=q[1]*(o.v??1);s.connect(g);let end=g;if(c.createStereoPanner&&o.pan){const p=c.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);g.connect(p);end=p}
    end.connect(this.out.fxs);const w=WET[k];if(w){const r=c.createGain();r.gain.value=w;end.connect(r);r.connect(this.out.wetFx)}s.start(t);return s;
  }

  /* ---- what the place sounds like. Called a few times a second ---- */
  mood({s,mode,speed=1,wait}){
    if(!this.ctx)return;this.s=s;const st=s.thaw?0:s.storm,out=mode==='trail',at=mode==='site',town=mode==='town'||mode==='title',t=s.trip,lit=!!s.flags.lit&&!s.heat.cold,dig=t&&t.phase==='dig',gale=Math.max(st,(out||at)&&blowing(t)?at?.7:1:0);
    /* gusts: a slow wander with a mind of its own */
    this.gv=(this.gv||0)*.86+(roll()-.5)*.13;this.gust=clamp(this.gust+this.gv*.5+(.5-this.gust)*.02);const g=this.gust,W=(town?.055:out?.13:.115)*(s.thaw>.5?.5:1)+gale*(at?.2:.42);
    this.to('wind.g',W*(.5+g),.7);this.to('wind.f',lerp(300,620,g)+gale*260,.8);this.to('wire.g',(gale*.16+(out?.02:0))*g*g,.5);this.to('wire.f',820+g*420,.9);this.to('wire2.g',gale*.09*(1-g),.6);this.to('wire2.f',1300+g*500,.9);
    const load=s.heat.load||0;this.to('eng.g',town&&lit&&mode!=='title'?(.1+load*.12)*(1-gale*.35):0,.8);if(this.puff)this.puff.frequency.setTargetAtTime(.75+load*.7,this.ctx.currentTime,1);
    const halls=t&&t.site==='station'&&at?t.halls.filter(h=>h>0).length:0,on=s.ending&&s.ending!=='simmer'?.05:0;this.to('line.g',at&&t?.site==='station'?.02+halls*.045+(s.ending?.12:0):town?on:0,1.4);
    const go=out&&t&&!t.ask&&!dig&&!wait;this.to('run.g',go&&t.sled?.035:0,.4);this.go=go?t:null;this.town=town&&!wait&&lit&&mode==='town'?s:null;this.pace=speed;
    /* what kind of music suits this */
    const near=s.thawAt==null&&this.inDays(s)<.7,w=mode==='title'?'title':!lit&&!t?null:s.ending&&!this.ended&&mode!=='town'?'end':out?(gale>.3||t?.ask?null:'trail'):at?(t?.site==='station'&&halls?null:'site'):gale>.05||near?'storm':s.thaw>0?'thaw':s.hour<6.8||s.hour>18.4?'night':'day';
    if(w!==this.want){const was=this.want;this.want=w;const soft=w==='day'&&was==='night'||w==='night'&&was==='day'||w==='thaw'&&was==='end';if(!soft){this.stopTune(w==='storm'?3.5:1.6);this.next=this.time()+(w==='end'?.4:was==='title'?3:2.5+roll()*4)}}
  }
  inDays(s){const q=nextStorm(s.t);return q?q.at-.25-s.t:99}
  time(){return this.ctx?this.ctx.currentTime:0}

  /* ---- many times a second: footsteps, hammers, and the next few notes ---- */
  tick(){
    const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime,s=this.town;
    if(s&&roll()<.5){const p=()=>roll()*1.4-.7,far=.35+roll()*.5;if(s.builders>0&&!(s.storm>.5)&&t>(this.ham||0)){if(!(this.hits>0))this.hits=2+(roll()*4|0);this.play('hammer',{v:far,pan:this.hp??(this.hp=p()),vary:.06});this.hits--;this.ham=t+(this.hits?.26+roll()*.08:1.6+roll()*4);if(!this.hits)this.hp=p()}
      if(!(s.storm>0)&&s.on('woodlot')>0&&s.hour>6&&s.hour<19&&t>(this.ax||0)){this.play('axe',{v:far*.8,pan:-.5,vary:.1});this.ax=t+1.1+roll()*5}if((s.on('workshop')>0||s.on('smelter')>0)&&t>(this.cl||0)){this.play('clink',{v:far*.7,pan:p(),vary:.12});this.cl=t+2.5+roll()*7}
      if(t>(this.cr||0)){this.play('crackle',{v:.3+roll()*.5,vary:.5,gap:.1});this.cr=t+.5+roll()*2.6}}
    const g=this.go;if(g&&t>(this.st||0)){this.foot=!this.foot;this.play('walk',{v:(.5+roll()*.4)*(g.sled?.7:1),pan:this.foot?.16:-.16,vary:.22,gap:.02});if(roll()<.55)this.play('walk',{v:.2+roll()*.2,pan:roll()-.5,vary:.3,in:.12+roll()*.1,gap:0});this.st=t+(.36+roll()*.05)/Math.sqrt(this.pace||1);if(g.sled&&roll()<.75)this.play('jingle',{v:.3+roll()*.4,vary:.08,pan:.3})}
    if(this.o.music)this.music(t);
  }
  music(t){
    if(this.tune){const q=this.tune;if(!q.ready){const k=q.need.pop();if(k){this.sample(...k);return}q.ready=true;q.t0=t+.15;}
      while(q.i<q.n.length&&q.t0+q.n[q.i][0]<t+.5){const [at,i,m,d,v]=q.n[q.i++];this.note(i,m,Math.max(t,q.t0+at),d,v,q.g)}if(t>q.t0+q.len){this.tune=null;this.next=t+(this.want==='trail'?7+roll()*9:this.want==='end'?3:this.want==='title'?9:12+roll()*18);if(this.want==='end')this.ended=true}return}
    if(!this.want||t<this.next)return;
    if(this.want==='site'){this.next=t+2.6+roll()*5.5;const l=[71,74,76,78,81,83],a=l[roll()*l.length|0];if(roll()<.8)this.note('box',a,t+.05,2,.36+roll()*.2,this.solo());if(roll()<.3)this.note('box',l[roll()*l.length|0],t+.5+roll()*.5,2,.3,this.solo());if(t>(this.dr||0)){const [x,y]=[[47,54],[43,50],[40,47],[45,52]][roll()*4|0];this.note('choir',x+12,t+.1,9,.25,this.solo(),2.6);this.note('choir',y+12,t+.4,9,.2,this.solo(),2.6);this.dr=t+9}return}
    if(this.want==='storm'){this.next=t+5+roll()*6;const [x,y]=[[38,45],[38,46],[36,43],[38,45]][roll()*4|0];this.note('felt',x,t+.05,5,.36,this.solo());if(roll()<.6)this.note('felt',y,t+.7+roll()*.5,5,.22,this.solo());if(roll()<.35)this.note('felt',62+[0,3,5][roll()*3|0],t+2+roll(),4,.12,this.solo());return}
    const f=SETS[this.want];if(!f)return;const [name,o]=f(this.s),q=score(name,o),g=this.ctx.createGain();g.gain.value=.9;g.connect(this.out.mus);const need=new Map();for(const [,i,m] of q.n){const b=this.base(i,m);if(!this.bank.has(i+b))need.set(i+b,[i,b])}this.tune={...q,g,i:0,need:[...need.values()],name};
  }
  solo(){return this.one||(this.one=(()=>{const g=this.ctx.createGain();g.gain.value=1;g.connect(this.out.mus);return g})())}
  stopTune(k=1.5){const t=this.time();for(const q of [this.tune?.g,this.one])if(q){q.gain.setTargetAtTime(0,t,k/3);setTimeout(()=>q.disconnect(),k*2500)}this.tune=null;this.one=null;this.dr=0}
  base(i,m){const s=INST[i].step;return Math.round(m/s)*s}
  sample(i,b){const k=i+b;let q=this.bank.get(k);if(!q){const I=INST[i],a=mk(I.len);seed(b);I.make(a,hz(b));if(!I.loop){const n=a.length,e=SR*.25|0;for(let j=0;j<e;j++)a[n-1-j]*=j/e}q=this.buf(a);this.bank.set(k,q)}return q}
  note(i,m,t,d,v,out,slow){
    const c=this.ctx,I=INST[i],b=this.base(i,m),s=c.createBufferSource(),g=c.createGain();s.buffer=this.sample(i,b);s.playbackRate.value=2**((m-b)/12);let e=g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=clamp((m-64)/70+(i==='box'?.12:i==='pluck'?-.1:0),-.5,.5);g.connect(p);e=p}s.connect(g);e.connect(out);
    if(I.loop){const a=slow||(i==='flute'?.11:Math.min(.7,d*.3)),r=slow||(i==='flute'?.16:.55);s.loop=true;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(t+a,t+d-.04));g.gain.setTargetAtTime(0,Math.max(t+a,t+d-.04),r/2.4);s.start(t,roll()*2);s.stop(t+d+a+r*2.6)}
    else{g.gain.setValueAtTime(v,t);if(i==='felt'){g.gain.setValueAtTime(v,t+d*1.15);g.gain.setTargetAtTime(0,t+d*1.15,.28)}s.start(t);s.stop(t+I.len/s.playbackRate.value)}
  }
}
export {FX,INST,SETS};
