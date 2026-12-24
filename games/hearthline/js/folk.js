/* The people in the streets. They are only for looks: the numbers live in sim.js. */
import {T,paint,rnd} from './gfx.js';
import {X,Z,M} from './world.js';
import {N,FEATURES as F} from './map.js';
import {BUILDINGS as B} from './data.js';

const D4=[[0,-1],[1,0],[0,1],[-1,0]],KINDS=6,MAX=48;
const id=(i,j)=>j*N+i,inside=(i,j)=>i>=0&&j>=0&&i<N&&j<N;
const pick=l=>l[Math.random()*l.length|0];

export class Folk{
  constructor(scene){
    this.scene=scene;this.list=[];this.mesh=[];this.o=new T.Object3D();
    for(let k=0;k<KINDS;k++){const m=new T.InstancedMesh(M.person(k,{pack:k===2}).geo(),paint(),MAX/KINDS*2|0);m.count=0;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;scene.add(m);this.mesh.push(m)}
    this.dogs=new T.InstancedMesh(M.dog(0).geo(),paint(),8);this.dogs2=new T.InstancedMesh(M.dog(1).geo(),paint(),8);for(const d of [this.dogs,this.dogs2]){d.count=0;d.frustumCulled=false;d.receiveShadow=true;scene.add(d)}
    this.pack=[];this.t=0;
  }
  /* read the town: who lives where, where the work is, and which lots can be walked on */
  plan(s,doors){
    this.s=s;this.doors=doors;const w=this.walk=new Uint8Array(N*N).fill(1);for(const [i,j] of [...F.forest,...F.rocks])w[id(i,j)]=0;
    for(const b of s.b)for(let x=0;x<(b.w||1);x++)for(let y=0;y<(b.h||1);y++)w[id(b.i+x,b.j+y)]=0;for(let x=0;x<F.wreck.w;x++)w[id(F.wreck.i+x,F.wreck.j)]=0;
    const l=s.b.filter(b=>!b.left&&doors.has(b.id));this.homes=l.filter(b=>B[b.type].home);this.works=l.filter(b=>b.on>0);this.sites=s.b.filter(b=>b.left||b.up).filter(b=>doors.has(b.id));
    this.halls=l.filter(b=>b.type==='hall'||b.type==='engine'||b.type==='trailhead');
    /* sending everyone back indoors is simpler than finding out who is standing where a wall now is */
    for(const p of this.list)if(p.path&&p.path.slice(p.n).some(q=>q.l!==undefined&&!w[q.l]&&!q.end)){p.path=null;p.wait=0}
  }
  /* the way from one door to another, along the streets */
  route(a,b){
    const A=this.doors.get(a.id),Q=this.doors.get(b.id);if(!A||!Q)return null;const from=id(...A.lot),to=id(...Q.lot),prev=new Int16Array(N*N).fill(-1),q=[from];prev[from]=from;
    for(let h=0;h<q.length&&prev[to]<0;h++){const n=q[h],i=n%N,j=n/N|0;for(const [x,y] of D4){const u=i+x,v=j+y;if(!inside(u,v))continue;const k=id(u,v);if(prev[k]>=0||(!this.walk[k]&&k!==to))continue;prev[k]=n;q.push(k)}}
    if(prev[to]<0)return null;const l=[];let n=to;while(n!==from){l.push(n);n=prev[n]}l.push(from);l.reverse();
    const side=Math.random()<.5?-1:1,off=.42+Math.random()*.34,pts=[{x:A.x,z:A.z,l:from,end:1}];
    for(let k=0;k<l.length;k++){const i=l[k]%N,j=l[k]/N|0,p=l[Math.max(0,k-1)],m=l[Math.min(l.length-1,k+1)],dx=(m%N)-(p%N),dz=(m/N|0)-(p/N|0),L=Math.hypot(dx,dz)||1;if((k===0||k===l.length-1)&&l.length>1&&!this.walk[l[k]])continue;pts.push({x:X(i)-dz/L*off*side+(Math.random()-.5)*.2,z:Z(j)+dx/L*off*side+(Math.random()-.5)*.2,l:l[k]})}
    pts.push({x:Q.x,z:Q.z,l:to,end:1});return pts;
  }
  frame(dt,o){
    const {hour,storm,max,trip}=o;this.t+=dt;if(!this.s||!this.homes?.length){for(const m of this.mesh)m.count=0;return}
    const s=this.s,night=hour<6.5||hour>21,dusk=hour>17,awake=storm>.35?0:night?.12:dusk?.55:1,want=Math.round(Math.min(max,Math.max(3,(s.pop-(trip?4:0))*.7))*awake);
    while(this.list.length<want&&this.list.length<max){const h=pick(this.homes),d=this.doors.get(h.id);this.list.push({k:Math.random()*KINDS|0,at:h,x:d.x,z:d.z,a:0,wait:Math.random()*3,v:.9+Math.random()*.5,s:.88+Math.random()*.2,ph:Math.random()*9})}
    const n=new Array(KINDS).fill(0),O=this.o;let shown=0;
    for(let k=this.list.length-1;k>=0;k--){
      const p=this.list[k];p.show=false;
      if(p.path){
        const q=p.path[p.n];if(!q){p.path=null;p.at=p.to;p.wait=p.job?6+Math.random()*7:3+Math.random()*9;if(p.gone||(this.list.length>want&&!p.job)){this.list.splice(k,1);continue}}
        else{const dx=q.x-p.x,dz=q.z-p.z,L=Math.hypot(dx,dz),step=p.v*dt*(storm>.1?1.25:1);if(L<=step){p.x=q.x;p.z=q.z;p.n++}else{p.x+=dx/L*step;p.z+=dz/L*step;const a=Math.atan2(-dz,dx);let da=a-p.a;da=Math.atan2(Math.sin(da),Math.cos(da));p.a+=da*Math.min(1,dt*7)}p.show=true;p.walk=1}
      }else{
        p.wait-=dt;p.walk=0;if(p.job&&p.spot){p.show=true;p.x=p.spot.x;p.z=p.spot.z;p.a=p.spot.a}
        if(p.wait<=0){
          p.spot=null;p.job=false;let to;const r=Math.random();
          if(this.list.length>want){to=pick(this.homes);p.gone=true}
          else if(this.sites.length&&r<.38&&!night){to=pick(this.sites);p.job=true}
          else if(this.works.length&&r<.8&&!dusk&&hour>6)to=pick(this.works);else if(this.halls.length&&r<.6)to=pick(this.halls);else to=pick(this.homes);
          if(to===p.at){p.wait=1+Math.random()*2}else{const w=this.route(p.at,to);if(w){p.path=w;p.n=0;p.to=to;p.x=w[0].x;p.z=w[0].z;const e=w[w.length-1],pre=w[w.length-2];if(p.job){const c=this.doors.get(to.id),u=(Math.random()-.5)*1.1;e.x=c.x+c.dz*u;e.z=c.z-c.dx*u;p.spot={x:e.x,z:e.z,a:Math.atan2(c.dz,-c.dx)}}else if(B[to.type].out&&!B[to.type].inside){const c=this.doors.get(to.id),u=(Math.random()-.5)*1.4;e.x=c.x+c.dz*u;e.z=c.z-c.dx*u;p.spot={x:e.x,z:e.z,a:Math.random()*6};p.job=true}}else{p.wait=4;if(!this.doors.has(p.at.id))p.at=pick(this.homes)}}
        }
      }
      if(!p.show||shown>=MAX)continue;const m=this.mesh[p.k];if(n[p.k]>=m.instanceMatrix.count)continue;shown++;
      const w=this.t*p.v*9+p.ph,bob=p.walk?Math.abs(Math.sin(w))*.045:p.job?Math.max(0,Math.sin(w*.8))*.05:0;
      O.position.set(p.x,.14+bob,p.z);O.rotation.set(p.walk?Math.sin(w)*.09:0,p.a,p.job&&!p.walk?-Math.max(0,Math.sin(w*.8))*.3:0,'YXZ');O.scale.setScalar(p.s);O.updateMatrix();m.setMatrixAt(n[p.k]++,O.matrix);
    }
    /* newcomers walk in along the track */
    for(const q of this.guests||[]){q.x-=dt*1.15;for(const g of q.l){const k=g.k,m=this.mesh[k];if(n[k]>=m.instanceMatrix.count||q.x+g.dx<X(8)-q.stop)continue;const w=this.t*9+g.ph;O.position.set(q.x+g.dx,.16+Math.abs(Math.sin(w))*.045,Z(F.rail)+.75+g.dz);O.rotation.set(Math.sin(w)*.09,Math.PI,0,'YXZ');O.scale.setScalar(g.s);O.updateMatrix();m.setMatrixAt(n[k]++,O.matrix)}}
    this.guests=(this.guests||[]).filter(q=>q.x>X(7));
    /* skaters */
    if(s.flags.pond&&awake>.5&&s.thaw<.25)for(let k=0;k<4;k++){const a=this.t*(.55+k*.07)+k*1.7,m=this.mesh[k];if(n[k]>=m.instanceMatrix.count)continue;O.position.set(X(7.5)+Math.cos(a)*(1.1-k*.1),.2,Z(F.rail)+Math.sin(a)*.5);O.rotation.set(0,-a-Math.PI/2,-.12,'YXZ');O.scale.setScalar(.68);O.updateMatrix();m.setMatrixAt(n[k]++,O.matrix)}
    this.mesh.forEach((m,k)=>{m.count=n[k];m.instanceMatrix.needsUpdate=true});
    this.runDogs(dt,s,awake,trip);
  }
  runDogs(dt,s,awake,trip){
    let a=0,b=0;const O=this.o,post=s.b.find(q=>q.type==='trailhead'&&!q.left),d=post&&this.doors.get(post.id);
    if(s.sled&&d&&!trip){
      while(this.pack.length<5)this.pack.push({x:d.x,z:d.z,a:0,tx:d.x,tz:d.z,w:Math.random()*4,ph:Math.random()*9});
      this.pack.forEach((g,k)=>{
        const pal=k===0&&this.list.find(p=>p.show&&p.walk);if(pal){g.tx=pal.x-.5*Math.cos(pal.a);g.tz=pal.z+.5*Math.sin(pal.a);g.w=1}
        const dx=g.tx-g.x,dz=g.tz-g.z,L=Math.hypot(dx,dz),run=L>.12;if(run){const v=Math.min(L,dt*(k?1.1:1.7));g.x+=dx/L*v;g.z+=dz/L*v;g.a=Math.atan2(-dz,dx)}else if((g.w-=dt)<0){g.w=2+Math.random()*6;const u=Math.random()*6.28,r=.3+Math.random()*.7;g.tx=d.x+Math.cos(u)*r;g.tz=d.z+Math.sin(u)*r*.8}
        if(k&&awake<.2)return;const m=k%2?this.dogs2:this.dogs,w=this.t*14+g.ph;O.position.set(g.x,.13+(run?Math.abs(Math.sin(w))*.04:0),g.z);O.rotation.set(0,g.a,run?Math.sin(w)*.08:0,'YXZ');O.scale.setScalar(1.05);O.updateMatrix();m.setMatrixAt(k%2?b++:a++,O.matrix)});
    }
    this.dogs.count=a;this.dogs2.count=b;this.dogs.instanceMatrix.needsUpdate=this.dogs2.instanceMatrix.needsUpdate=true;
  }
  welcome(n=4){(this.guests=this.guests||[]).push({x:X(11)+7,stop:Math.random()*2,l:Array.from({length:n},(_,k)=>({k:(k*2+(Math.random()*3|0))%KINDS,dx:k*.55+Math.random()*.2,dz:(k%2?.18:-.18),ph:k*1.3,s:k===3?.72:.95}))})}
}
