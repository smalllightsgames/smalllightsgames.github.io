/* The walk there and the walk back, seen from the side. The party stays in the middle and the country goes by. */
import {T,U,paint,mesh,Shape,SNOW,v3,reseed,rnd} from './gfx.js';
import {M} from './world.js';
import {SITES,DANGERS} from './sites.js';
import {legs,length,blowing} from './trip.js';
import {Backdrop,hills} from './backdrop.js';

const SPAN=46,WHO={wren:2,bram:5,ilse:4,tomas:1,v:0},clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/* an empty house on the edge of the old town */
function ruin(k){reseed(k*37+5);const s=new Shape(),c=['#6f4a48','#5b6478','#75604a','#54625f'][k%4],w=2.2+rnd()*.8,h=2+rnd()*1.6;s.box(0,0,0,w,h,1.8,c);for(let y=.7;y<h-.5;y+=1)for(const x of [-.62,.62])s.box(x,y,.91,.46,.6,.03,'#10182c').box(x,y-.06,.93,.6,.06,.08,'#b9ae95');if(k%2)s.gable(0,h,0,w,.9,1.8,'#3b4557',{wall:c,over:.15,snow:.2});else s.box(0,h,0,w*.98,.18,1.76,SNOW).box(-w*.3,h,0,.4,.5+rnd()*.4,1.7,c);s.lump(0,0,1.1,w*.62,.42,.6,SNOW,{floor:0,lo:.86});return s}
function crag(k){reseed(k*43+9);const s=new Shape();s.lump(0,-.2,0,1.2+rnd()*.6,1+rnd()*.9,.9,'#5a6685',{rough:.3,d:1,lo:.55});s.lump(.1,.55,-.1,.8,.5,.6,SNOW,{rough:.25,d:1,lo:.9});return s}
function streetlamp(){const s=new Shape();s.box(0,0,0,.09,2.1,.09,'#39424f').box(.22,2.05,0,.5,.06,.06,'#39424f').box(.42,1.8,0,.2,.26,.2,'#26334d');s.lump(0,0,0,.4,.2,.3,SNOW,{floor:0});return s}
function wolf(){const s=new Shape();reseed(4);for(const x of [-.13,.13])for(const z of [-.04,.04])s.box(x,0,z,.035,.17,.035,'#3f4658');s.box(0,.15,0,.38,.13,.12,'#4a5268',{tx:.95,tz:.7}).box(.2,.22,0,.13,.12,.1,'#4a5268').box(.29,.22,0,.09,.05,.055,'#5f6880').box(-.22,.12,0,.16,.05,.05,'#4a5268');for(const z of [-.03,.03])s.box(.18,.33,z,.03,.06,.022,'#3f4658',{tx:.3}).box(.268,.275,z*1.1,.012,.022,.018,'#ffd27a',{e:2,vary:0});return s}
const KIND={rails:{trees:.32,poles:1},pines:{trees:1.7},lake:{trees:.05},ridge:{trees:.03,crags:.62},street:{trees:.08,ruins:.85,lamps:.4}};

export class TrailScene{
  constructor(world){
    this.w=world;const S=this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(25,1,.5,300);this.sky=new Backdrop();S.add(this.sky.m);this.t=0;this.pads={l:0,r:0,t:0,b:0};this.go=0;this.mats=[];
    this.sun=new T.DirectionalLight('#9fb8ff',1.1);this.sun.position.set(-6,12,10);S.add(this.sun,this.sun.target);reseed(12);
    this.far=[hills(-70,26,190,17,'#c3d2ee','#7f93c4',-8),hills(-42,12,150,21,'#a9bbe0','#6a7fb5',-5)];S.add(...this.far);
    const mat=o=>{const m=paint({lamp:'#ffb867',...o});this.mats.push(m);return m};this.mat=mat;
    /* the ground: a strip that repeats, bent by the shader-free way of moving two copies */
    const g=new Shape();g.shade=0;const h=this.h=(x,z)=>Math.sin(x*Math.PI*2/SPAN*2)*.16*(1-clamp(-z/3))+Math.sin(x*Math.PI*2/SPAN*5+1)*.05+(z<-2?(-2-z)*.09*(1+.4*Math.sin(x*Math.PI*2/SPAN*3)):0)-(z>1.6?(Math.min(z,7)-1.6)*.13+Math.sin(x*Math.PI*2/SPAN*3+z)*.12:0),Zs=[34,20,12,7,4,1.7,.62,-.5,-1.6,-3.4,-6.5,-12,-20];
    for(let i=0;i<46;i++)for(let r=0;r<Zs.length-1;r++){const x0=i*SPAN/46,x1=x0+SPAN/46,a=Zs[r],b=Zs[r+1];g.quad(v3(x0,h(x0,a),a),v3(x1,h(x1,a),a),v3(x1,h(x1,b),b),v3(x0,h(x0,b),b),r===5?SNOW:r===6?'#cbd9ee':SNOW,{vary:r===6?.09:.045})}
    const geo=g.geo(),gm=mat({land:1});this.land=[-1,0,1].map(k=>{const m=new T.Mesh(geo,gm);m.frustumCulled=false;m.userData.k=k;S.add(m);return m});
    const ic=new Shape();ic.shade=0;for(let i=0;i<23;i++)for(const [a,b] of [[34,16],[16,8],[8,3.4],[3.4,1.2],[1.2,-1.2],[-1.2,-6],[-6,-14]])ic.quad(v3(i*2,.06,a),v3(i*2+2,.06,a),v3(i*2+2,.06,b),v3(i*2,.06,b),(i+a|0)%2?'#88b2d6':'#7da8cf',{vary:.12});for(let i=0;i<16;i++){let x=rnd()*SPAN,z=-5+rnd()*8;for(let k=0;k<4;k++){const nx=x+.5+rnd(),nz=z+(rnd()-.5)*1.3;ic.quad(v3(x,.075,z+.025),v3(nx,.075,nz+.025),v3(nx,.075,nz-.025),v3(x,.075,z-.025),'#e2effa',{vary:0});x=nx;z=nz}}
    const ig=ic.geo(),im=mat({land:-1});this.ice=[-1,0,1].map(k=>{const m=new T.Mesh(ig,im);m.frustumCulled=false;m.userData.k=k;S.add(m);return m});
    const rl=new Shape();for(let i=0;i<42;i++)rl.box(i*SPAN/42,h(i*SPAN/42,0)-.01,-.75,.2,.09,1.15,'#4b3a30');for(const z of [-1.1,-.4])for(let i=0;i<46;i++){const x=i*SPAN/46;rl.box(x+.5,h(x+.5,0)+.08,z,1.02,.05,.05,'#8d97a6')}const rg=rl.geo(),rm=mat();this.rails=[-1,0,1].map(k=>{const m=new T.Mesh(rg,rm);m.frustumCulled=false;m.userData.k=k;S.add(m);return m});
    /* things that go by: each slot is given something new to show when it comes round again */
    const inst=(shape,n)=>{const m=new T.InstancedMesh(shape.geo(),mat(),n);m.count=0;m.frustumCulled=false;S.add(m);return m};
    this.sets={trees:[0,1,2].map(k=>inst(M.tree(k),70)),poles:[inst(M.telegraph(),24)],crags:[0,1].map(k=>inst(crag(k),40)),ruins:[0,1,2,3].map(k=>inst(ruin(k),20)),lamps:[inst(streetlamp(),16)]};
    this.slots=[];for(let i=0;i<120;i++){const near=i%6===0;this.slots.push({x:rnd()*SPAN,z:near?6.5+rnd()*5:-2.2-Math.pow(rnd(),1.4)*13,r:rnd(),q:rnd(),s:.95+rnd()*.7,a:rnd()*6.28,near})}
    this.wolves=Array.from({length:7},(_,i)=>{const m=mesh(wolf(),mat(),{cast:false});m.scale.setScalar(1.7);m.visible=false;S.add(m);return m});
    this.snow=new T.Mesh(world.snow.geometry,world.snow.material);this.snow.frustumCulled=false;this.snow.renderOrder=20;S.add(this.snow);
    const gl=this.glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uK:{value:.3}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float uK;void main(){float r=1.-smoothstep(0.,1.,length(q));gl_FragColor=vec4(vec3(1.,.55,.22)*r*r*r*uK,1.);}'}));gl.renderOrder=6;gl.scale.setScalar(3.4);S.add(gl);
    this.party=new T.Group();S.add(this.party);
  }
  /* put the party together: who walks, who rides, what is on the sled */
  build(s){
    const t=s.trip;for(const m of [...this.party.children]){this.party.remove(m);m.geometry.dispose()}this.walk=[];this.pups=[];this.key=`${t.party}${t.sled}${t.folk}${t.joins}${t.load>8?t.load>70?2:1:0}`;
    const add=(shape,x,z,k,o={})=>{const m=mesh(shape,this.mat(),{cast:false});m.scale.setScalar(k);m.userData={x,z,...o};this.party.add(m);return m};
    const P=t.party.map((id,i)=>id==='v'?i%6:WHO[id]);
    if(t.sled){for(let i=0;i<5;i++)this.pups.push(add(M.dog(i),2.15+(i>>1)*.62-(i===4?0:0),(i===4?0:(i%2?.24:-.24)),1.5,{ph:i*1.7}));const q=new Shape();M.sled(q,0,0,0,0,1.75,t.load>70?9:t.load>8?6:3);this.sl=add(q,.45,0,1,{});if(t.folk>=5)for(let i=0;i<4;i++)add(M.person((i*2+1)%6),.1+i*.26,(i%2?.1:-.1),.98,{ride:.42});
      const ln=new Shape();for(const z of [-.12,.12])ln.box(1.75,.32,z,1.2,.02,.02,'#8a6a45');add(ln,0,0,1,{});
      this.walk.push(add(M.person(P[0],{lamp:1}),1.5,.85,1.75,{ph:0}),add(M.person(P[1],{pack:1}),-.75,.1,1.75,{ph:1.1}),add(M.person(P[2],{}),.2,-.85,1.75,{ph:2.2}),add(M.person(P[3],{pack:1}),-1.35,.55,1.75,{ph:3.1}))}
    else{P.forEach((k,i)=>this.walk.push(add(M.person(k,{lamp:i===0,pack:i>0}),1.5-i*.95,(i%2?.18:-.14),1.75,{ph:i*1.1})))}
    const extra=Math.min(6,t.folk+t.joins.length-(t.sled&&t.folk>=5?4:0));for(let i=0;i<extra;i++)this.walk.push(add(M.person((i*5+3)%6),-2.1-i*.62,(i%2?.35:-.25),t.folk>=5?1.25:i===1||i===2?1.2:1.7,{ph:i*1.9+.5}));
    this.lampAt=t.sled?[1.75,.85]:[1.8,-.14];
  }
  ground(t){let km=0;for(const [g,l] of legs(t)){km+=l;if(t.at<=km+1e-6)return g}return'pines'}
  render(dt,s,run){
    const w=this.w,t=s.trip;if(!t)return;this.t+=dt;if(this.key!==`${t.party}${t.sled}${t.folk}${t.joins}${t.load>8?t.load>70?2:1:0}`)this.build(s);
    const dir=t.phase==='home'?-1:1,g=this.ground(t),moving=!t.ask&&t.delay<=0,pace=moving&&run?2.6:0;this.v=(this.v||0)+(pace-(this.v||0))*Math.min(1,dt*3);const dx=this.v*dt*dir;this.go+=dx;this.face=(this.face??dir)+(dir-(this.face??dir))*Math.min(1,dt*2.5);
    const wrap=x=>((x%SPAN)+SPAN)%SPAN,off=wrap(this.go);for(const l of [this.land,this.ice,this.rails])for(const m of l)m.position.x=m.userData.k*SPAN-off;
    const e=(k,to)=>this[k]=(this[k]??to)+(to-(this[k]??to))*Math.min(1,dt*.9);const ice=e('kIce',g==='lake'?1:0),rail=e('kRail',g==='rails'?1:0),up=e('kRidge',g==='ridge'?1:0);for(const m of this.ice)m.position.y=-2.4+ice*2.42;for(const m of this.land)m.position.y=-ice*.42;for(const m of this.rails)m.position.y=-1+rail*1.01;this.far.forEach((m,i)=>{m.position.x=-this.go*(i?.05:.02);m.position.y=-up*(i?5:7)});
    /* scenery */
    const n={};for(const k in this.sets)n[k]=this.sets[k].map(()=>0);const O=this.O=this.O||new T.Object3D(),K=KIND[g];
    for(const q of this.slots){const x=wrap(q.x-this.go)-SPAN/2;if(q.g===undefined||(q.last!==undefined&&Math.abs(x-q.last)>SPAN/2)){q.g=g;if(q.last!==undefined)q.r=Math.random()}q.last=x;const D=KIND[q.g];let k=null,v=0,y=0,sc=q.s;
      if(q.near){if(q.g==='pines'&&q.r<.2){k='trees';sc*=.72}else if(q.g==='ridge'&&q.r<.3){k='crags';sc*=.5}else continue}
      else if(D.ruins&&q.r<D.ruins*.5&&q.z<-3){k='ruins'}else if(D.lamps&&q.r>.86&&q.z>-5){k='lamps'}else if(D.crags&&q.r<D.crags*.6){k='crags'}else if(q.r<D.trees*.55)k='trees';else continue;
      v=Math.floor(q.q*this.sets[k].length);const m=this.sets[k][v];if(n[k][v]>=m.instanceMatrix.count)continue;O.position.set(x,this.h(wrap(x+this.go),q.z)-.08,k==='lamps'?-1.9:q.z);O.rotation.set(0,k==='ruins'?(q.a-3)*.09:q.a,0);O.scale.setScalar(k==='ruins'?1.05:k==='lamps'?1:sc*(k==='trees'?1.5:1));O.updateMatrix();m.setMatrixAt(n[k][v]++,O.matrix)}
    if(rail>.05){const m=this.sets.poles[0];for(let i=-4;i<5;i++){const x=i*6.4-(wrap(this.go)%6.4);O.position.set(x,-.1-(1-rail)*3,-2);O.rotation.set(0,0,0);O.scale.setScalar(1.45);O.updateMatrix();m.setMatrixAt(n.poles[0]++,O.matrix)}}
    for(const k in this.sets)this.sets[k].forEach((m,i)=>{m.count=n[k][i];m.instanceMatrix.needsUpdate=true});
    /* the party */
    const f=this.face,walk=this.v/2.6,yy=x=>this.h(wrap(x+this.go),0)*(1-ice)+ice*.03+rail*.02;
    for(const m of this.party.children){const u=m.userData,x=u.x*Math.sign(f||1),ph=this.t*8.5+(u.ph||0);m.position.x=x;m.position.z=u.z+.15;m.position.y=yy(x)+(u.ride||0);m.rotation.y=f>0?0:Math.PI;m.scale.x=m.scale.y*Math.max(.15,Math.abs(f));if(u.ph!==undefined){const d=this.pups.includes(m);m.position.y+=Math.abs(Math.sin(ph*(d?1.7:1)))*walk*(d?.07:.06);m.rotation.z=Math.sin(ph)*walk*.05}}
    const L=[this.lampAt[0]*Math.sign(f||1),1+yy(0),this.lampAt[1]+.45];this.glow.position.set(L[0],L[1]-.3,L[2]);this.glow.quaternion.copy(this.cam.quaternion);for(const m of this.mats){m.u.uLamp.value.set(L[0],L[1]+.25,L[2],.62*(.95+.05*Math.sin(this.t*8)))}
    const wv=t.ask==='wolves'||(DANGERS[SITES[t.site].routes[t.route].danger]===DANGERS.wolves&&t.phase==='home'&&!t.met.wolves&&t.at<length(t)*.75);this.kW=(this.kW||0)+((wv?1:0)-(this.kW||0))*Math.min(1,dt*1.2);this.wolves.forEach((m,i)=>{m.visible=this.kW>.03;const x=-7+i*2.3+Math.sin(this.t*.4+i)*.7;m.position.set(x,this.h(wrap(x+this.go),-2.6)-.6+this.kW*.58,-2.3-(i%3)*.7);m.rotation.y=Math.sin(this.t*.4+i)>0?0:Math.PI});
    /* light and camera */
    const G=this.gale=(this.gale??(blowing(t)?1:0))+((blowing(t)?1:0)-(this.gale||0))*Math.min(1,dt*.7);w.storm_=G;U.uTime.value=(w.t+=dt);w.setLight(this.hour??19,Math.max(s.storm*.5,up*.28,G*.9));U.uGlowAmt.value=0;this.sun.color.copy(w.sun.color);this.sun.intensity=w.sun.intensity*.75;U.uHazeNear.value=60-G*50;U.uHazeFar.value=190-G*145;
    const c=this.cam,p=this.pads,W=w.w,H=w.h,fw=Math.max(140,W-p.l-p.r),fh=Math.max(140,H-p.t-p.b),tan=Math.tan(c.fov*Math.PI/360),d=Math.max(8.4/(2*tan*(W/H))*(W/fw),6.4/(2*tan)*(H/fh));c.aspect=W/H;c.setViewOffset(W,H,(p.r-p.l)/2,(p.b-p.t)/2,W,H);c.position.set(0,1.75+d*.16,d);c.lookAt(0,1.75,0);c.updateProjectionMatrix();c.updateMatrixWorld();
    const v=v3(0,0,-70).project(c);this.sky.set(w,W/H,clamp(v.y*.5+.5,.1,.8));this.sky.u.uSlide.value=this.go*.002;
    w.fall.uMid.value.set(0,4,d*.35);const D=w.fall.uDrift.value,gl2=w.fall.uGale.value;D.x+=dt*(.5+gl2*9)-dx*.9;D.y-=dt*(.8+gl2*3);w.fall.uAmt.value=Math.min(1,.35+up*.4+G*.65);
    w.r.render(this.scene,c);
  }
}
