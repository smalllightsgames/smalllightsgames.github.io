/* A place you have walked to, cut open like a doll's house. Each room has its own lamp, so searching
   lights the building up one room at a time. */
import {T,U,paint,mesh,Shape,SNOW,hue,v3,reseed,rnd} from './gfx.js';
import {M} from './world.js';
import {SITES} from './sites.js';
import {ROOMS,RW,RH,RD,room} from './rooms.js';
import {place as standing,open,known,frozen,searched,blowing} from './trip.js';
import {Backdrop,hills} from './backdrop.js';

const WALL=.16,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const LOOK={signal:{wall:'#8d4a35',trim:'#ead9b5',roof:'#34405a'},train:{},halden:{wall:'#c9bfa6',trim:'#f0e6cf',roof:'#5a4a50'},weather:{wall:'#7f5236',trim:'#d9b98a',roof:'#3b4a5e'},school:{wall:'#8a4538',trim:'#e6d3ac',roof:'#3b4560'},keeper:{wall:'#5b6f93',trim:'#e9dcc0',roof:'#2f3a55'},station:{wall:'#6b6470',trim:'#c9a46a',roof:'#39424f'}};
const WHO={wren:2,bram:5,ilse:4,tomas:1,v:0};

export class SiteScene{
  constructor(world){this.w=world;this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(22,1,.5,300);this.rooms=new Map();this.t=0;this.pads={l:0,r:0,t:0,b:0};this.sky=null}
  dispose(){for(const o of [...this.scene.children]){this.scene.remove(o);o.traverse?.(m=>{if(m.isMesh&&!m.userData.keep){m.geometry.dispose()}})}this.rooms.clear();this.pairs=null}
  /* where a room sits. The train is a heap of carriages down a bank, everything else is a grid. */
  spot(id,k){
    const q=SITES[id],r=q.rooms[k],w=r.w||1;if(id==='train'){const y=(3-r.r)*2.95-.2*r.r,x=(r.c-.5)*3.75*(w>1?0:1)+[.5,-.55,.45,-.3][r.r];return{x,y,w,rz:[-.05,.055,-.04,.03][r.r]*(r.c?1:.8),W:RW*w}}
    return{x:(r.c+(w-1)/2-(q.cols-1)/2)*(RW+WALL),y:(this.rows-1-r.r)*(RH+WALL),w,rz:0,W:RW*w+WALL*(w-1)};
  }
  build(s,id){
    this.dispose();this.id=id;const q=SITES[id],R=q.rooms;this.rows=Math.max(...Object.values(R).map(r=>r.r))+1;this.cols=q.cols;
    if(!this.sky){this.sky=new Backdrop();const f=this.snow=new T.Mesh(this.w.snow.geometry,this.w.snow.material);f.frustumCulled=false;f.renderOrder=20;f.userData.keep=1;f.visible=false}this.scene.add(this.sky.m,this.snow);
    const sun=this.sun=new T.DirectionalLight('#9fb8ff',1.1);sun.position.set(-6,14,12);this.scene.add(sun,sun.target);
    /* rooms */
    for(const k in R){this.makeRoom(s,k)}
    this.shell(id);this.outside(id);this.people(s);
    const top=id==='train'?12.2:this.rows*(RH+WALL)+1.7,wide=id==='train'?8.6:this.cols*(RW+WALL)+1.1;this.box={w:wide,h:top+.55,cy:(top-.55)/2};
  }
  makeRoom(s,k){
    const id=this.id,r=SITES[id].rooms[k],st=standing(s,id),p=this.spot(id,k),old=this.rooms.get(k);if(old){this.scene.remove(old.m);old.m.geometry.dispose()}
    const d=st.done[k],o={done:d?d.length>1?3:d[0]+1:0,lit:id==='station'?st.lit:st.fire,warm:r.pump&&s.trip?s.trip.halls[r.pump-1]>s.trip.h:false,seed:k.length};
    /* "take the best" leaves most of the machinery where it was */
    if(k==='plant'&&o.done===2)o.done=0;
    const m=mesh(room(r.kind,p.w,o),old?.m.material||paint({lamp:'#ffb867'}),{cast:false});m.position.set(p.x,p.y,0);m.rotation.z=p.rz;this.scene.add(m);const g=old||{lamp:0,dim:.1,frost:frozen(s,id,k)?1:0};Object.assign(g,{m,u:m.material.u,p,r,sig:JSON.stringify(o)});g.u.uLamp.value.set(p.x,p.y+1.1,.5,g.lamp);g.u.uFrost.value=g.frost;this.rooms.set(k,g);
  }
  shell(id){
    const L=LOOK[id],s=new Shape(),R=SITES[id].rooms;reseed(31);s.shade=.2;
    if(id==='train'){
      for(const k in R){const p=this.spot(id,k);s.at(p.x,p.y,0,[0,0,p.rz],()=>{const W=p.W+.2,c=['#7d2f28','#34565a','#6d4a2f','#3d4f78'][(R[k].c+R[k].r*2)%4];s.box(0,-.22,0,W+.1,.2,RD+.1,'#2b323f').box(0,RH,0,W,.1,RD+.1,c).box(0,RH+.1,0,W-.16,.12,RD*.8,'#3b4557',{tx:.99,tz:.6}).box(0,RH+.16,0,W+.02,.16,RD+.05,SNOW,{tx:.97,tz:.7});for(const a of [-1,1]){s.box(a*(W/2),-.05,0,.12,RH+.12,RD+.06,c);s.box(a*(W/2+.12),-.12,0,.24,.1,.3,'#20283a')}for(const a of [-1,1])for(const b of [0,.62])s.cyl(a*(W/2-.62+.0)-a*b,-.4,RD/2-.14,.24,.12,12,'#232a36',{lay:'z',top:'#7d2f28',end:'#7d2f28'})})}
    }else{
      const W=this.cols*(RW+WALL)+WALL,X=i=>(i-(this.cols)/2)*(RW+WALL);
      /* floors and walls between rooms, drawn as the cut face of the building */
      const at=(c,r)=>Object.keys(R).find(k=>R[k].r===r&&c>=R[k].c&&c<R[k].c+(R[k].w||1)),solid=(c,r)=>{const k=at(c,r);return k&&!(ROOMS[R[k].kind].open===1)};
      for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++){if(!solid(c,r))continue;const y=(this.rows-1-r)*(RH+WALL);s.box((X(c)+X(c+1))/2,y-WALL,0,RW+WALL*2,WALL,RD+.12,L.wall).box((X(c)+X(c+1))/2,y+RH,0,RW+WALL*2,WALL,RD+.12,L.wall);if(!solid(c-1,r)||at(c-1,r)!==at(c,r))s.box(X(c),y,0,WALL,RH,RD+.12,L.wall);if(!solid(c+1,r)||at(c+1,r)!==at(c,r))s.box(X(c+1),y,0,WALL,RH,RD+.12,L.wall);
        s.box((X(c)+X(c+1))/2,y-WALL*.7,RD/2+.07,RW+WALL*2,WALL*.4,.03,L.trim)}
      /* roofs: a gable end-on over each run of covered rooms with nothing above */
      let c=0;while(c<this.cols){let r=0;while(r<this.rows&&!solid(c,r))r++;let e=c;while(e+1<this.cols&&!solid(e+1,r-1)&&solid(e+1,r))e++;const y=(this.rows-r)*(RH+WALL),a=X(c)-WALL/2,b=X(e+1)+WALL/2,m=(a+b)/2,w=b-a,flat=at(c,r-1)!==undefined;
        const kd=r<this.rows?ROOMS[R[at(c,r)].kind]:{};
        if(flat){s.box(m,y-WALL*.4,0,w+.3,.14,RD+.4,L.roof);s.box(m,y-.02,0,w+.24,.1,RD+.34,SNOW,{tx:.98,tz:.94})}
        else if(kd.open){s.box(m,y-WALL,0,w+.5,.18,RD+.5,L.roof);s.at(m,y+.02,0,()=>{const h=.8,ww=w/2+.3;for(const z of [-1,1])s.tri(v3(-ww,0,z*.9),v3(ww,0,z*.9),v3(0,h,0),L.roof);s.tri(v3(ww,0,.9),v3(ww,0,-.9),v3(0,h,0),L.roof).tri(v3(-ww,0,-.9),v3(-ww,0,.9),v3(0,h,0),L.roof);s.tri(v3(-ww*.96,.1,.86),v3(ww*.96,.1,.86),v3(0,h+.12,0),SNOW)})}
        else{const h=Math.min(1.5,.42*w);s.at(m,y-.05,0,()=>{const n=w/2+.28,q=RD/2+.12;s.tri(v3(-w/2,0,q-.1),v3(w/2,0,q-.1),v3(0,h*.93,q-.1),L.wall);for(const k of [-1,1]){const A=v3(k*n,-.12,q),B=v3(k*n,-.12,-q),C=v3(0,h,-q),D=v3(0,h,q),up=v=>v.clone().add(v3(0,.13,0));k>0?s.quad(A,B,C,D,L.roof):s.quad(B,A,D,C,L.roof);const a=up(A),b=up(B),c2=up(C),d=up(D);k>0?s.quad(a,b,c2,d,SNOW):s.quad(b,a,d,c2,SNOW);k>0?s.quad(A.clone().setZ(q+.01),a.clone().setZ(q+.01),d.clone().setZ(q+.01),D.clone().setZ(q+.01),SNOW):s.quad(a.clone().setZ(q+.01),A.clone().setZ(q+.01),D.clone().setZ(q+.01),d.clone().setZ(q+.01),SNOW);s.quad(...(k>0?[v3(n,-.24,q+.012),v3(n,-.12,q+.012),v3(0,h,q+.012),v3(0,h-.14,q+.012)]:[v3(-n,-.12,q+.012),v3(-n,-.24,q+.012),v3(0,h-.14,q+.012),v3(0,h,q+.012)]),L.trim)}s.cyl(0,h*.42,q-.09,.2,.02,12,'#24406b',{lay:'z',top:'#3f649c'}).cyl(0,h*.42,q-.095,.25,.018,12,L.trim,{lay:'z'})})}
        c=e+1}
      s.box(0,-WALL-.5,0,W+.24,.52,RD+.3,'#5a6070');
    }
    this.shellMesh=mesh(s,paint(),{cast:false});this.scene.add(this.shellMesh);
  }
  outside(id){
    /* a bank of snow for it to stand on, trees either side, and hills behind */
    reseed(id.length*17+3);const g=new Shape();g.shade=0;const N=26,h=x=>-.42+(id==='train'?-.62-x*.12+Math.sin(x*.5)*.2:Math.sin(x*.35)*.22)+Math.max(0,Math.abs(x)-9)*(id==='weather'||id==='keeper'?-.34:.05);
    for(let i=0;i<N*2;i++){const x0=-34+i*1.35,x1=x0+1.35,rows=[[7,-3.2],[2.6,-.25],[1.3,0],[-1.4,.05],[-7,.9],[-18,3.2]];for(let r=0;r<5;r++){const [z0,a]=rows[r],[z1,b]=rows[r+1];g.quad(v3(x0,h(x0)+a,z0),v3(x1,h(x1)+a,z0),v3(x1,h(x1)+b+(r>2?Math.sin(x1*.7)*.6:0),z1),v3(x0,h(x0)+b+(r>2?Math.sin(x0*.7)*.6:0),z1),SNOW,{vary:.05})}}
    const land=mesh(g,paint({land:1}),{cast:false});this.scene.add(land);
    if(id==='halden'){const ice=new Shape();ice.shade=0;for(let i=0;i<30;i++)ice.quad(v3(-40+i*2.7,-1.7,9),v3(-37.3+i*2.7,-1.7,9),v3(-37.3+i*2.7,-1.1,3.4),v3(-40+i*2.7,-1.1,3.4),i%2?'#6f97bd':'#7ba3c8',{vary:.1});this.scene.add(mesh(ice,paint({land:-1}),{cast:false}))}
    const half=(id==='train'?4.6:this.cols*(RW+WALL)/2)+1.3,bare=id==='weather'||id==='station';const l=[];for(let i=0;i<(bare?14:46);i++){const side=rnd()<.5?-1:1,x=side*(half+rnd()*rnd()*17),z=-7+rnd()*8.4;l.push([x,h(x)+(z<-1.4?(-1.4-z)*.16:0)-.1,z,1.2+rnd()*1.2])}for(let i=0;i<30;i++){const x=(rnd()-.5)*60,z=-9-rnd()*8;l.push([x,h(x)+1.2,z,1.3+rnd()*1.2])}
    const m=new T.InstancedMesh(M.tree(1).geo(),paint(),l.length),O=new T.Object3D();l.forEach(([x,y,z,k],i)=>{O.position.set(x,y,z);O.rotation.set(0,rnd()*6,0);O.scale.setScalar(k);O.updateMatrix();m.setMatrixAt(i,O.matrix)});m.frustumCulled=false;this.scene.add(m);
    /* far hills */
    const top=id==='weather'||id==='keeper'?.6:1;this.scene.add(hills(-58,24*top,150,15,'#c3d2ee','#7f93c4',-9),hills(-36,12*top,120,19,'#a9bbe0','#6a7fb5',-6));
    /* warm light on the snow in front */
    const gl=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:this.spill={uK:{value:0}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float uK;void main(){float r=1.-smoothstep(0.,1.,length(q));gl_FragColor=vec4(vec3(1.,.5,.2)*r*r*uK,1.);}'}));gl.rotation.x=-Math.PI/2+.12;gl.scale.set((half+1)*2.1,7,1);gl.position.set(0,h(0)+.25,2.6);gl.renderOrder=3;this.scene.add(gl);
    /* the sled by the door, and the dogs */
    this.doorX=-half+.1;const q=new Shape();if(id!=='station'||true){M.sled(q,0,0,0,0,1.9,4)}this.sledMesh=mesh(q,paint(),{cast:false});this.sledMesh.position.set(this.doorX-.9,h(this.doorX-.9)+.02,2.1);this.sledMesh.scale.setScalar(.8);this.scene.add(this.sledMesh);this.pups=[];for(let k=0;k<5;k++){const d=mesh(M.dog(k),paint(),{cast:false});d.scale.setScalar(1.75);const x=this.doorX-1.9-(k%3)*.62+(k>2?.3:0);d.position.set(x,h(x)+.02,2+(k>2?.55:0));d.rotation.y=k%2?2.6:.3;this.scene.add(d);this.pups.push(d)}
    if(id==='station'||id==='signal'||id==='train'){const r=new Shape();for(let i=-30;i<30;i++)r.box(i*1.1,h(i*1.1)+.0,3.1,.22,.1,1.2,'#4b3a30');for(const z of [2.75,3.45])for(let i=-16;i<16;i++)r.box(i*2+1,h(i*2+1)+.1,z,2.05,.06,.06,'#8d97a6');this.scene.add(mesh(r,paint(),{cast:false}))}
    this.h=h;
  }
  people(s){
    const t=s.trip;this.pairs=[0,1].map(p=>{const l=[0,1].map(k=>{const id=t.party[p*2+k]||'v',m=mesh(M.person(id==='v'?(p*2+k)%6:WHO[id],{lamp:k===0,pack:k===1}),paint(),{cast:false});m.scale.setScalar(1.95);this.scene.add(m);return m});return{l,room:null,x:this.doorX+.1+p*.75,y:this.h(this.doorX)+.02,z:1.9-p*.3,k:1}});
  }
  /* match the rooms to what has been done */
  sync(s){
    if(!s.trip||s.trip.site!==this.id)return;const st=standing(s,this.id),t=s.trip;
    for(const [k,g] of this.rooms){const r=g.r,d=st.done[k],o={done:d?d.length>1?3:d[0]+1:0,lit:this.id==='station'?st.lit:st.fire,warm:r.pump?t.halls[r.pump-1]>t.h:false,seed:k.length};if(k==='plant'&&o.done===2)o.done=0;if(JSON.stringify(o)!==g.sig)this.makeRoom(s,k)}
    this.s=s;
  }
  frame(dt,s){
    this.t+=dt;const id=this.id,t=s.trip;if(!t)return;const st=standing(s,id),lit=id==='station'?st.lit:st.fire,k=1-Math.exp(-dt*3);this.sledMesh.visible=t.sled;this.pups.forEach((d,i)=>{d.visible=t.sled;d.position.y=this.h(d.position.x)+.02+Math.max(0,Math.sin(this.t*2+i*2.3)-.8)*.2});
    const R=SITES[id].rooms,hot=t.phase==='dig'&&Object.keys(R).find(k=>R[k].opts.some(o=>o.fire||o.burner)),where=t.pairs.map(p=>hot?hot:p.room&&p.room!=='pile'?p.room:null);
    this.pairs.forEach((p,i)=>{
      const g=where[i]&&this.rooms.get(where[i]),same=where[0]&&where[0]===where[1],tx=g?g.p.x+(g.p.W>4?-.6:.12)+(same?(i?.7:-.7):0):this.doorX+.1+i*.75,ty=g?g.p.y+.03:this.h(this.doorX)+.02,tz=g?.62:1.9-i*.3,key=where[i]||'out';
      if(p.key!==key){p.key=key;p.gone=.001}if(p.gone){p.gone+=dt*3.2;p.k=p.gone<1?1-p.gone:p.gone-1;if(p.gone>=1&&!p.moved){p.x=tx;p.y=ty;p.z=tz;p.moved=1}if(p.gone>=2){p.gone=0;p.moved=0;p.k=1}}else{p.x=tx;p.y=ty;p.z=tz}
      const busy=t.pairs[i].left>0;p.l.forEach((m,j)=>{const w=this.t*(busy?5:1.6)+i*2+j*1.9;m.position.set(p.x+(j?.36:-.3),p.y+(busy?Math.max(0,Math.sin(w))*.05:0),p.z-j*.22);m.rotation.set(0,(j?1.9:.7)+Math.sin(w*.4)*(busy?.9:.25),busy?Math.sin(w)*.05:0);m.scale.setScalar(1.95*Math.max(.001,p.k))});
    });
    for(const [n,g] of this.rooms){
      const i=where.indexOf(n),here=i>=0&&!this.pairs[i].gone,op=open(s,id,n),kn=known(s,id,n),done=searched(s,id,n),out=ROOMS[g.r.kind].open===1;
      const lamp=here?1:done?(lit?.62:.46):lit&&kn?.5:0,dim=here?.9:done?.72:op?(out?1:.62):kn?.36:.1,fr=frozen(s,id,n)?1:0,L=g.u.uLamp.value;
      g.lamp+=(lamp-g.lamp)*k;g.dim+=(dim-g.dim)*k;g.frost+=(fr-g.frost)*k*.5;L.x=g.p.x+(here?-.25+Math.sin(this.t*1.3)*.05:.2);L.y=g.p.y+(here?.95:1.25);L.z=here?.85:.3;L.w=g.lamp*(.96+.04*Math.sin(this.t*9+g.p.x*3));g.u.uDim.value=g.dim;g.u.uFrost.value=g.frost;g.u.uHot.value+=((lit?1:0)-g.u.uHot.value)*k;
    }
  }
  /* fit the building into the part of the screen that the panels leave free */
  frameCam(w,h){
    const c=this.cam,p=this.pads,fw=Math.max(120,w-p.l-p.r),fh=Math.max(120,h-p.t-p.b),b=this.box,tan=Math.tan(c.fov*Math.PI/360),need=Math.max(b.h/(2*tan)*(h/fh),b.w/(2*tan*(w/h))*(w/fw))*1.02;c.aspect=w/h;c.setViewOffset(w,h,(p.r-p.l)/2,(p.b-p.t)/2,w,h);
    const sway=this.w.calm?0:Math.sin(this.t*.16)*.05;this.dist=this.dist?this.dist+(need-this.dist)*.12:need;const d=this.dist+RD/2;c.position.set(Math.sin(sway)*d,b.cy+d*.13,Math.cos(sway)*d);c.lookAt(0,b.cy,0);c.updateProjectionMatrix();
  }
  toScreen(k){const g=this.rooms.get(k);if(!g)return null;const v=v3(g.p.x,g.p.y,RD/2).project(this.cam),u=v3(g.p.x,g.p.y+RH,RD/2).project(this.cam),a=v3(g.p.x-g.p.W/2,g.p.y,RD/2).project(this.cam),b=v3(g.p.x+g.p.W/2,g.p.y,RD/2).project(this.cam),w=this.w.w,h=this.w.h;return{x:(v.x*.5+.5)*w,y:(-u.y*.5+.5)*h,b:(-v.y*.5+.5)*h,l:(a.x*.5+.5)*w,r:(b.x*.5+.5)*w}}
  pick(px,py){let best=null;for(const k of this.rooms.keys()){const q=this.toScreen(k);if(px>=q.l&&px<=q.r&&py>=q.y&&py<=q.b)best=k}return best}
  render(dt,s){
    const w=this.w,b=blowing(s.trip)?1:0,G=this.gale=(this.gale??b)+(b-(this.gale??b))*Math.min(1,dt*.7);w.storm_=G;this.frame(dt,s);U.uTime.value=(w.t+=dt);U.uGlowAmt.value=0;w.setLight(this.hour??19,Math.max(Math.min(.25,s.storm),G*.8));U.uGlowAmt.value=0;this.sun.color.copy(w.sun.color);this.sun.intensity=w.sun.intensity*.7;U.uHazeNear.value=70;U.uHazeFar.value=190;
    this.frameCam(w.w,w.h);const v=v3(0,0,-60).project(this.cam);this.sky.set(w,w.w/w.h,clamp(v.y*.5+.5,.1,.8));let n=0;for(const g of this.rooms.values())n+=g.lamp;this.spill.uK.value+=(Math.min(.5,n*.12)-this.spill.uK.value)*.05;
    this.snow.visible=G>.02;if(this.snow.visible){const F=w.fall,D=F.uDrift.value;F.uMid.value.set(0,this.box.cy,13);D.x+=dt*(.5+G*11);D.y-=dt*(.8+G*3);F.uAmt.value=G*.8}
    w.r.render(this.scene,this.cam);
  }
}
