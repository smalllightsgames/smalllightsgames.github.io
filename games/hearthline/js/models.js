/* Every model in the town, built from simple shapes. One lot is 2 units wide.
   Buildings face south (towards +z) and world.js turns them to face their street. */
import {Shape,SNOW,reseed,rnd,v3} from './gfx.js';

const IRON='#39424f',DARK='#232a36',BRASS='#d09a45',TIMBER='#5a3f2e',PALE='#8a6748',CREAM='#ead9b5',SLATE='#34405a',BRICK='#9b4b3a',STONE='#77808f',COAL='#1c2029';
const PAINTS=[['#a5402f','#7f2f25'],['#c98d35','#a06c26'],['#4d8079','#3a645f'],['#b8623b','#8f4a2c'],['#6d7fa6','#54638a']];

const smokeAt=[],puff=(x,y,z,k=1)=>smokeAt.push([x,y,z,k]);
/* returns {shape, smoke:[[x,y,z,size]]} */
const make=(n,fn)=>(k=0)=>{reseed(n*31+k*7+1);smokeAt.length=0;const s=new Shape();fn(s,k);return{shape:s,smoke:smokeAt.slice()}};

/* ---- pieces used by several buildings ---- */
function chimney(s,x,y,z,h=.6,w=.17,c=BRICK,sm=1){
  s.box(x,y,z,w,h,w,c).box(x,y+h,z,w+.06,.06,w+.06,'#6d3529').box(x,y+h+.06,z,w*.5,.03,w*.5,DARK);
  s.box(x,y+h+.055,z-w*.2,w+.05,.045,w*.7,SNOW,{s:.06});puff(x,y+h+.1,z,sm);
}
function logs(s,x,y,z,n=4,len=.8,r=.075,ry=0){
  s.at(x,y,z,ry,()=>{for(let row=0,k=n;k>0;row++,k--)for(let i=0;i<k;i++){const o=(i-(k-1)/2)*r*2.05;s.cyl(-len/2,r+row*r*1.75,o,r,len,6,i%2?'#6b4a33':'#7a563b',{lay:'x',top:'#d8b98a',end:'#d8b98a'})}});
}
function crate(s,x,y,z,k=.22,ry=0,c='#9a7347'){s.at(x,y,z,ry,()=>{s.box(0,0,0,k,k,k,c);s.box(0,k*.42,k*.5,k*1.02,k*.16,.012,'#7c5a36').box(k*.5,k*.42,0,.012,k*.16,k*1.02,'#7c5a36')})}
function barrel(s,x,y,z,r=.1,h=.26,c='#7a553a'){s.cyl(x,y,z,r*.86,h*.5,8,c,{r2:r,cap:0}).cyl(x,y+h*.5,z,r,h*.5,8,c,{r2:r*.86,top:'#a07a52'})}
function wheel(s,x,y,z,r,d=.07,c='#7d2f28'){s.cyl(x,y,z-d/2,r,d,12,DARK,{lay:'z',top:c,end:c}).cyl(x,y,z-d/2-.012,r*.3,d+.024,8,BRASS,{lay:'z'})}
function post(s,x,z,h=.7,c=TIMBER){s.box(x,0,z,.06,h,.06,c)}
function fence(s,x0,z0,x1,z1,h=.32,c=PALE){
  const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/.16)),ry=-Math.atan2(z1-z0,x1-x0),L=Math.hypot(x1-x0,z1-z0);
  for(let i=0;i<=n;i++){const t=i/n,j=(rnd()-.5)*.05;s.at(x0+(x1-x0)*t,0,z0+(z1-z0)*t,ry,()=>s.box(0,0,0,.085,h+j,.03,c))}
  s.at((x0+x1)/2,h*.6,(z0+z1)/2,ry,()=>s.box(0,0,.02,L,.04,.02,TIMBER));
}
export function lantern(s,x,z,h=.62){s.box(x,0,z,.045,h,.045,DARK).box(x+.07,h-.03,z,.18,.03,.03,DARK);s.lamp(x+.14,h-.15,z,.034)}

/* ---- the snow train ---- */
export const engine=make(1,s=>{
  const G='#2c4a48',G2='#223a3a',R='#b23a2c';
  s.box(-.05,.24,0,3.3,.14,.74,DARK).box(-1.72,.22,0,.08,.26,.9,R);
  for(const z of [-.4,.4]){for(const x of [-1.25,-.8])wheel(s,x,.17,z,.17);for(const x of [-.15,.42,1])wheel(s,x,.27,z,.27);s.box(.42,.25,z*1.13,1.3,.05,.03,'#b9c0c9')}
  s.cyl(-1.5,.82,0,.4,2.05,14,G,{lay:'x',top:G,end:DARK});
  for(const x of [-.95,-.4,.1])s.cyl(x,.82,0,.412,.05,14,BRASS,{lay:'x'});
  s.cyl(-1.62,.82,0,.42,.32,14,DARK,{lay:'x',end:'#171c25'}).cyl(-1.66,.82,0,.2,.05,10,'#2b3341',{lay:'x',end:IRON}).cyl(-1.7,.82,0,.05,.05,8,BRASS,{lay:'x',end:BRASS});
  s.cyl(-1.42,1.18,0,.13,.42,10,DARK,{r2:.15}).cyl(-1.42,1.58,0,.15,.14,10,DARK,{r2:.25,top:'#0e1118'});puff(-1.42,1.8,0,1.7);
  s.cyl(-.68,1.16,0,.17,.16,10,BRASS,{r2:.15}).lump(-.68,1.32,0,.15,.1,.15,BRASS,{lo:.85}).box(-.1,1.18,0,.22,.13,.2,G2);
  /* cab */
  s.box(1,.38,0,.86,.62,.92,G).box(1,1,0,.86,.4,.92,G2);s.win(.86,1.03,.463,.24,.27);s.win(1.18,1.03,.463,.24,.27);s.win(.86,1.03,-.463,.24,.27,'n');s.win(1.18,1.03,-.463,.24,.27,'n');s.win(1.432,1,0,.5,.3,'e');
  s.box(1,1.4,0,1.06,.06,1.08,DARK).box(1,1.46,0,1.02,.09,1.04,SNOW,{s:.11,tx:.9,tz:.86});
  s.box(.55,.45,0,.02,.36,.5,'#ffb253',{e:2,vary:0});
  /* tender with coal */
  s.box(1.62,.36,0,.38,.5,.86,G).lump(1.62,.86,0,.2,.13,.38,COAL,{rough:.3,lo:.5});
  /* plough */
  const p=(x,y,z)=>v3(x,y,z);
  for(const k of [-1,1]){const a=p(-2.2,.05,0),b=p(-1.72,.05,.62*k),c=p(-1.76,.74,.6*k),d=p(-1.98,.8,0);k>0?s.quad(a,b,c,d,'#cf5136'):s.quad(b,a,d,c,'#cf5136');k>0?s.quad(b,p(-1.7,.05,.5*k),p(-1.74,.74,.5*k),c,'#7a2b21'):s.quad(p(-1.7,.05,.5*k),b,c,p(-1.74,.74,.5*k),'#7a2b21')}
  s.box(-1.86,.98,0,.12,.03,.12,DARK).lamp(-1.86,1,0,.06);
  /* snow lying along the boiler */
  s.at(-.55,1.2,0,()=>s.box(0,0,0,.1,.05,.3,SNOW,{s:.07}));s.box(-1.02,1.185,0,.34,.06,.34,SNOW,{s:.08,tx:.9,tz:.6}).box(.32,1.185,0,.36,.06,.36,SNOW,{s:.08,tx:.9,tz:.6});
});
export const carriage=make(2,s=>{
  s.box(0,.24,0,3.56,.12,.8,DARK);for(const x of [-1.3,-.95,.95,1.3])for(const z of [-.4,.4])wheel(s,x,.17,z,.17,.07,IRON);
  s.box(0,.36,0,3.5,.42,.92,'#8e2f2a').box(0,.78,0,3.5,.44,.92,CREAM).box(0,.76,0,3.53,.04,.95,BRASS);
  for(let i=0;i<7;i++){const x=-1.32+i*.44;s.win(x,.84,.463,.27,.28,'s',{frame:'#8e2f2a',bars:0});s.win(x,.84,-.463,.27,.28,'n',{frame:'#8e2f2a',bars:0})}
  s.win(1.752,.8,-.22,.2,.32,'e',{frame:'#8e2f2a'});s.win(-1.752,.8,.22,.2,.32,'w',{frame:'#8e2f2a'});
  s.door(1.752,.42,.14,.26,.68,'e','#6b231f');s.door(-1.752,.42,-.14,.26,.68,'w','#6b231f');
  s.box(0,1.22,0,3.62,.07,1.04,'#4a5262',{tx:.99,tz:.9}).box(0,1.29,0,3.56,.1,.94,'#4a5262',{tx:.98,tz:.62});
  s.box(0,1.29,0,3.6,.19,1.02,SNOW,{s:[.0,.0,.22,.22],tx:.98,tz:.66});
  s.cyl(.9,1.3,.1,.05,.36,8,DARK,{r2:.05}).cyl(.9,1.64,.1,.09,.04,8,DARK,{r2:.02});puff(.9,1.72,.1,.6);
  for(const x of [-1.86,1.86])s.box(x,.1,0,.16,.05,.4,TIMBER).box(x*.985,.24,0,.1,.05,.46,TIMBER);
});
export const wreck=make(3,s=>{
  s.at(-.8,.36,.1,[1.28,.18,.06],()=>{s.box(0,-.4,0,2.3,.8,.86,'#6f5a45');for(let i=0;i<6;i++)s.box(-.95+i*.38,-.42,.44,.05,.84,.03,'#4c3b2d');s.box(0,.4,0,2.36,.05,.9,DARK);for(const x of [-.8,.8])for(const z of [-.36,.36])wheel(s,x,-.5,z,.16,.06,IRON)});
  s.box(-.8,.62,-.1,1.9,.12,.62,SNOW,{tx:.8,tz:.6}).lump(-.2,.05,.75,.7,.24,.34,SNOW,{floor:0,lo:.86});
  s.at(1.05,.2,.35,[.3,-.7,.35],()=>{s.box(0,0,0,1.1,.5,.7,'#50606e');s.box(0,.5,0,1.14,.05,.74,DARK).box(0,.55,0,1,.08,.6,SNOW,{tx:.86,tz:.8})});
  crate(s,.3,0,.75,.26,.4);crate(s,.62,0,.95,.2,1.1);crate(s,1.5,0,-.45,.24,.2);barrel(s,.05,0,1);barrel(s,1.75,0,.5);
  s.at(-1.7,.1,-.6,[0,.5,.35],()=>s.box(0,0,0,1.3,.05,.05,'#8a93a0'));s.at(1.4,.06,.95,[0,-.4,.1],()=>s.box(0,0,0,1.2,.05,.05,'#8a93a0'));
  for(let i=0;i<7;i++)s.lump(-1.4+rnd()*3,.02,-.8+rnd()*1.7,.12+rnd()*.12,.08,.12,rnd()>.5?'#59636f':'#7c4b38',{d:0,rough:.4,floor:0});
});

/* ---- homes ---- */
const shelter=make(10,(s,k)=>{
  const c=['#c69a58','#b98655','#a99a76'][k%3];
  s.box(0,0,0,1.56,.12,1.3,TIMBER);
  s.gable(0,.3,0,1.44,.72,1.12,c,{over:.16,t:.05,snow:.13,wall:'#a77e48'});
  s.box(0,.12,0,1.44,.2,1.12,'#94713f');
  for(const x of [-.74,0,.74])for(const z of [-1,1]){s.at(x,.18,z*.68,[z*.72,0,0],()=>s.box(0,0,0,.05,.98,.04,TIMBER))}
  s.at(.722,.14,0,Math.PI/2,()=>{s.quad(v3(-.2,0,.02),v3(.2,0,.02),v3(.13,.62,.02),v3(-.13,.62,.02),'#ffd48a',{e:1,vary:0});s.box(-.23,0,.03,.1,.62,.03,'#d8b173',{tx:.5}).box(.23,0,.03,.1,.62,.03,'#d8b173',{tx:.5})});
  s.win(-.35,.16,.575,.2,.15);s.win(.35,.16,.575,.2,.15);s.win(-.35,.16,-.575,.2,.15,'n');
  s.at(-.4,.72,.18,()=>{s.cyl(0,0,0,.045,.55,8,IRON).cyl(0,.55,0,.085,.05,8,DARK,{r2:.02})});puff(-.4,1.34,.18,.7);
  crate(s,.92,0,.45,.2,.3);logs(s,-.95,0,.1,3,.5,.05,Math.PI/2);lantern(s,.9,.68,.55);
});
const house=make(11,(s,k)=>{
  const [c,c2]=PAINTS[k%PAINTS.length],flip=k&1?-1:1;
  s.box(0,0,0,1.56,.12,1.34,STONE).box(0,.12,0,1.48,.72,1.26,c,{top:c2});
  for(const x of [-.74,.74])for(const z of [-.63,.63])s.box(x,.12,z,.07,.72,.07,CREAM);
  s.gable(0,.84,0,1.48,.68,1.26,SLATE,{wall:c,over:.14,snow:.15});
  s.box(0,.82,.64,1.5,.04,.03,CREAM).box(0,.82,-.64,1.5,.04,.03,CREAM);
  s.door(.02*flip,.12,.632,.24,.46,'s','#3f5d5a');s.at(.02*flip,.64,.72,()=>s.box(0,0,0,.42,.035,.2,SLATE).box(0,.035,0,.42,.05,.2,SNOW,{s:.07}));
  s.win(-.45,.36,.632,.24,.28);s.win(.45,.36,.632,.24,.28);s.win(.742,.36,-.26,.24,.28,'e');s.win(.742,.36,.28,.24,.28,'e');s.win(-.742,.36,-.26,.24,.28,'w');s.win(-.742,.36,.28,.24,.28,'w');s.win(-.4,.36,-.632,.24,.28,'n');s.win(.4,.36,-.632,.24,.28,'n');
  s.win(.742,.98,0,.2,.22,'e');s.win(-.742,.98,0,.2,.22,'w');
  chimney(s,-.42*flip,1.2,-.2,.5);
  s.box(-.66*flip,0,.86,.4,.26,.18,'#6b4a33');logs(s,-.66*flip,.0,.86,2,.34,.06);s.lamp(.26*flip,.55,.69,.03);
  s.box(.02*flip,0,.82,.36,.06,.2,STONE);
});
const row=make(12,(s,k)=>{
  s.box(0,0,0,1.86,.12,1.42,STONE);
  for(let i=0;i<3;i++){const x=(i-1)*.6,c=PAINTS[(k+i)%PAINTS.length][0];s.box(x,.12,0,.6,1.12,1.34,c);s.door(x-.12,.12,.672,.2,.42,'s',['#3f5d5a','#6b2b26','#3d4a6b'][i]);s.win(x+.14,.3,.672,.18,.26);s.win(x-.13,.82,.672,.17,.24);s.win(x+.13,.82,.672,.17,.24);s.win(x-.13,.82,-.672,.17,.24,'n');s.win(x+.13,.82,-.672,.17,.24,'n');s.win(x,.3,-.672,.2,.26,'n');s.lamp(x+.01,.6,.72,.024)}
  s.box(0,.7,0,1.84,.04,1.38,CREAM);s.gable(0,1.24,0,1.82,.62,1.34,SLATE,{wall:BRICK,over:.12,snow:.15});
  s.win(.912,.32,.3,.2,.26,'e');s.win(.912,.32,-.3,.2,.26,'e');s.win(.912,.84,.3,.2,.24,'e');s.win(.912,.84,-.3,.2,.24,'e');s.win(-.912,.84,.3,.2,.24,'w');s.win(-.912,.84,-.3,.2,.24,'w');s.win(-.912,.32,0,.2,.26,'w');s.win(.912,1.34,0,.18,.2,'e');s.win(-.912,1.34,0,.18,.2,'w');
  chimney(s,-.6,1.55,-.14,.5,.16);chimney(s,.02,1.55,.1,.44,.16);chimney(s,.62,1.55,-.14,.5,.16);
});

/* ---- food ---- */
const lodge=make(20,s=>{
  const L='#6e4c35',L2='#5c3e2b';
  s.box(-.1,0,-.12,1.44,.1,1.1,STONE);
  for(let i=0;i<5;i++){const y=.1+i*.14,c=i%2?L:L2;s.cyl(-.88,y+.07,.4,.075,1.56,6,c,{lay:'x',top:'#c79f6d',end:'#c79f6d'}).cyl(-.88,y+.07,-.64,.075,1.56,6,c,{lay:'x',top:'#c79f6d',end:'#c79f6d'}).cyl(-.76,y+.07,-.74,.075,1.24,6,c,{lay:'z',top:'#c79f6d',end:'#c79f6d'}).cyl(.56,y+.07,-.74,.075,1.24,6,c,{lay:'z',top:'#c79f6d',end:'#c79f6d'})}
  s.gable(-.1,.78,-.12,1.36,.66,1.08,'#4a5a4b',{wall:L2,over:.18,snow:.15});
  s.door(-.1,.1,.478,.26,.48,'s','#2f5a4b');s.win(-.5,.34,.478,.2,.22);s.win(.3,.34,.478,.2,.22);s.win(.638,.36,-.12,.22,.24,'e');
  s.at(-.1,.98,.5,()=>{for(const k of [-1,1]){s.at(.03*k,0,0,[0,0,-.7*k],()=>s.box(0,0,0,.025,.24,.025,CREAM));s.at(.13*k,.12,0,[0,0,.1*k],()=>s.box(0,0,0,.02,.14,.02,CREAM));s.at(.08*k,.08,0,[0,0,-.1*k],()=>s.box(0,0,0,.02,.12,.02,CREAM))}});
  chimney(s,-.5,1.05,-.3,.5,.18,STONE,.8);
  /* drying rack */
  post(s,.84,.2,.66);post(s,.84,.86,.66);s.box(.84,.62,.53,.04,.04,.8,TIMBER);for(let i=0;i<4;i++)s.box(.84,.26+(i%2)*.06,.3+i*.16,.02,.34-(i%2)*.06,.11,['#b98a5b','#8f6a4c','#a7a29a','#7a5a44'][i]);
  barrel(s,-.72,0,.62);barrel(s,-.5,0,.7,.08,.2);
});
const glasshouse=make(21,s=>{
  const F='#4e6b62';
  s.box(0,0,0,1.74,.22,1.36,BRICK).box(0,.22,0,1.64,.05,1.26,'#4a3526');
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=-.58+i*.39,z=-.4+j*.4;s.lump(x,.34,z,.15,.13+rnd()*.07,.13,['#6fae4f','#4f8f49','#8bbf55','#3f7d4a'][(i+j)%4],{d:0,rough:.25,lo:.7});if((i*3+j)%4===0)for(let q=0;q<3;q++)s.lump(x+(rnd()-.5)*.18,.46,z+(rnd()-.5)*.18,.03,.03,.03,'#e2573a',{d:0})}
  const h=.62,w=1.72,d=1.34,r=.56;
  for(let i=0;i<=5;i++){const x=-w/2+w*i/5;for(const z of [-1,1]){s.box(x,.22,z*d/2,.035,h,.035,F);s.at(x,.22+h,z*d/2,[z*-.875,0,0],()=>s.box(0,0,0,.035,.875,.035,F))}}
  for(const z of [-1,1]){s.box(0,.22+h,z*d/2,w+.05,.04,.045,F);const g=(x0,x1,y0,z0,y1,z1,e)=>z>0?s.quad(v3(x0,y0,z0),v3(x1,y0,z0),v3(x1,y1,z1),v3(x0,y1,z1),'#dfeec0',{e,vary:.1}):s.quad(v3(x1,y0,z0),v3(x0,y0,z0),v3(x0,y1,z1),v3(x1,y1,z1),'#dfeec0',{e,vary:.1});
    for(let i=0;i<5;i++){const a=-w/2+w*i/5+.03,b=a+w/5-.06;if(i%2===(z>0?0:1))g(a,b,.3,z*(d/2-.01),.22+h*.5,z*(d/2-.01),1);if((i+(z>0?1:0))%2)g(a,b,.22+h+.05,z*(d/2-.05),.22+h+r*.5,z*(d/4),1)}}
  s.box(0,.22+h+r-.02,0,w+.08,.05,.07,F).box(0,.24+h+r,0,w*.9,.05,.16,SNOW,{s:.07});
  s.door(.875,.1,0,.3,.62,'e','#4e6b62');lantern(s,.98,.5,.6);barrel(s,-1,0,.4,.1,.24,'#54728a');
  puff(.3,1.5,0,.45);
});

/* ---- materials ---- */
const woodlot=make(30,s=>{
  s.box(-.35,0,-.35,1.06,.05,.9,'#6b563f');
  for(const x of [-.84,.14])for(const z of [-.76,.06])s.box(x,0,z,.07,.7,.07,TIMBER);
  s.gable(-.35,.68,-.35,1.02,.34,.86,'#6a5a45',{over:.12,snow:.13});
  s.box(-.35,.05,-.35,.8,.3,.3,PALE).at(-.35,.36,-.35,()=>s.cyl(0,0,-.012,.2,.024,14,'#b9c2cc',{lay:'z'}));
  logs(s,.62,0,-.45,4,1,.085,Math.PI/2);logs(s,-.4,0,.62,3,.9,.08,.05);
  for(const [x,z,r] of [[.5,.5,.1],[.84,.72,.08],[.24,.84,.07]])s.cyl(x,0,z,r*1.15,.14,7,'#6b4a33',{r2:r,top:'#d8b98a'});
  s.box(-.86,0,.32,.05,.34,.05,TIMBER).box(-.5,0,.32,.05,.34,.05,TIMBER);lantern(s,.24,.12,.6);
  for(let i=0;i<6;i++)s.box(.35+rnd()*.35,.01,.42+rnd()*.35,.05,.02,.03,'#e3c594');
});
const salvage=make(31,s=>{
  fence(s,-.92,-.88,.92,-.88);fence(s,-.92,-.88,-.92,.6);
  s.box(-.5,0,-.45,.7,.52,.6,'#5c6d78').gable(-.5,.52,-.45,.7,.2,.6,'#7c4b38',{over:.08,snow:.1,wall:'#5c6d78'});s.win(-.5,.2,-.145,.24,.2);s.door(-.152,.02,-.45,.2,.42,'e','#7c4b38');
  s.lump(.36,.05,-.3,.5,.36,.42,'#5a6470',{rough:.35,floor:0,d:1});
  const c=['#7c4b38','#8d99a6','#495562','#a36a45','#b8923f'];for(let i=0;i<14;i++)s.at(.36+(rnd()-.5)*.8,.08+rnd()*.28,-.3+(rnd()-.5)*.66,[rnd()*3,rnd()*3,rnd()],()=>s.box(0,0,0,.1+rnd()*.26,.05,.05+rnd()*.1,c[i%5]));
  s.at(.5,.12,.42,[.2,0,.2],()=>wheel(s,0,.12,0,.2,.06,'#7d2f28'));
  /* hoist */
  for(const k of [-1,1])s.at(-.1+k*.24,0,.42,[0,0,k*.22],()=>s.box(0,0,0,.06,1.12,.06,TIMBER));s.box(-.1,1.06,.42,.12,.07,.12,DARK);s.box(-.1,.42,.42,.016,.66,.016,'#b9c2cc').box(-.1,.3,.42,.2,.13,.14,'#8d99a6');
  crate(s,-.72,0,.42,.24,.2);crate(s,-.72,.24,.42,.18,.6);lantern(s,.84,.8,.6);
});
const coalpit=make(32,s=>{
  s.lump(-.1,0,-.2,.95,.2,.8,'#3a4250',{floor:0,rough:.25,d:1});
  s.box(-.15,.02,-.2,.66,.1,.66,TIMBER).box(-.15,.1,-.2,.44,.03,.44,'#07090d');
  for(const x of [-1,1])for(const z of [-1,1])s.at(-.15+x*.32,.08,-.2+z*.32,[z*-.13,0,x*.13],()=>s.box(0,0,0,.07,1.6,.07,TIMBER));
  s.box(-.15,.75,-.2,.5,.05,.5,PALE).box(-.15,1.58,-.2,.3,.08,.3,TIMBER);
  s.cyl(-.15,1.78,-.23,.2,.06,14,IRON,{lay:'z',top:'#7d2f28',end:'#7d2f28'}).box(-.15,.13,-.2,.014,1.6,.014,'#b9c2cc').box(-.15,.32,-.2,.2,.2,.2,IRON);
  s.box(.55,0,-.5,.6,.56,.62,BRICK).gable(.55,.56,-.5,.6,.24,.62,'#4a5262',{over:.08,snow:.12,wall:BRICK});s.win(.55,.2,-.185,.24,.24);s.win(.852,.2,-.5,.22,.24,'e');chimney(s,.7,.7,-.62,.4,.13);
  s.box(.35,.03,.52,1.1,.03,.03,'#8a93a0').box(.35,.03,.74,1.1,.03,.03,'#8a93a0');for(let i=0;i<5;i++)s.box(-.1+i*.23,0,.63,.06,.03,.36,TIMBER);
  s.box(.45,.12,.63,.34,.2,.24,'#7c4b38',{tx:1.15,tz:1.15}).lump(.45,.32,.63,.17,.08,.12,COAL,{rough:.3});for(const x of [.33,.57])wheel(s,x,.1,.63,.06,.3,IRON);
  s.lump(-.62,0,.6,.36,.28,.3,COAL,{floor:0,rough:.3,lo:.5});lantern(s,.0,.36,.6);
});
const smelter=make(33,s=>{
  s.box(-.2,0,-.1,1.2,.1,1.16,STONE).box(-.2,.1,-.1,1.08,.62,1.04,BRICK);
  s.gable(-.2,.72,-.1,1.08,.36,1.04,'#4a5262',{wall:BRICK,over:.1,snow:.12});
  s.box(-.2,.1,.44,.5,.44,.05,'#5e2c23').box(-.2,.12,.462,.36,.3,.03,'#ff9a3c',{e:2,vary:0}).box(-.2,.42,.47,.42,.04,.06,DARK);
  s.win(-.62,.3,.425,.14,.24,'s',{frame:DARK});s.win(.22,.3,.425,.14,.24,'s',{frame:DARK});s.win(.342,.3,-.1,.3,.28,'e',{frame:DARK});s.win(-.742,.3,-.1,.3,.28,'w',{frame:DARK});
  s.cyl(.62,0,-.5,.26,.3,10,STONE,{r2:.24}).cyl(.62,.3,-.5,.21,1.9,10,BRICK,{r2:.13,shade:.1});for(const y of [.7,1.3,1.9])s.cyl(.62,y,-.5,.2-(y-.3)*.042,.06,10,DARK,{cap:0});s.cyl(.62,2.2,-.5,.15,.08,10,'#6d3529',{r2:.16,top:DARK});puff(.62,2.36,-.5,1.9);
  for(let i=0;i<5;i++)s.box(.5+(i%3)*.17,.0+(i>2?.07:0),.35+(i%2)*.14,.15,.06,.1,'#a9b4c2');s.lump(-.66,0,.72,.26,.18,.2,'#6a5247',{floor:0,rough:.35});barrel(s,.86,0,.02);
});

/* ---- learning, travelling, gathering ---- */
const workshop=make(40,s=>{
  s.box(0,0,0,1.64,.1,1.4,STONE).box(0,.1,0,1.56,.66,1.3,'#6d7f8c');s.box(0,.72,0,1.58,.05,1.32,CREAM);
  /* saw-tooth roof with windows in the steep sides */
  for(let i=0;i<3;i++){const z=.65-i*.4333,a=v3(-.82,.77,z),b=v3(.82,.77,z),c=v3(.82,1.2,z-.05),d=v3(-.82,1.2,z-.05),e=v3(-.82,.77,z-.4333),f=v3(.82,.77,z-.4333),u=.085;
    s.quad(a,b,c,d,'#46546a');s.quad(c,f,e,d,'#46546a');s.tri(a,d,e,'#6d7f8c');s.tri(b,f,c,'#6d7f8c');s.at(0,.83,z-.012,[-.116,0,0],()=>{for(const x of [-.52,0,.52])s.win(x,0,0,.42,.27,'s',{frame:'#3b4a55'})});
    s.quad(v3(.83,1.2+u,z-.02),v3(.83,.8+u,z-.44),v3(-.83,.8+u,z-.44),v3(-.83,1.2+u,z-.02),SNOW,{s:.1});s.quad(v3(-.83,1.2,z-.02),v3(.83,1.2,z-.02),v3(.83,1.2+u,z-.02),v3(-.83,1.2+u,z-.02),SNOW,{s:.1})}
  s.win(-.45,.24,.652,.42,.36,'s',{frame:'#3b4a55'});s.win(.45,.24,.652,.42,.36,'s',{frame:'#3b4a55'});s.win(.782,.24,.05,.46,.36,'e',{frame:'#3b4a55'});s.win(-.782,.24,.05,.46,.36,'w',{frame:'#3b4a55'});s.win(.782,.24,-.44,.2,.36,'e',{frame:'#3b4a55'});
  s.door(0,.1,.652,.26,.5,'s','#c98d35');
  s.at(0,.92,.72,()=>{for(let i=0;i<8;i++)s.at(0,0,0,[0,0,i*Math.PI/4],()=>s.box(0,.13,0,.07,.07,.04,BRASS));s.cyl(0,0,-.02,.145,.04,12,BRASS,{lay:'z'}).cyl(0,0,-.026,.055,.052,8,DARK,{lay:'z'})});
  chimney(s,-.6,1,-.45,.55,.16);s.lamp(.2,.62,.71,.03);crate(s,.92,0,.6,.22,.3);barrel(s,-.95,0,.5);
});
const trailhead=make(41,(s,k)=>{
  s.box(-.42,0,-.48,.84,.08,.74,STONE).box(-.42,.08,-.48,.78,.5,.68,'#4d6a76');s.gable(-.42,.58,-.48,.78,.36,.68,SLATE,{wall:'#4d6a76',over:.12,snow:.13});s.win(-.6,.24,-.137,.18,.2);s.door(-.26,.08,-.137,.2,.42,'s','#c98d35');chimney(s,-.66,.8,-.56,.32,.12,STONE,.5);
  /* the gate */
  for(const x of [-.5,.62])s.box(x,0,.5,.1,1.18,.1,TIMBER);s.box(.06,1.14,.5,1.5,.1,.12,TIMBER).box(.06,1.24,.5,1.46,.07,.16,SNOW,{s:.09});s.box(.06,.84,.52,.72,.2,.04,CREAM).box(.06,.89,.545,.54,.025,.01,'#2b3a55').box(.06,.95,.545,.4,.025,.01,'#2b3a55');s.lamp(-.3,1,.5,.04);s.lamp(.42,1,.5,.04);
  for(let i=0;i<3;i++){s.at(.62+i*.13,0,-.72,[-.12,0,0],()=>{s.box(0,0,0,.055,.86,.02,['#b23a2c','#c98d35','#4d8079'][i]).box(0,.86,-.02,.055,.08,.02,['#b23a2c','#c98d35','#4d8079'][i])})}
  sled(s,.5,0,-.18,.5,1);
  if(k)for(let i=0;i<3;i++){const x=-.72+i*.34;s.box(x,0,.12,.26,.2,.24,PALE).gable(x,.2,.12,.26,.1,.24,'#7c4b38',{over:.03,t:.02,snow:.05,wall:PALE});s.box(x,.02,.243,.12,.13,.01,DARK)}
});
export function sled(s,x,y,z,ry,k=1,load=0){
  s.at(x,y,z,ry,k,()=>{
    for(const a of [-.15,.15]){s.box(0,.02,a,.86,.03,.03,TIMBER);s.at(.42,.02,a,[0,0,.8],()=>s.box(.07,0,0,.18,.03,.03,TIMBER));for(const b of [-.3,0,.28])s.box(b,.04,a,.03,.1,.03,TIMBER)}
    for(let i=0;i<5;i++)s.box(-.32+i*.155,.13,0,.1,.022,.36,PALE);
    for(const a of [-.15,.15])s.at(-.4,.13,a,[0,0,.3],()=>s.box(0,0,0,.03,.42,.03,TIMBER));s.box(-.52,.52,0,.03,.03,.36,TIMBER);
    const c=['#b98655','#8f6a4c','#6f7f58','#9aa3ae','#a5402f'];for(let i=0;i<load;i++){const r=i%3,h=i/3|0;s.box(-.22+r*.2,.16+h*.13,(i%2?.04:-.04),.19,.13,.26,c[(i*2+h)%5])}
    if(load)s.box(0,.2+Math.ceil(load/3)*.065,0,.6,.015,.31,'#e0c9a0');
  });
}
/* two lots by two */
export const hall=make(42,(s,k)=>{
  const W='#8c4a37',W2='#743b2c';
  s.box(0,0,0,3.4,.16,2.6,STONE).box(0,.16,0,3.24,1.02,2.42,W,{top:W2});
  for(const x of [-1.62,-.55,.55,1.62])for(const z of [-1.21,1.21])s.box(x,.16,z,.12,1.02,.09,CREAM);
  s.gable(0,1.18,0,3.24,1.3,2.42,SLATE,{wall:W,over:.2,snow:.18});s.box(0,1.14,1.24,3.3,.07,.05,CREAM).box(0,1.14,-1.24,3.3,.07,.05,CREAM);
  for(const x of [-1.1,1.1]){for(const z of [1,-1])s.win(x,.42,1.212*z,.5,.54,z>0?'s':'n')}s.win(0,.42,-1.212,.5,.54,'n');
  for(const z of [-.62,.0,.62])for(const x of [1,-1])s.win(1.622*x,.42,z,.34,.5,x>0?'e':'w');s.win(1.622,1.4,0,.42,.46,'e');s.win(-1.622,1.4,0,.42,.46,'w');
  /* the porch and its clock gable */
  s.box(0,.16,1.32,1.12,1.5,.42,W);s.at(0,1.66,1.32,Math.PI/2,()=>s.gable(0,0,0,.42,.56,1.12,SLATE,{wall:W,over:.1,snow:.13}));
  s.box(0,.16,1.54,.66,.76,.04,CREAM).box(-.155,.16,1.56,.28,.68,.04,'#3f5d5a').box(.155,.16,1.56,.28,.68,.04,'#3f5d5a');s.at(0,.94,1.545,()=>{for(let i=0;i<5;i++){const a=Math.PI*i/5,b=Math.PI*(i+1)/5;s.tri(v3(0,0,.02),v3(Math.cos(a)*.31,Math.sin(a)*.24,.02),v3(Math.cos(b)*.31,Math.sin(b)*.24,.02),'#ffd48a',{e:1,vary:0})}});
  s.cyl(0,1.52,1.52,.25,.05,18,CREAM,{lay:'z'}).cyl(0,1.52,1.535,.21,.05,18,k?'#fff0cf':'#5b6677',{lay:'z',...(k?{e:2}:{})});
  if(k){s.at(0,1.52,1.6,[0,0,-2.18],()=>s.box(0,0,0,.028,.11,.012,DARK));s.at(0,1.52,1.6,[0,0,-1.05],()=>s.box(0,0,0,.02,.17,.012,DARK))}
  s.box(0,.08,1.72,.9,.08,.3,STONE).box(0,0,1.86,1.1,.08,.36,STONE);s.lamp(-.44,.78,1.6,.045);s.lamp(.44,.78,1.6,.045);
  chimney(s,-1.1,1.9,-.35,.75,.24,BRICK,1.1);chimney(s,1.1,1.9,-.35,.75,.24,BRICK,1.1);
});

/* ---- heat ---- */
const accumulator=make(50,s=>{
  s.cyl(0,0,0,.78,.2,14,BRICK,{r2:.76}).cyl(0,.2,0,.68,1.02,16,'#7a8794',{shade:.28}).cyl(0,1.22,0,.68,.2,16,'#7a8794',{r2:.3});for(const y of [.3,.68,1.1])s.cyl(0,y,0,.695,.05,16,BRASS,{cap:0});
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2+.1;s.box(Math.sin(a)*.69,.5,Math.cos(a)*.69,.03,.03,.03,'#a9b4c2')}
  s.cyl(0,1.4,0,.1,.12,8,DARK).box(0,1.33,0,.72,.07,.72,SNOW,{s:.1,tx:.5,tz:.5});
  /* gauge: a tall slot that lights up as it fills */
  s.box(0,.32,.7,.22,.76,.05,DARK).box(0,.36,.73,.1,.68,.02,'#ffb253',{e:3,vary:0});
  s.box(.72,0,.3,.05,1.24,.05,IRON).box(.72,0,-.02,.05,1.24,.05,IRON);for(let i=0;i<7;i++)s.box(.72,.12+i*.17,.14,.03,.03,.32,IRON);lantern(s,-.82,.72,.6);
});
const auxiliary=make(51,s=>{
  s.box(0,0,0,1.5,.08,1.3,STONE);s.cyl(-.2,.08,-.05,.5,1,14,'#7c3a2c',{r2:.47,shade:.25}).cyl(-.2,1.08,-.05,.47,.18,14,'#7c3a2c',{r2:.16});for(const y of [.24,.6,1])s.cyl(-.2,y,-.05,.51-y*.02,.05,14,BRASS,{cap:0});
  s.cyl(-.2,1.2,-.05,.13,.75,10,DARK,{r2:.12}).cyl(-.2,1.93,-.05,.12,.12,10,DARK,{r2:.2,top:'#0e1118'});puff(-.2,2.12,-.05,1.5);
  s.box(-.2,.18,.44,.3,.24,.08,DARK).box(-.2,.21,.485,.2,.15,.02,'#ff9a3c',{e:2,vary:0});
  s.box(.55,.08,-.1,.34,.3,.6,PALE).lump(.55,.38,-.1,.17,.12,.28,COAL,{rough:.3,lo:.5});barrel(s,.5,.08,.45);lantern(s,-.78,.6,.6);
});
const spring=make(52,s=>{
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;s.lump(Math.cos(a)*.66,.04,Math.sin(a)*.58,.2+rnd()*.06,.16+rnd()*.08,.18,STONE,{d:0,rough:.3,floor:0})}
  s.cyl(0,.0,0,.6,.09,14,'#3c8d93',{r2:.6,top:'#63c5bf'});
  s.box(-.05,.05,-.72,.6,.56,.4,'#6d7f8c').gable(-.05,.61,-.72,.6,.26,.4,SLATE,{over:.08,snow:.11,wall:'#6d7f8c'});s.win(-.05,.24,-.512,.2,.2);
  s.at(.24,.2,-.4,[.5,0,0],()=>s.cyl(0,0,0,.06,.5,8,IRON));puff(0,.2,0,1.5);puff(.2,.2,.1,1.1);lantern(s,.8,.62,.6);
});
export const springWild=make(53,s=>{
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;s.lump(Math.cos(a)*.66,.04,Math.sin(a)*.58,.2+rnd()*.06,.16+rnd()*.08,.18,STONE,{d:0,rough:.3,floor:0})}
  s.cyl(0,.0,0,.6,.07,14,'#3c8d93',{r2:.6,top:'#63c5bf'});puff(0,.2,0,1.5);puff(.2,.2,.1,1.1);
});
const windbreak=make(54,s=>{
  for(let i=0;i<13;i++){const z=-.93+i*.155,h=1.02+(rnd()-.5)*.14;s.box(-.05,0,z,.09,h,.145,i%3?PALE:'#7a5a40').box(-.05,h,z,.09,.06,.145,PALE,{tx:.2})}
  s.box(.02,.3,0,.05,.09,1.94,TIMBER).box(.02,.74,0,.05,.09,1.94,TIMBER);for(const z of [-.7,0,.7])s.at(.36,0,z,[0,0,.5],()=>s.box(0,0,0,.06,.9,.06,TIMBER));
  s.lump(-.42,0,0,.44,.44,1.02,SNOW,{floor:0,lo:.86,rough:.14});lantern(s,.3,.86,.7);
});

export const MODELS={shelter,house,row,lodge,glasshouse,woodlot,salvage,coalpit,smelter,workshop,trailhead,hall,accumulator,auxiliary,spring,windbreak};

/* A length of heat main: a hub with an arm towards each side that needs one. a: which arms (n e s w), f: thin feeds to buildings */
export function main(a,f,lagged){
  const s=new Shape(),P=lagged?'#e3cfa4':'#5d6878',Y=.2,r=.1;reseed(a*17+f*5+3);
  const n=[1,2,4,8].filter(b=>a&b).length,D=[[0,-1],[1,0],[0,1],[-1,0]];
  const arm=(d,len,R,c,hot)=>{const [dx,dz]=D[d],L={lay:dx?'x':'z'},go=(o,l,rr,cc,e)=>dx?s.cyl(dx>0?o:-o-l,Y,0,rr,l,8,cc,{...L,e}):s.cyl(0,Y,dz>0?o:-o-l,rr,l,8,cc,{...L,e});
    go(0,len,R,c,0);for(const o of R>.08?[.3,.78]:[.5])go(o,.07,R+.02,lagged?'#a98d5f':'#3f4957',0);
    /* the hot line: a bright seam along the top of the pipe */
    const w=R*.62,m=len/2;dx?s.box(dx*m,Y+R-.012,0,len,.03,w,'#7a5a48',{e:3,vary:0,shade:0}):s.box(0,Y+R-.012,dz*m,w,.03,len,'#7a5a48',{e:3,vary:0,shade:0});
    if(R>.08)for(const o of [.36,.84]){const x=dx*o,z=dz*o;s.box(x,0,z,dx?.07:.3,.1,dx?.3:.07,TIMBER)}};
  for(let d=0;d<4;d++){if(a>>d&1)arm(d,1,r,P,true);else if(f>>d&1)arm(d,1,.055,lagged?P:'#6a7585',true)}
  if(n>2||n<2){s.box(0,.04,0,.34,.32,.34,'#3f4957').box(0,.36,0,.38,.04,.38,BRASS);s.cyl(0,.4,0,.02,.1,6,DARK).cyl(0,.49,0,.09,.025,10,'#b23a2c')}
  else s.lump(0,Y,0,.135,.135,.135,P,{rough:0});
  return s;
}

/* ---- the land ---- */
export function tree(k,far){
  reseed(k*13+5);const s=new Shape();s.shade=0;const n=far?3:4+k%2,H=1.5+k*.22,c=['#1f4247','#1b3a45','#27504c'][k%3];
  s.cyl(0,0,0,.07,.35,6,'#4b3326');
  for(let i=0;i<n;i++){
    const t=i/n,y=.22+t*H*.8,r=(.62-t*.48)*(1+k*.06),h=H*(far?.5:.42),m=far?6:8;
    for(let q=0;q<m;q++){
      const a=q/m*Math.PI*2+i*.4,b=(q+1)/m*Math.PI*2+i*.4,mid=(a+b)/2,R=r*(1+(rnd()-.5)*.24),dr=y-.09-rnd()*.05,top=v3(0,y+h,0),A=v3(Math.cos(a)*r*.86,y+.03,Math.sin(a)*r*.86),B=v3(Math.cos(b)*r*.86,y+.03,Math.sin(b)*r*.86),M=v3(Math.cos(mid)*R*1.12,dr,Math.sin(mid)*R*1.12);
      s.tri(top,M,A,c,{sh:[1.1,.72,.72],vary:.12}).tri(top,B,M,c,{sh:[1.1,.72,.72],vary:.12});
      if(rnd()>.3){const f=.62,u=(p,g)=>p.clone().lerp(top,g).add(v3(0,.022,0));const o=v3(Math.cos(mid)*.02,0,Math.sin(mid)*.02);s.tri(u(top,0).add(o),u(M,.34).add(o),u(A,f).add(o),SNOW,{vary:.05}).tri(u(top,0).add(o),u(B,f).add(o),u(M,.34).add(o),SNOW,{vary:.05})}
    }
  }
  return s;
}
export function rock(k,c='#6c7688'){reseed(k*19+3);const s=new Shape();s.lump(0,0,0,.6,.5,.5,c,{floor:0,rough:.35,lo:.6}).lump(.05,.2,0,.42,.32,.36,SNOW,{rough:.25,lo:.9});return s}
export function seam(k){reseed(k*23+3);const s=new Shape();s.lump(0,0,0,.9,.34,.8,'#3a4250',{floor:0,rough:.35,lo:.6});for(let i=0;i<8;i++)s.lump((rnd()-.5)*1.3,.12+rnd()*.14,(rnd()-.5)*1.1,.18,.12,.16,COAL,{d:0,rough:.4,lo:.5});s.lump(-.3,.22,-.3,.4,.13,.34,SNOW,{rough:.25,lo:.9});return s}
export function foundations(k){reseed(k*29+3);const s=new Shape();for(const [x,z,w,d] of [[0,-.7,1.5,.16],[-.7,0,.16,1.4],[.35,.7,.8,.16],[.7,-.35,.16,.7]])s.box(x,0,z,w,.16+rnd()*.14,d,STONE).box(x,.2,z,w*.9,.06,d*.9,SNOW);s.box(-.2,0,.1,.3,.1,.3,'#8a93a0');return s}
export function telegraph(){const s=new Shape();s.box(0,0,0,.07,2.1,.07,'#4b3a30').box(0,1.86,0,.06,.06,.66,'#4b3a30').box(0,1.66,0,.06,.06,.5,'#4b3a30');for(const z of [-.28,-.1,.1,.28])s.box(0,1.92,z,.04,.07,.04,'#a9c7cf');s.box(0,2.1,0,.09,.04,.09,SNOW);return s}


/* ---- people, dogs and the things they leave about. All of them face +x. ---- */
const COATS=['#b5442f','#d39a35','#3f7f78','#6b7fb0','#8a5a86','#7d8a4a'],HATS=['#e9dcc0','#b5442f','#d39a35','#3b4d73','#4d8079','#e9dcc0'];
export function person(k,o={}){
  reseed(k*41+7);const s=new Shape(),c=COATS[k%6],h=HATS[k%6],skin=['#f0c39c','#8a5a3f','#e2ad82','#b67d57'][k%4];s.shade=.12;
  for(const z of [-.05,.05])s.box(0,0,z,.09,.14,.07,'#2f2a33');
  s.cyl(0,.1,0,.135,.27,7,c,{r2:.09,shade:.22});s.cyl(0,.33,0,.1,.045,7,h,{r2:.095});
  s.lump(.012,.445,0,.088,.095,.086,skin,{d:1,rough:0,lo:.9});s.cyl(-.008,.46,0,.1,.055,8,h,{r2:.094}).cyl(-.008,.515,0,.092,.06,8,h,{r2:.04}).lump(-.01,.595,0,.032,.032,.032,'#f4ecd8',{d:0});
  for(const z of [-1,1])s.at(0,.33,z*.105,[z*-.28,0,o.reach?1.1:.12],()=>s.box(0,-.17,0,.058,.17,.058,c));
  if(o.pack)s.box(-.13,.2,0,.09,.17,.15,'#8a6a45').box(-.13,.37,0,.1,.05,.18,'#d8c49a');
  if(o.lamp){s.box(.16,.08,.13,.05,.075,.05,'#ffce7a',{e:2,vary:0}).box(.16,.155,.13,.06,.02,.06,'#2b2a30')}
  return s;
}
export function dog(k){
  reseed(k*17+3);const s=new Shape(),c=['#59626f','#8d7a64','#3d434d','#a9a29a','#6f5a48'][k%5],w='#e9e4da';s.shade=.1;
  for(const x of [-.11,.11])for(const z of [-.04,.04])s.box(x,0,z,.035,.12,.035,w);
  s.box(0,.1,0,.32,.12,.12,c,{tx:.95,tz:.8}).box(0,.09,0,.28,.03,.1,w).box(.17,.18,0,.11,.11,.1,c,{tx:.85,tz:.8}).box(.24,.185,0,.07,.05,.055,w).box(.277,.205,0,.012,.02,.02,'#16181d');
  for(const z of [-.032,.032])s.box(.15,.28,z,.03,.045,.022,c,{tx:.4,tz:.4});s.at(-.16,.2,0,[0,0,.9],()=>s.box(0,0,0,.045,.13,.045,w,{tx:.6,tz:.6}));return s;
}
export function snowman(scarf){
  const s=new Shape();s.lump(0,.14,0,.22,.2,.22,SNOW,{rough:.04,lo:.86}).lump(.03,.42,0,.155,.15,.155,SNOW,{rough:.04,lo:.86}).lump(.07,.63,0,.11,.11,.11,SNOW,{rough:.03,lo:.86});
  s.at(.08,.72,0,[0,0,-.18],()=>s.cyl(0,0,0,.09,.1,8,DARK,{r2:.1}).cyl(0,.0,0,.13,.015,8,DARK));s.box(.18,.62,0,.1,.025,.025,'#e2763a');for(const z of [-.035,.035])s.box(.165,.67,z,.02,.02,.02,COAL);
  for(const z of [-1,1])s.at(.03,.42,z*.13,[z*1.1,0,0],()=>s.box(0,0,0,.018,.24,.018,TIMBER));if(scarf)s.cyl(.05,.52,0,.125,.05,8,'#c33f2e',{r2:.115}).box(.14,.38,.05,.02,.16,.05,'#c33f2e');return s;
}
export function pond(){
  const s=new Shape();s.shade=0;for(let i=0;i<20;i++){const a=i/20*6.283,b=(i+1)/20*6.283;s.tri(v3(0,.0,0),v3(Math.cos(b)*1.55,0,Math.sin(b)*.72),v3(Math.cos(a)*1.55,0,Math.sin(a)*.72),i%3?'#a9cde4':'#bcdcee',{vary:.05})}
  s.shade=.2;for(let i=0;i<9;i++){const a=Math.PI*(1.08+i/8*.84);s.box(Math.cos(a)*1.68,-.05,Math.sin(a)*.86,.04,.3,.04,TIMBER)}for(let i=0;i<8;i++){const a=Math.PI*(1.08+i/8*.84),b=Math.PI*(1.08+(i+1)/8*.84),x0=Math.cos(a)*1.68,z0=Math.sin(a)*.86,x1=Math.cos(b)*1.68,z1=Math.sin(b)*.86;s.at((x0+x1)/2,.2,(z0+z1)/2,-Math.atan2(z1-z0,x1-x0),()=>s.box(0,0,0,Math.hypot(x1-x0,z1-z0),.03,.03,PALE))}
  for(const x of [-1.62,1.62])lantern(s,x,.1,.6);return s;
}
/* poles and planks round a building that is going up */
export function scaffold(w=1){
  const s=new Shape(),a=.86*w,b=.8*w,h=1.15*(w>1?1.5:1);for(const x of [-a,a])for(const z of [-b,b])s.box(x,0,z,.05,h,.05,PALE);
  for(const y of [h*.45,h*.92]){s.box(0,y,b,a*2.1,.035,.09,'#c79f6d').box(0,y,-b,a*2.1,.035,.09,'#c79f6d').box(a,y,0,.09,.035,b*2.1,'#c79f6d').box(-a,y,0,.09,.035,b*2.1,'#c79f6d')}
  for(const k of [-1,1])s.at(k*a*.5,h*.22,b+.03,[0,0,k*.9],()=>s.box(0,-.4*w,0,.03,.8*w,.03,PALE));crate(s,a+.2,0,b*.2,.22,.4);logs(s,-a-.12,0,.1,2,.5,.06,Math.PI/2);return s;
}
export function lampPost(){const s=new Shape();s.box(0,0,0,.24,.08,.24,STONE).box(0,.08,0,.06,1.05,.06,IRON).box(0,1.12,0,.2,.03,.2,DARK).box(0,1.15,0,.15,.2,.15,'#ffce7a',{e:2,vary:0});for(const x of [-.075,.075])for(const z of [-.075,.075])s.box(x,1.15,z,.022,.2,.022,DARK);s.box(0,1.35,0,.22,.1,.22,BRASS,{tx:.3,tz:.3}).cyl(0,1.45,0,.03,.03,6,BRASS);return s}
export function bell(){const s=new Shape();for(const x of [-.26,.26])s.box(x,0,0,.07,.84,.07,TIMBER);s.box(0,.8,0,.72,.07,.1,TIMBER).box(0,.87,0,.68,.05,.12,SNOW);s.cyl(0,.42,0,.17,.2,10,BRASS,{r2:.11}).cyl(0,.62,0,.11,.1,10,BRASS,{r2:.05}).box(0,.36,0,.05,.07,.05,DARK).box(0,.71,0,.03,.1,.03,DARK);return s}
export function lemon(){reseed(77);const s=new Shape();s.cyl(0,0,0,.15,.22,10,'#b9703c',{r2:.2,top:'#4a3526'});s.box(0,.2,0,.04,.32,.04,TIMBER);for(const [x,y,z,r] of [[0,.62,0,.24],[.14,.56,.08,.16],[-.13,.6,-.07,.17],[.02,.8,.02,.16]])s.lump(x,y,z,r,r*.85,r,'#3f7d4a',{rough:.2,lo:.6});for(const [x,y,z] of [[.2,.55,.17],[-.16,.5,.17],[.05,.66,.25],[-.25,.62,.02],[.24,.68,-.02]])s.lump(x,y,z,.045,.055,.045,'#f2cf3f',{d:0,rough:0});return s}
/* four corners of a lot, to show where you are pointing */
export function corners(w=1,c='#ffd27a'){const s=new Shape();s.shade=0;const a=.94*w+(w-1)*.06,L=.42,t=.075;for(const x of [-1,1])for(const z of [-1,1])s.box(x*(a-L/2),0,z*a,L,.03,t,c,{e:2,vary:0}).box(x*a,0,z*(a-L/2),t,.03,L,c,{e:2,vary:0});return s}
