/* Small pictures of every building for the panels, taken from the same models that stand in the town. */
import {T,U,paint,mesh,Shape,SNOW,v3} from './gfx.js';
import {M} from './world.js';
import {BUILDINGS as B} from './data.js';

export function bakeThumbs(town,s,out,list){
  const w=town.w,r=w.r,P=136,S=new T.Scene(),cam=new T.PerspectiveCamera(20,1,.5,60),old=r.getSize(new T.Vector2()),dpr=r.getPixelRatio();
  const keep={};for(const k of ['uNight','uGlowAmt','uThaw','uHazeNear','uHazeFar'])keep[k]=U[k].value;const sky=U.uSkyAmb.value.clone(),gnd=U.uGroundAmb.value.clone(),clear=r.getClearColor(new T.Color()),grain=U.uGrainPx.value;
  const sun=new T.DirectionalLight('#ffd9b0',4.2);sun.position.set(-4,6,5);S.add(sun);const f=new Shape();f.shade=0;f.box(0,-.2,0,30,.2,30,SNOW,{vary:0});const floor=mesh(f,paint(),{cast:false,receive:false});S.add(floor);
  U.uNight.value=.55;U.uGlowAmt.value=0;U.uThaw.value=0;U.uHazeNear.value=90;U.uHazeFar.value=200;U.uSkyAmb.value.set('#7d8fc6');U.uGroundAmb.value.set('#4b5488');U.uGrainPx.value=1;const mix=U.uHeatMix.value;
  const c=document.createElement('canvas');c.width=c.height=P;const g=c.getContext('2d');r.shadowMap.enabled=false;r.setPixelRatio(1);r.setSize(P,P,false);r.setClearColor('#5f76b4');
  for(const t of list||['engine','carriage',...Object.keys(B).filter(k=>k!=='engine'&&k!=='carriage')]){
    let shape,size=B[t].size||1,look=.62;if(t==='engine'){shape=M.engine().shape;size=1.7;look=.75}else if(t==='carriage'){shape=M.carriage().shape;size=1.8}else if(t==='main'){shape=M.main(10,0,false);size=.95;look=.12}else shape=M.MODELS[t](t==='hall'?0:1).shape;
    const q=paint({winAmt:.9,hot:t==='main'?1:0}),m=mesh(shape,q,{cast:false,receive:false});q.u.uSnow.value=t==='main'?0:.55;S.add(m);const d=size*(t==='engine'||t==='carriage'?6.3:7.6);cam.position.set(-d*.42,d*.52,d*.8);cam.lookAt(0,look*(size>1?1.2:1),0);r.render(S,cam);g.drawImage(r.domElement,0,0,P,P);out[t]=c.toDataURL('image/jpeg',.86);S.remove(m);m.geometry.dispose();q.dispose();
  }
  floor.geometry.dispose();r.shadowMap.enabled=true;r.shadowMap.needsUpdate=true;r.setClearColor(clear);r.setPixelRatio(dpr);r.setSize(old.x,old.y,false);for(const k in keep)U[k].value=keep[k];U.uSkyAmb.value.copy(sky);U.uGroundAmb.value.copy(gnd);U.uGrainPx.value=grain;U.uHeatMix.value=mix;w.render(0);
}
