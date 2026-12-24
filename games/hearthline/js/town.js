/* Turns the state of the town into things you can see. Reads the state, never changes it. */
import {T,U,paint,mesh,Shape,hue,v3} from './gfx.js';
import {World,X,Z,LOT,lotAt,M} from './world.js';
import {Folk} from './folk.js';
import {BUILDINGS as B} from './data.js';
import {N,FEATURES as F} from './map.js';

const D4=[[0,-1],[1,0],[0,1],[-1,0]],RY=[Math.PI,Math.PI/2,0,-Math.PI/2],key=(i,j)=>i+','+j,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const has=(l,i,j)=>l.some(q=>q[0]===i&&q[1]===j);
const WIN={glasshouse:'#e6f28e',workshop:'#ffd27c'};

/* which way a building should look: towards its street, and towards you if it can */
export function facing(s,type,i,j,w=B[type].size||1){
  if(type==='windbreak'||type==='spring'||type==='accumulator')return 0;let best=0,top=-1;
  for(const d of [2,3,1,0]){const [x,y]=D4[d];let v=[.2,.5,1,.8][d];for(let k=0;k<w;k++){const a=x>0?i+w:x<0?i-1:i+k,b=y>0?j+w:y<0?j-1:j+k;if(s.mains[key(a,b)]!==undefined)v+=3/w;const o=s.at(a,b);if(o||has(F.forest,a,b)||has(F.rocks,a,b))v-=2.4/w;if(b===F.rail)v+=.6/w}if(v>top){top=v;best=d}}
  return RY[best];
}
const model=(b,s)=>b.type==='engine'?M.engine():b.type==='carriage'?M.carriage():M.MODELS[b.type](b.type==='hall'?+s.keeps.includes('clock'):b.type==='trailhead'?+s.sled:b.id%5);

export class TownView{
  constructor(canvas,o={}){
    this.w=new World(canvas,o);this.things=new Map();this.pipes=new Map();this.extra=new Map();this.folk=new Folk(this.w.scene);this.ghost=null;this.bits=[];this.sig='';this.max=o.people||30;
    this.group=new T.Group();this.w.scene.add(this.group);
    const wreck=mesh(M.wreck().shape);wreck.position.set(X(F.wreck.i+.5),.02,Z(F.wreck.j));this.w.scene.add(wreck);
    this.pick_=mesh(M.corners(1),paint(),{cast:false,receive:false});this.pick_.visible=false;this.w.scene.add(this.pick_);
    /* a mark on every lot where something could go */
    const g=new Shape();g.shade=0;g.box(0,0,0,.5,.03,.5,'#ffffff',{e:0,vary:0});this.dots=new T.InstancedMesh(g.geo(),new T.MeshBasicMaterial({transparent:true,opacity:.85,depthWrite:false}),N*N);this.dots.count=0;this.dots.frustumCulled=false;this.dots.renderOrder=5;this.w.scene.add(this.dots);
    const wg=new Shape();wg.shade=0;wg.box(0,0,0,1.8,.02,1.8,'#ffffff',{vary:0});this.wash=new T.InstancedMesh(wg.geo(),new T.MeshBasicMaterial({transparent:true,opacity:.35,depthWrite:false}),12);this.wash.count=0;this.wash.frustumCulled=false;this.wash.renderOrder=4;this.w.scene.add(this.wash);
    this.makeSparks();
  }
  /* ---- match the scene to the state ---- */
  sync(s,snap){
    this.s=s;const seen=new Set();
    for(const b of s.b){
      const ry=b.ry??=facing(s,b.type,b.i,b.j),k=`${b.type}|${b.type==='hall'?s.keeps.includes('clock'):b.type==='trailhead'?s.sled:''}|${ry}`;seen.add(b.id);let q=this.things.get(b.id);
      if(q&&q.k!==k){this.group.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();this.things.delete(b.id);q=null}
      if(!q){
        const d=model(b,s),mt=paint({win:WIN[b.type]}),m=mesh(d.shape,mt),w=b.w||1,h=b.h||1;m.position.set(X(b.i+(w-1)/2),.02,Z(b.j+(h-1)/2));m.rotation.y=ry;this.group.add(m);
        const c=Math.cos(ry),n=Math.sin(ry);q={k,m,u:mt.u,b,w,smoke:d.smoke.map(([x,y,z,r])=>[m.position.x+x*c+z*n,y+.02,m.position.z-x*n+z*c,r]),snow:1,win:0,hot:0,rise:b.left?.1:1,born:this.w.t};q.u.uRise.value=q.rise;this.things.set(b.id,q);this.stale=true;
      }
      q.b=b;const busy=b.left>0||!!b.up;if(busy&&!q.poles){q.poles=mesh(M.scaffold(b.type==='hall'?1.7:1),paint());q.poles.position.copy(q.m.position);q.poles.rotation.y=ry;if(b.type==='engine')q.poles.scale.set(1.9,1,.8);this.group.add(q.poles);this.stale=true}
      if(!busy&&q.poles){this.group.remove(q.poles);q.poles.geometry.dispose();q.poles=null;this.stale=true}
    }
    for(const [id,q] of this.things)if(!seen.has(id)){this.group.remove(q.m);if(q.poles)this.group.remove(q.poles);q.m.geometry.dispose();this.things.delete(id);this.stale=true}
    this.syncPipes(s);this.syncExtras(s);
    const sig=s.b.map(b=>`${b.id}${b.near?1:0}${b.left?0:1}${b.heat>=1?2:b.heat>0?1:0}`).join()+'|'+Object.keys(s.mains).map(k=>k+s.mains[k]>=1).length+'|'+s.hot.size+'|'+!!s.flags.lit+s.huddle+(s.flags.pond||0)+(s.heat.cold?1:0);
    if(sig!==this.sig||snap){this.sig=sig;this.dirtyHeat=true}
    if(snap){this.paint(true);for(const q of this.things.values())this.settle(q,1e3)}
    this.doors=this.findDoors(s);this.folk.plan(s,this.doors);
  }
  syncPipes(s){
    const want=new Map(),e=s.b[0],car=s.b[1],joined=(i,j)=>s.mains[key(i,j)]!==undefined;
    for(const k in s.mains){const [i,j]=k.split(',').map(Number);let a=0,f=0;D4.forEach(([x,y],d)=>{const o=s.at(i+x,j+y);if(joined(i+x,j+y)||o===e||o===car)a|=1<<d;else if(o&&(B[o.type].heat||B[o.type].touch)&&!o.left)f|=1<<d});want.set(k,`${a}.${f}.${s.lagged[k]?1:0}`)}
    for(const [k,q] of this.pipes)if(want.get(k)!==q.v){this.group.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();this.pipes.delete(k)}
    for(const [k,v] of want){if(this.pipes.has(k))continue;const [a,f,l]=v.split('.').map(Number),[i,j]=k.split(',').map(Number),mt=paint({hot:0}),m=mesh(M.main(a,f,!!l),mt,{cast:false});m.position.set(X(i),0,Z(j));this.group.add(m);const old=this.pipeHeat?.get(k)||0;this.pipes.set(k,{m,v,u:mt.u,hot:old});mt.u.uHot.value=old;this.stale=true}
  }
  /* small things that turn up as the story goes on */
  syncExtras(s){
    const put=(k,on,fn,x,z,ry=0,y=.1)=>{const o=this.extra.get(k);if(on&&!o){const m=mesh(fn(),paint());m.position.set(x,y,z);m.rotation.y=ry;this.group.add(m);this.extra.set(k,m);this.stale=true}else if(!on&&o){this.group.remove(o);this.extra.delete(k)}},f=s.flags,R=Z(F.rail);
    put('snowman'+(f.snowman||0),!!f.snowman,()=>M.snowman(f.snowman===2),X(4.5),R+.98,-1.1,.12);if(f.snowman===2)put('snowman1',false);
    put('pond',!!f.pond,()=>M.pond(),X(7.5),R,0,.17);put('lamp',s.keeps.includes('lamp'),()=>M.lampPost(),X(2)+.35,R+.62);put('bell',s.keeps.includes('bell'),()=>M.bell(),X(2)-.55,R+.62);
    put('lemon',s.keeps.includes('lemon'),()=>M.lemon(),X(5.5)+.2,R+.92);
    for(const [i,j] of F.old){const m=this.w.things.get('old'+key(i,j))?.m;if(m)m.visible=!s.at(i,j)&&s.mains[key(i,j)]===undefined}for(const [i,j] of F.seam){const m=this.w.things.get('seam'+key(i,j))?.m;if(m)m.visible=!s.at(i,j)}
    if(!this.wild){this.wild=mesh(M.springWild().shape,paint());this.wild.position.set(X(F.spring[0]),.04,Z(F.spring[1]));this.group.add(this.wild)}this.wild.visible=!s.at(...F.spring);
  }
  /* the spot outside each front door */
  findDoors(s){
    const D=new Map();for(const b of s.b){const q=this.things.get(b.id);if(!q)continue;const ry=b.type==='engine'||b.type==='carriage'?0:b.ry,dx=Math.round(Math.sin(ry)),dz=Math.round(Math.cos(ry)),w=(b.w||1),h=(b.h||1),x=q.m.position.x+dx*(w*.95),z=q.m.position.z+dz*(h*.95);let lot=lotAt(q.m.position.x+dx*(w*LOT/2+.6),q.m.position.z+dz*(h*LOT/2+.6));lot=[clamp(lot[0],0,N-1),clamp(lot[1],0,N-1)];D.set(b.id,{x,z,dx,dz,lot})}
    return D;
  }
  /* warmth on the ground and walls */
  paint(snap){
    const s=this.s,S=[],G=[];this.dirtyHeat=false;this.painted=this.w.t;
    this.w.paintHeat(add=>{
      for(const b of s.b){const q=this.things.get(b.id),x=q.m.position.x,z=q.m.position.z,w=b.w||1,on=!b.left&&b.near&&b.heat>0&&(b.type!=='engine'||!s.heat.cold);add(x,z,1.5*w,2,b.left?.55:.4);
        if(on&&(B[b.type].heat||b.type==='engine'||B[b.type].touch)){const k=b.heat>=1?1:.7,r=b.type==='engine'?2.3:b.type==='hall'?2.5:b.type==='carriage'?1.9:1.5;add(x,z,r*1.25,0,.95*k,.3);add(x,z,r*2.1,1,.62*k);const c=Math.sin(q.m.rotation.y),e=Math.cos(q.m.rotation.y);G.push([x+c*w*.55,.5,z+e*w*.55,1.4*Math.sqrt(w),WIN[b.type]||'#ff9a3d',.34*k])}
        else if(!b.left&&!B[b.type].heat&&b.type!=='windbreak'&&b.type!=='engine'){add(x+.6,z+.6,1.5,1,.34);G.push([x+.7,.6,z+.6,.8,'#ff9a3d',.3])}}
      for(const k of Object.keys(s.mains)){const [i,j]=k.split(',').map(Number),hot=s.hot.has(k)&&!s.heat.cold;add(X(i),Z(j),1.2,2,.5);if(hot){add(X(i),Z(j),1.35,0,.8,.1);add(X(i),Z(j),1.7,1,.16)}}
      for(let i=0;i<N;i++)add(X(i),Z(F.rail)+.7,1.3,2,.28);if(s.keeps.includes('lamp')){add(X(2)+.35,Z(F.rail)+.62,1.8,1,.3);G.push([X(2)+.35,1.3,Z(F.rail)+.62,.85,'#ffb253',.42])}
      if(s.flags.pond){for(const x of [-1.6,1.6]){add(X(7.5)+x,Z(F.rail)+.1,1.5,1,.34)}}
      if(!s.at(...F.spring))add(X(F.spring[0]),Z(F.spring[1]),1.3,0,.95,.4);
    },snap);
    this.w.setGlow(G);this.puffs();
  }
  puffs(){
    const s=this.s,l=[];for(const b of s.b){if(b.left)continue;const q=this.things.get(b.id);let a=b.type==='engine'?(s.flags.lit&&!s.heat.cold?.45+.55*s.heat.load:0):b.type==='woodlot'||b.type==='trailhead'||b.type==='lodge'||b.type==='salvage'?.7:!b.near&&B[b.type].heat?0:b.type==='smelter'?(b.on?1:0):b.heat>=1||!B[b.type].heat?.9:b.heat>0?.5:0;if(s.heat.cold&&B[b.type].heat)a=0;if(a>.05)for(const [x,y,z,r] of q.smoke)l.push([x,y,z,r*(.6+.4*a),B[b.type].soot?1:b.type==='engine'?.35:b.type==='coalpit'?.3:0,a])}
    if(this.wild?.visible&&s.flags.lit)l.push([this.wild.position.x,.2,this.wild.position.z,1.4,0,.8]);this.w.setSmoke(l);
  }
  /* ease one building towards how it should look */
  settle(q,dt){
    const s=this.s,b=q.b,k=1-Math.exp(-dt*1.6),lit=b.type==='engine'?!!s.flags.lit&&!s.heat.cold:!b.left&&(B[b.type].heat?b.near&&b.heat>0&&!s.heat.cold:true),night=U.uNight.value,warm=lit&&(B[b.type].heat||B[b.type].touch||b.type==='engine');
    const asleep=b.heat<=.12&&B[b.type].heat&&b.heat>0;q.win+=((lit?(asleep?.12:b.heat>=1||!B[b.type].heat?1:.55)*(.42+.58*night):0)-q.win)*k;q.snow+=((warm?0:1)-q.snow)*(1-Math.exp(-dt*.7));q.hot+=((lit&&b.type!=='accumulator'?1:b.type==='accumulator'?clamp(s.acc/Math.max(60,s.heat.tank)):0)-q.hot)*k;
    const up=b.left?.1+.86*(1-b.left/b.all):1;q.rise+=(up-q.rise)*(1-Math.exp(-dt*4));let rise=q.rise;if(q.pop){const t=this.w.t-q.pop;if(t>.7)q.pop=0;else rise*=1+Math.sin(t*9)*.09*Math.exp(-t*5)}
    q.ice=(q.ice||0)+((b.frozen?1:0)-(q.ice||0))*k;q.u.uFrost.value=q.ice;q.u.uWinAmt.value=q.win;q.u.uSnow.value=q.snow;q.u.uHot.value=q.hot;q.u.uRise.value=rise;
  }
  frame(dt,o){
    const s=this.s,w=this.w;if(!s)return;for(const q of this.things.values())this.settle(q,dt);
    this.pipeHeat=this.pipeHeat||new Map();for(const [k,q] of this.pipes){const on=s.hot.has(k)&&!s.heat.cold?1:0;q.hot+=(on-q.hot)*(1-Math.exp(-dt*2.2));q.u.uHot.value=q.hot;q.u.uGhostAmt.value=s.mains[k]<1?.35:0;this.pipeHeat.set(k,q.hot)}
    if(this.dirtyHeat&&w.t-(this.painted||0)>1.1)this.paint();if((this.pt=(this.pt||0)+dt)>2.5){this.pt=0;this.puffs()}
    if(this.stale){this.stale=false;w.r.shadowMap.needsUpdate=true}
    this.spring(s.thaw);w.setLight(o.hour,s.storm);this.folk.frame(dt*Math.min(o.speed||1,2),{hour:o.hour,storm:s.storm,max:this.max,trip:!!s.trip});
    if(this.pick_.visible)this.pick_.position.y=.34+Math.sin(w.t*4)*.05;this.runSparks(dt);
  }
  /* what melts */
  spring(t){
    U.uThaw.value=t;if(!t&&!this.sprung)return;this.sprung=t>0;const man=this.extra.get('snowman2')||this.extra.get('snowman1'),pond=this.extra.get('pond'),k=clamp((t-.12)/.4);
    if(man){man.scale.set(1+k*.35,Math.max(.02,1-k),1+k*.35);man.visible=k<.97}if(pond){const u=pond.material.u;u.uGhost.value.set('#2f7ba0').multiplyScalar(1-.78*U.uNight.value);u.uGhostAmt.value=clamp((t-.2)/.35)*.7}
  }
  /* sun shadows only move a few times a day */
  sunMoved(){this.stale=true}
  select(b,i,j){const m=this.pick_;m.visible=!!b||i!==undefined;if(b){const q=this.things.get(b.id);if(!q)return;m.position.set(q.m.position.x,.3,q.m.position.z);m.scale.set(b.w||1,1,b.h||1)}else if(i!==undefined){m.position.set(X(i),.3,Z(j));m.scale.set(1,1,1)}}
  pop(b){const q=this.things.get(b.id);if(q){q.pop=this.w.t;this.burst(q.m.position.x,.3,q.m.position.z,(b.w||1)*1.1)}}

  /* ---- placing things ---- */
  showGhost(type,i,j,p,s){
    const w=B[type].size||1;if(!this.ghost||this.ghost.type!==type){if(this.ghost?.m)this.w.scene.remove(this.ghost.m);const d=type==='main'?null:M.MODELS[type](type==='trailhead'?+s.sled:s.seq%5),mt=paint({winAmt:.8,transparent:true,opacity:.86}),m=d?mesh(d.shape,mt,{cast:false}):null;if(m)this.w.scene.add(m);this.ghost={type,m,u:mt.u}}
    const g=this.ghost,ry=facing(s,type,i,j);if(g.m){g.m.position.set(X(i+(w-1)/2),.1,Z(j+(w-1)/2));g.m.rotation.y=ry;g.u.uGhost.value.set(p.ok?'#ffb253':'#d8402c');g.u.uGhostAmt.value=p.ok?.12:.62}
    this.select(null,i,j);this.pick_.position.set(X(i+(w-1)/2),.3,Z(j+(w-1)/2));this.pick_.scale.set(w,1,w);
    /* smoke drifts east, and so does the shelter behind a windbreak */
    const O=new T.Object3D();let n=0;if(p.ok&&(B[type].soot||type==='windbreak'))for(let k=1;k<4;k++)if(i+k<N){O.position.set(X(i+k),.33,Z(j));O.updateMatrix();this.wash.setMatrixAt(n++,O.matrix)}this.wash.material.color.set(type==='windbreak'?'#8fd0ff':'#1b2130');this.wash.count=n;this.wash.instanceMatrix.needsUpdate=true;
  }
  hideGhost(){if(this.ghost?.m)this.w.scene.remove(this.ghost.m);this.ghost=null;this.pick_.visible=false;this.wash.count=0;this.dots.count=0}
  /* l: [i,j,colour] */
  mark(l){const O=new T.Object3D(),c=new T.Color();l.forEach(([i,j,h,k=1],n)=>{O.position.set(X(i),.31,Z(j));O.scale.set(k,1,k);O.updateMatrix();this.dots.setMatrixAt(n,O.matrix);this.dots.setColorAt(n,c.set(h))});this.dots.count=l.length;this.dots.instanceMatrix.needsUpdate=true;if(this.dots.instanceColor)this.dots.instanceColor.needsUpdate=true}

  /* ---- sparks and puffs of snow ---- */
  makeSparks(){
    const n=this.sparkMax=160,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    this.sA=new T.InstancedBufferAttribute(new Float32Array(n*4).fill(-99),4);this.sB=new T.InstancedBufferAttribute(new Float32Array(n*4),4);g.setAttribute('aA',this.sA);g.setAttribute('aB',this.sB);g.instanceCount=n;
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,vertexShader:`attribute vec4 aA,aB;uniform float uTime;varying vec2 q;varying float vA,vK;void main(){q=position.xy;float t=uTime-aA.w,life=1.1;vA=t<0.||t>life?0.:1.-t/life;vK=aB.w;vec3 p=aA.xyz+aB.xyz*t*(1.-t*.35);p.y-=t*t*(vK>.5?1.1:.7);p.y=max(p.y,.2);vec4 v=viewMatrix*vec4(p,1.);v.xy+=position.xy*(vK>.5?.045:.16+t*.18);gl_Position=projectionMatrix*v;}`,
      fragmentShader:`varying vec2 q;varying float vA,vK;void main(){if(vA<=0.)discard;float a=1.-smoothstep(.4,1.,length(q));gl_FragColor=vK>.5?vec4(1.,.72,.3,a*vA):vec4(.9,.94,1.,a*vA*.55);
      #include <colorspace_fragment>
      }`});
    this.sparkAt=0;this.sparks=new T.Mesh(g,m);this.sparks.frustumCulled=false;this.sparks.renderOrder=21;this.w.scene.add(this.sparks);
  }
  burst(x,y,z,r=1,n=26,fire=.5){for(let i=0;i<n;i++){const k=this.sparkAt++%this.sparkMax,a=Math.random()*6.283,v=.6+Math.random()*1.5,f=Math.random()<fire?1:0;this.sA.array.set([x+Math.cos(a)*r*.6,y+Math.random()*.4,z+Math.sin(a)*r*.6,U.uTime.value+Math.random()*.12],k*4);this.sB.array.set([Math.cos(a)*v*r,.7+Math.random()*1.5*(f?1.4:.8),Math.sin(a)*v*r,f],k*4)}this.sA.needsUpdate=this.sB.needsUpdate=true}
  runSparks(){}
}
export {X,Z,LOT,lotAt};
