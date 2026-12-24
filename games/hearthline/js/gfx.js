/* Shared drawing tools: the grainy "printed" material that everything is painted with, and a small
   kit for building shapes out of coloured triangles. There are no image files: every model is made here. */
import * as T from '../lib/three.module.min.js';
export {T};

/* ---- things every material shares ---- */
export const U={
  uTime:{value:0},
  uGrain:{value:null},          // a little square of noise, laid over the screen like paper grain
  uGrainPx:{value:1.5},         // screen pixels to one speck
  uGrainAmt:{value:1},
  uNight:{value:0},             // 0 full day, 1 full night
  uWind:{value:new T.Vector2(1,0)},
  uHaze:{value:new T.Color('#27406b')},
  uHazeNear:{value:40},uHazeFar:{value:120},
  uSkyAmb:{value:new T.Color('#4a63a0')},uGroundAmb:{value:new T.Color('#1b2846')},
  /* the town's heat, painted by world.js: r melted ground, g warm light, b trodden snow */
  uHeat:{value:null},uHeatB:{value:null},uHeatMix:{value:1},uHeatBox:{value:new T.Vector4(-14,-14,28,28)},
  uGlow:{value:new T.Color('#ff9a3d')},uGlowAmt:{value:1},
  uThaw:{value:0},              // 0 frozen, 1 the ending
};

(function makeGrain(){
  const n=128,a=new Float32Array(n*n);let s=7;
  const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let i=0;i<a.length;i++)a[i]=r();
  /* take away the slow part of the noise so that it looks like even specks and not like clouds */
  const b=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let m=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)m+=a[((y+j+n)%n)*n+(x+i+n)%n];
    b[y*n+x]=a[y*n+x]-m/9*.8;
  }
  const order=Array.from(b.keys()).sort((i,j)=>b[i]-b[j]),d=new Uint8Array(n*n);
  order.forEach((i,k)=>d[i]=k/order.length*256|0);
  const t=new T.DataTexture(d,n,n,T.RedFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;
  U.uGrain.value=t;
})();

export const GRAIN=`
uniform sampler2D uGrain;uniform float uGrainPx,uGrainAmt;
float speck(){return texture2D(uGrain,floor(gl_FragCoord.xy/uGrainPx)/128.).r-.5;}
/* a soft edge turned into specks: strongest half way between dark and light */
float grainy(float v,float k){return clamp(v+speck()*k*uGrainAmt*4.*v*(1.-v),0.,1.);}
`;

/* The spring at the very end. It starts in the town, spreads in patches and climbs the hills last.
   x: how clear the ground is here, y: how long it has been clear, from straw to green */
export const MELT=`
float mh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float mn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mh(i),mh(i+vec2(1,0)),f.x),mix(mh(i+vec2(0,1)),mh(i+vec2(1,1)),f.x),f.y);}
vec2 meltAt(vec2 p,float y,float t){
  if(t<=0.)return vec2(0.);float r=length(p);
  float a=.03+smoothstep(2.,16.,r)*.2+smoothstep(12.,60.,r)*.16+mn(p*.21+7.)*.33+mn(p*.57)*.15+(mn(p*2.9)-.5)*.1+(mn(p*7.1)-.5)*.05+smoothstep(4.5,15.,y)*1.3;
  return vec2(smoothstep(a-.045,a+.045,t*1.02),clamp((t*1.02-a)*3.2,0.,1.));
}
vec3 grassAt(vec2 p,float k){
  float a=mn(p*5.),b=mn(p*13.),c=mn(p*.4+3.);
  vec3 straw=mix(vec3(.24,.18,.09),vec3(.40,.31,.16),a*.6+b*.4),green=mix(vec3(.09,.19,.06),vec3(.27,.40,.10),a*.4+b*.25+c*.35);
  return mix(straw,green,k);
}`;

/* Every solid thing uses this. Extra numbers on each corner say what it is:
   aE: 0 plain, 1 a window, 2 a flame or lamp that is always lit, 3 a hot pipe
   aS: how thick the snow lies here when nothing warms it (the corner sinks into the roof as uSnow falls) */
export function paint(o={}){
  const m=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:o.side||T.FrontSide,transparent:!!o.transparent,opacity:o.opacity??1});
  const u=m.u={
    uSnow:{value:o.snow??1},uWin:{value:new T.Color(o.win||'#ffc566')},uWinAmt:{value:o.winAmt??0},uHot:{value:o.hot??0},
    uGhost:{value:new T.Color('#000')},uGhostAmt:{value:0},uRise:{value:1},uSeed:{value:o.seed??Math.random()*10},uLand:{value:o.land??0},
    uLamp:{value:new T.Vector4(0,1,0,0)},uLampCol:{value:new T.Color(o.lamp||'#ffb45e')},uDim:{value:1},uFrost:{value:0},
  };
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u,U);
    s.vertexShader=`attribute float aE;attribute float aS;varying float vE;varying float vSn;varying vec3 vW;uniform float uSnow,uRise,uThaw;\n`+s.vertexShader
      .replace('#include <begin_vertex>',`vec3 transformed=position;vE=aE;vSn=step(.001,aS);
        transformed.y-=aS*(1.-uSnow*(1.-smoothstep(0.,.6,uThaw)))*1.15;transformed.y*=uRise;`)
      .replace('#include <project_vertex>',`#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz;`);
    s.fragmentShader=`varying float vE;varying float vSn;varying vec3 vW;
      uniform vec3 uWin,uGhost,uHaze,uSkyAmb,uGroundAmb,uGlow;uniform float uWinAmt,uHot,uGhostAmt,uTime,uSeed,uNight,uHazeNear,uHazeFar,uGlowAmt,uHeatMix,uSnow,uThaw,uLand,uDim,uFrost;uniform vec4 uLamp;uniform vec3 uLampCol;
      uniform sampler2D uHeat,uHeatB;uniform vec4 uHeatBox;
      ${GRAIN}${MELT}\n`+s.fragmentShader
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`
        vec3 alb=diffuseColor.rgb;
        if(vSn>.5&&uSnow<.02)discard;
        float white=min(alb.r,min(alb.g,alb.b));
        if(uThaw>0.&&uLand>-.5){vec2 m=meltAt(vW.xz,vW.y,uThaw);float k=uLand>.5?m.x:smoothstep(.2,.7,uThaw)*smoothstep(.6,.7,white)*smoothstep(.62,.4,vW.y);if(k>0.)alb=mix(alb,grassAt(vW.xz,uLand>.5?m.y:uThaw),k);}
        if(uFrost>0.)alb=mix(alb,vec3(.55,.72,.9),uFrost*(.45+.4*smoothstep(.2,1.,normal.y+speck())));
        float up=normal.y*.5+.5;vec3 wn=inverseTransformDirection(normal,viewMatrix);up=wn.y*.5+.5;
        vec3 dir=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.001));
        float dl=clamp(max(dir.r,max(dir.g,dir.b)),0.,1.);
        dir*=grainy(dl,.3)/max(dl,.001);
        vec3 amb=mix(uGroundAmb,uSkyAmb,grainy(up,.2));
        /* light from the town's lamps and windows, taken from the painted heat map */
        vec2 hu=(vW.xz-uHeatBox.xy)/uHeatBox.zw;
        float g=mix(texture2D(uHeat,hu).g,texture2D(uHeatB,hu).g,uHeatMix);
        if(hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.)g=0.;
        g=g*g*(3.-2.*g);g=grainy(g*exp(-max(vW.y,0.)*.8)*(.5+.5*(1.-up)),.5)*uGlowAmt;
        vec3 outgoingLight=alb*(dir+amb*(1.-.4*g)+mix(vec3(1.,.32,.08),vec3(1.,.6,.24),smoothstep(.1,.8,g))*g*1.5)*uDim;
        if(uLamp.w>0.){vec3 L=uLamp.xyz-vW;float r2=dot(L,L);float ll=(.25+.75*max(0.,dot(wn,normalize(L))))/(1.+r2*.42);ll=grainy(clamp(ll*1.25,0.,1.),.45);outgoingLight+=alb*mix(uLampCol*vec3(1.,.5,.3),uLampCol*1.15,smoothstep(.05,.6,ll))*ll*uLamp.w*2.3;}
        float fl=.93+.07*sin(uTime*7.+uSeed*9.)*sin(uTime*3.1+uSeed);
        if(vE>.5&&vE<1.5){vec3 dark=vec3(.035,.055,.1);outgoingLight=mix(outgoingLight*.35+dark,uWin*(1.05+.1*speck())*mix(1.,fl,.5),uWinAmt);}
        else if(vE>1.5&&vE<2.5)outgoingLight=vec3(1.,.72,.34)*1.25*fl;
        else if(vE>2.5)outgoingLight=mix(outgoingLight,vec3(1.,.42,.12)*(.8+.25*fl)*(1.+.25*speck()),uHot);
        float hz=smoothstep(uHazeNear,uHazeFar,length(vW-cameraPosition));
        outgoingLight=mix(outgoingLight,uHaze,grainy(hz,.5));
        outgoingLight=mix(outgoingLight,uGhost,uGhostAmt);
        `);
  };
  m.customProgramCacheKey=()=>'paint'+(o.side||0);
  return m;
}

/* ---- building shapes ---- */
const col=new Map(),V=(x,y,z)=>new T.Vector3(x,y,z);
export const hue=c=>{if(typeof c!=='string')return c;let v=col.get(c);if(!v)col.set(c,v=new T.Color(c));return v};
let seed=1;
export const rnd=()=>{seed=(seed*16807)%2147483647;return(seed&0xfffff)/0x100000};
export const reseed=n=>{seed=(n*7919+13)%2147483647||1;for(let i=0;i<4;i++)rnd()};

export class Shape{
  constructor(){this.p=[];this.c=[];this.e=[];this.s=[];this.m=new T.Matrix4();this.st=[];this.shade=.2}
  /* do some drawing somewhere else: at(x,y,z, turn, scale, draw) */
  at(x,y,z,ry,k,fn){
    if(typeof ry==='function'){fn=ry;ry=0;k=1}else if(typeof k==='function'){fn=k;k=1}
    this.st.push(this.m.clone());
    this.m.multiply(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(typeof ry==='number'?new T.Euler(0,ry,0):new T.Euler(...ry)),typeof k==='number'?V(k,k,k):V(...k)));
    fn(this);this.m=this.st.pop();return this;
  }
  tri(a,b,c,color,o={}){
    const k=hue(color),j=1+(rnd()-.5)*(o.vary??.07),pts=[a,b,c];
    for(let i=0;i<3;i++){
      const q=pts[i].clone().applyMatrix4(this.m);this.p.push(q.x,q.y,q.z);
      const sh=(o.sh?o.sh[i]:1)*j;this.c.push(k.r*sh,k.g*sh,k.b*sh);
      this.e.push(o.e||0);this.s.push(o.s?(o.s.length?o.s[i]:o.s):0);
    }
    return this;
  }
  quad(a,b,c,d,color,o={}){
    const sh=o.sh,s=o.s&&o.s.length?o.s:null,v={...o,vary:0},j=1+(rnd()-.5)*(o.vary??.07),k=hue(color).clone().multiplyScalar(j);
    this.tri(a,b,c,k,{...v,sh:sh&&[sh[0],sh[1],sh[2]],s:s?[s[0],s[1],s[2]]:o.s});
    return this.tri(a,c,d,k,{...v,sh:sh&&[sh[0],sh[2],sh[3]],s:s?[s[0],s[2],s[3]]:o.s});
  }
  /* a box standing on y. tx and tz make the top narrower. */
  box(x,y,z,w,h,d,color,o={}){
    const a=w/2,b=d/2,ta=a*(o.tx??1),tb=b*(o.tz??1),lo=1-(o.shade??this.shade),
      p=[V(x-a,y,z-b),V(x+a,y,z-b),V(x+a,y,z+b),V(x-a,y,z+b),V(x-ta,y+h,z-tb),V(x+ta,y+h,z-tb),V(x+ta,y+h,z+tb),V(x-ta,y+h,z+tb)],
      f={...o,sh:[lo,lo,1,1]},skip=o.skip||'';
    if(!skip.includes('s'))this.quad(p[3],p[2],p[6],p[7],o.front||color,f);
    if(!skip.includes('e'))this.quad(p[2],p[1],p[5],p[6],color,f);
    if(!skip.includes('n'))this.quad(p[1],p[0],p[4],p[5],color,f);
    if(!skip.includes('w'))this.quad(p[0],p[3],p[7],p[4],color,f);
    if(!skip.includes('t'))this.quad(p[7],p[6],p[5],p[4],o.top||color,o);
    if(skip.includes('B'))this.quad(p[0],p[1],p[2],p[3],color,o);
    return this;
  }
  /* a gabled roof with its ridge along x. over: how far it hangs past the walls. snow: how thick. */
  gable(x,y,z,w,h,d,color,o={}){
    const a=w/2+(o.over??.1),b=d/2+(o.over??.1),t=o.t??.07,drop=(o.over??.1)*h/(d/2),y0=y-drop,wall=o.wall;
    if(wall)for(const s of [-1,1]){const X=x+s*w/2,q=[V(X,y,z+d/2*s),V(X,y,z-d/2*s),V(X,y+h,z)];this.tri(...q,wall,{sh:[1,1,1]})}
    const slab=(lift,thick,c,oo={},g=0)=>{
      for(const s of [-1,1]){
        const e=b+g,A=a+g*.6,ye=y0-g*h/(d/2)*.9+lift,yr=y+h+lift,
          p=[V(x-A,ye,z+s*e),V(x+A,ye,z+s*e),V(x+A,yr,z),V(x-A,yr,z)],q=p.map(v=>v.clone().setY(v.y-thick)),S=oo.s;
        const ord=s>0?p:[p[1],p[0],p[3],p[2]];
        this.quad(...ord,c,{...oo,sh:[.9,.9,1.04,1.04]});
        const u=s>0?[q[0],q[1],p[1],p[0]]:[q[1],q[0],p[0],p[1]];this.quad(...u,c,{...oo,sh:[.78,.78,.85,.85]});
        for(const k of [0,1]){const i=k?1:0,j=k?2:3,w=[q[i],q[j],p[j],p[i]];this.quad(...((s>0)===(k===0)?[w[1],w[0],w[3],w[2]]:w),c,{...oo,sh:[.8,.8,.88,.88]})}
      }
    };
    slab(t,t,color);
    if(o.snow!==0)slab(t+(o.snow??.13),(o.snow??.13)+.01,o.snowColor||SNOW,{s:(o.snow??.13)+.03},.015);
    return this;
  }
  /* a round thing standing on y. r2 is the radius at the top. o.x lays it along x, o.z along z. */
  cyl(x,y,z,r,h,n,color,o={}){
    const r2=o.r2??r,lay=o.lay,P=(a,k,R)=>{const u=Math.cos(a)*R,v=Math.sin(a)*R;return lay==='x'?V(x+k*h,y+u,z+v):lay==='z'?V(x+v,y+u,z+k*h):V(x+v,y+k*h,z+u)},lo=lay?1:1-(o.shade??this.shade),q0=o.a0??0,q1=o.a1??Math.PI*2;
    for(let i=0;i<n;i++){
      const a=q0+(q1-q0)*i/n,b=q0+(q1-q0)*(i+1)/n;
      this.quad(P(a,0,r),P(b,0,r),P(b,1,r2),P(a,1,r2),color,{...o,vary:.04,sh:[lo,lo,1,1]});
      if(o.cap!==0)this.tri(P(a,1,r2),P(b,1,r2),P(0,1,0),o.top||color,{...o,vary:0});
      if(lay||o.base)this.tri(P(b,0,r),P(a,0,r),P(0,0,0),o.end||color,{...o,vary:0});
    }
    return this;
  }
  cone(x,y,z,r,h,n,color,o={}){return this.cyl(x,y,z,r,h,n,color,{...o,r2:.001,cap:0})}
  /* a lump: a squashed ball with a few flat sides */
  lump(x,y,z,rx,ry,rz,color,o={}){
    const g=new T.IcosahedronGeometry(1,o.d??1),p=g.attributes.position,w=o.rough??.12;
    const mv=new Map(),key=i=>`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    const at=i=>{const k=key(i);let v=mv.get(k);if(!v){const j=1+(rnd()-.5)*w*2;v=V(x+p.getX(i)*rx*j,Math.max(o.floor??-1e9,y+p.getY(i)*ry*j),z+p.getZ(i)*rz*j);v.h=p.getY(i)*.5+.5;mv.set(k,v)}return v};
    for(let i=0;i<p.count;i+=3){const a=at(i),b=at(i+1),c=at(i+2),lo=o.lo??.72,f=v=>lo+(1-lo)*v.h;this.tri(a,b,c,color,{...o,vary:o.vary??.05,sh:[f(a),f(b),f(c)]})}
    return this;
  }
  /* a window: frame, lit pane and bars. face: s e n w */
  win(x,y,z,w,h,face='s',o={}){
    const ry={s:0,e:Math.PI/2,n:Math.PI,w:-Math.PI/2}[face];
    return this.at(x,y,z,ry,()=>{
      const f=o.frame||'#e9dcc0',t=.028;
      this.quad(V(-w/2,0,.012),V(w/2,0,.012),V(w/2,h,.012),V(-w/2,h,.012),'#ffd48a',{e:1,vary:0});
      this.box(0,h-t/2,.012,w+t*2,t,.035,f);this.box(0,-t/2,.02,w+t*3.4,t,.06,f);
      this.box(-w/2-t/2,0,.012,t,h,.03,f);this.box(w/2+t/2,0,.012,t,h,.03,f);
      if(o.bars!==0){this.box(0,0,.016,t*.55,h,.016,f);if(h>.2)this.box(0,h*.52,.016,w,t*.55,.016,f)}
    });
  }
  door(x,y,z,w,h,face='s',color='#5b3a2a'){
    const ry={s:0,e:Math.PI/2,n:Math.PI,w:-Math.PI/2}[face];
    return this.at(x,y,z,ry,()=>{this.box(0,0,.01,w+.06,h+.03,.03,'#e9dcc0');this.box(0,0,.03,w,h,.03,color);this.box(w*.28,h*.45,.05,.02,.02,.02,'#d9a94a')});
  }
  lamp(x,y,z,r=.035){return this.box(x,y-r*.4,z,r*2.4,r*.5,r*2.4,'#2b2a30').box(x,y,z,r*2,r*2.4,r*2,'#ffce7a',{e:2,vary:0}).box(x,y+r*2.4,z,r*2.6,r*.7,r*2.6,'#2b2a30',{tx:.5,tz:.5})}
  geo(){
    const g=new T.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),k));
    f('position',this.p,3);f('color',this.c,3);f('aE',this.e,1);f('aS',this.s,1);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}
export const SNOW='#e6eef8';
export const mesh=(shape,mat,o={})=>{const m=new T.Mesh(shape.geo?shape.geo():shape,mat||paint(o));m.castShadow=o.cast!==false;m.receiveShadow=o.receive!==false;return m};
export const v3=V;
