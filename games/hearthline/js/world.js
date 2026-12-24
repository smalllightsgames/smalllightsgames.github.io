/* The town as you see it: land, sky, weather, buildings, smoke, people and the camera.
   It only reads the game's state and never changes it. */
import {T,U,GRAIN,MELT,paint,mesh,Shape,SNOW,hue,v3,reseed,rnd} from './gfx.js';
import * as M from './models.js';
import {N,WEST,FEATURES} from './map.js';

export const LOT=2,X=i=>(i-(N-1)/2)*LOT,Z=j=>(j-(N-1)/2)*LOT,lotAt=(x,z)=>[Math.round(x/LOT+(N-1)/2),Math.round(z/LOT+(N-1)/2)];
const BOX=36,HALF=BOX/2,MAPPX=640;      // the painted heat map covers this square
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=t=>t*t*(3-2*t);

/* Light through the day. Each line: hour, sun, sun strength, sky light, ground light, haze, top of the sky, night */
const HOURS=[
  [0,'#8fb0ff',.5,'#2f4a88','#101a33','#1b2f54','#081028',1],
  [6,'#8fb0ff',.5,'#344e90','#131d38','#24406b','#0c1836',1],
  [7.6,'#ffb089',.95,'#6d74ad','#3a3a63','#d59a92','#33508c',.55],
  [9.5,'#ffe2c4',1.5,'#8fa8d4','#56678f','#b9cbe0','#5f86bd',.06],
  [13,'#fff0dc',1.62,'#9ab2da','#5f7098','#c6d5e6','#6d95c8',0],
  [15.4,'#ffd9a8',1.4,'#8d9fd0','#58618c','#d3bdb9','#5d80b8',.12],
  [17,'#ff9a6b',1.1,'#6f6ca8','#3c3460','#e39a86','#3c4c8a',.55],
  [18.6,'#a493e0',.62,'#3f4e92','#182040','#404a7a','#141e46',.95],
  [24,'#8fb0ff',.5,'#2f4a88','#101a33','#1b2f54','#081028',1],
].map(([h,a,b,c,d,e,f,n])=>({h,sun:new T.Color(a),k:b,sky:new T.Color(c),gnd:new T.Color(d),haze:new T.Color(e),top:new T.Color(f),n}));
const STORM={sun:new T.Color('#b9cbe8'),sky:new T.Color('#5d78a6'),gnd:new T.Color('#33466a'),haze:new T.Color('#5b7398'),top:new T.Color('#41587c')};

export class World{
  constructor(canvas,o={}){
    this.canvas=canvas;this.calm=!!o.calm;
    const r=this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});
    r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;r.setClearColor('#22395f');
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(27,1,.5,400);
    this.view={x:0,z:1,d:27,yaw:-.52,pitch:.78};this.goal={...this.view};
    this.sun=new T.DirectionalLight('#fff',1);this.sun.castShadow=true;this.sun.position.set(-17,22,11);const c=this.sun.shadow.camera;c.left=c.bottom=-21;c.right=c.top=21;c.near=1;c.far=70;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.0006;this.sun.shadow.normalBias=.03;this.sun.shadow.radius=2.4;
    this.scene.add(this.sun,this.sun.target);
    this.things=new Map();this.hour=12;this.storm=0;this.snowing=.3;this.t=0;
    this.makeGround();this.makeSky();this.makeLand();this.makeSnow();this.makeSmoke();this.makeGlow();this.makeBirds();
    this.resize();
  }
  resize(){
    const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,dpr=Math.min(devicePixelRatio||1,this.maxDpr||2);
    this.r.setPixelRatio(dpr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.w=w;this.h=h;U.uGrainPx.value=Math.max(1,dpr*.62);
  }

  /* ---- land ---- */
  makeGround(){
    const mk=()=>{const c=document.createElement('canvas');c.width=c.height=MAPPX;const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.flipY=false;return{c,g:c.getContext('2d',{willReadFrequently:false}),t}};
    this.heat=[mk(),mk()];for(const h of this.heat){h.g.fillStyle='#000';h.g.fillRect(0,0,MAPPX,MAPPX);h.t.needsUpdate=true}
    U.uHeat.value=this.heat[0].t;U.uHeatB.value=this.heat[1].t;U.uHeatBox.value.set(-HALF,-HALF,BOX,BOX);U.uHeatMix.value=1;
    const g=new T.PlaneGeometry(BOX,BOX,150,150);g.rotateX(-Math.PI/2);
    const m=new T.MeshLambertMaterial();
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,U);
      const field=`uniform sampler2D uHeat,uHeatB;uniform float uHeatMix,uThaw;uniform vec4 uHeatBox;${MELT}
        float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        vec3 heatAt(vec2 p){vec2 u=(p-uHeatBox.xy)/uHeatBox.zw;return mix(texture2D(uHeat,u).rgb,texture2D(uHeatB,u).rgb,uHeatMix);}
        float bareAt(vec2 p,float melt){float n=noise(p*3.1)*.6+noise(p*7.3)*.4;return max(smoothstep(.36,.6,melt+(n-.5)*.34),meltAt(p,0.,uThaw).x);}
        float topAt(vec2 p){vec3 h=heatAt(p);float b=bareAt(p,h.r);return .27*(1.-b)*(1.-h.b*.62)+(noise(p*1.3)-.5)*.05*(1.-b);}`;
      s.vertexShader='varying vec3 vW;'+field+'\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y=topAt(position.xz);vW=transformed;');
      s.fragmentShader=`varying vec3 vW;uniform vec3 uSkyAmb,uGroundAmb,uGlow,uHaze;uniform float uGlowAmt,uTime,uNight,uHazeNear,uHazeFar;${GRAIN}`+field+'\n'+s.fragmentShader
        .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
          vec2 P=vW.xz;float e=.07;float h0=topAt(P);vec3 gn=normalize(vec3((h0-topAt(P+vec2(e,0.)))/e,1.,(h0-topAt(P+vec2(0.,e)))/e));
          normal=normalize((viewMatrix*vec4(gn,0.)).xyz);`)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',`
          vec3 H=heatAt(P);float bare=bareAt(P,H.r);
          float n1=noise(P*5.),n2=noise(P*13.);
          vec3 snow=mix(vec3(.80,.87,.96),vec3(.90,.94,1.),noise(P*.7));
          snow=mix(snow,vec3(.55,.62,.76),smoothstep(.15,.75,H.b+(n2-.5)*.25)*.72);
          vec3 earth=mix(vec3(.115,.085,.08),vec3(.20,.15,.125),n1*.7+n2*.3);
          if(uThaw>0.){vec2 m=meltAt(P,0.,uThaw);vec3 grass=grassAt(P,m.y);
            vec2 fq=P*7.,fi=floor(fq);float fh=mh(fi+11.),fd=length(fract(fq)-.3-.4*vec2(mh(fi+3.),mh(fi+5.)));
            if(fh>.955&&m.y>.75)grass=mix(grass,fh>.985?vec3(.95,.62,.72):fh>.97?vec3(1.,.80,.22):vec3(.95,.95,.88),step(fd,.2*smoothstep(.75,1.,m.y)));
            earth=mix(earth,grass,m.x*smoothstep(.8,.25,H.r*.75+H.b*.8+n2*.2));}
          float wet=smoothstep(.2,.8,bare)*(1.-smoothstep(.8,1.,bare));earth*=1.-wet*.35;
          vec3 alb=mix(snow,earth,bare);
          vec3 dir=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.001));float dl=clamp(max(dir.r,max(dir.g,dir.b)),0.,1.);dir*=grainy(dl,.3)/max(dl,.001);
          vec3 amb=mix(uGroundAmb,uSkyAmb,.62+.38*gn.y);
          float g=grainy(H.g*H.g*(3.-2.*H.g),.5)*uGlowAmt;
          vec3 warm=mix(vec3(1.,.30,.07),vec3(1.,.62,.24),smoothstep(.1,.8,g));
          vec3 outgoingLight=alb*(dir+amb*(1.-.72*g)+warm*g*(1.8-.62*g));
          outgoingLight+=(1.-bare)*step(.492,speck())*step(.72,hash(floor(gl_FragCoord.xy/uGrainPx/3.)+floor(uTime*.7)))*(.16+.5*g)*(1.-uThaw);
          float hz=smoothstep(uHazeNear,uHazeFar,length(vW-cameraPosition));outgoingLight=mix(outgoingLight,uHaze,grainy(hz,.5));`);
    };
    const q=this.ground=new T.Mesh(g,m);q.receiveShadow=true;q.frustumCulled=false;this.scene.add(q);
  }
  makeSky(){
    this.sky={uTop:{value:new T.Color()},uLow:{value:new T.Color()},uAur:{value:0},uStars:{value:0}};
    const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...U,...this.sky},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec3 d;uniform vec3 uTop,uLow;uniform float uAur,uStars,uTime;${GRAIN}
        float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
        float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
        void main(){vec3 n=normalize(d);float t=grainy(smoothstep(-.02,.55,n.y),.6);vec3 c=mix(uLow,uTop,t);
          vec2 s=vec2(atan(n.x,n.z)*60.,n.y*70.);vec2 q=floor(s);float r=h1(q);vec2 o=fract(s)-.5-(vec2(h1(q+3.),h1(q+7.))-.5)*.7;
          c+=step(.955,r)*smoothstep(.12*r,.0,length(o))*uStars*smoothstep(.03,.2,n.y)*(.7+.3*sin(uTime*2.+r*90.));
          float a=atan(n.x,-n.z);float w=n1(vec2(a*2.2+uTime*.02,1.))*.22+n1(vec2(a*6.-uTime*.03,4.))*.08;float y=n.y-.12-w;
          float cur=smoothstep(0.,.03,y)*exp(-y*9.)*(.55+.45*n1(vec2(a*26.+uTime*.12,2.)));c+=grainy(clamp(cur,0.,1.),.8)*uAur*mix(vec3(.15,.95,.62),vec3(.42,.3,.95),clamp(y*4.,0.,1.));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`});
    const s=new T.Mesh(new T.SphereGeometry(300,32,20),m);s.renderOrder=-10;s.frustumCulled=false;this.skyMesh=s;this.scene.add(s);
  }
  makeLand(){
    /* everything outside the town: a shelf of snow that rises into hills, with a frozen river to the south */
    reseed(99);const h=this.landAt=(x,z)=>{
      const d=Math.max(Math.abs(x),Math.abs(z)),r=Math.hypot(x,z),out=clamp((d-13)/22);
      let y=.24+out*out*7*(.55+.45*Math.sin(x*.13+1.7)*Math.cos(z*.11))+out*(Math.sin(x*.31)*Math.cos(z*.27)*1.1);
      const back=clamp((-z-16)/40);y+=back*back*16*(.6+.4*Math.sin(x*.09+.6))+clamp((r-52)/40)*14;
      const river=this.riverAt(x),k=Math.abs(z-river);if(z>12)y=lerp(-.35,y*.6,clamp((k-2.4)/3.4));
      return y;
    };
    const g=new T.PlaneGeometry(230,230,96,96);g.rotateX(-Math.PI/2);const p=g.attributes.position;
    /* bunch the corners up near the town, where they are seen most */
    for(let i=0;i<p.count;i++){let x=p.getX(i)/115,z=p.getZ(i)/115;x=Math.sign(x)*Math.pow(Math.abs(x),1.55)*115;z=Math.sign(z)*Math.pow(Math.abs(z),1.55)*115;p.setXYZ(i,x,0,z)}
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.max(Math.abs(x),Math.abs(z)),inside=d<HALF-1.2;p.setY(i,inside?(d<HALF-5?-.6:-.07):h(x,z)+(rnd()-.5)*.12)}
    const q=g.toNonIndexed(),n=q.attributes.position.count,c=new Float32Array(n*3),a=hue(SNOW),b=hue('#b9c9e2');
    for(let i=0;i<n;i+=3){const j=.94+rnd()*.1,y=q.attributes.position.getY(i),t=clamp(y/16);for(let k=0;k<3;k++){c[(i+k)*3]=lerp(a.r,b.r,t)*j;c[(i+k)*3+1]=lerp(a.g,b.g,t)*j;c[(i+k)*3+2]=lerp(a.b,b.b,t)*j}}
    q.setAttribute('color',new T.BufferAttribute(c,3));q.setAttribute('aE',new T.BufferAttribute(new Float32Array(n),1));q.setAttribute('aS',new T.BufferAttribute(new Float32Array(n),1));q.computeVertexNormals();
    const land=this.land=new T.Mesh(q,paint({land:1}));land.receiveShadow=true;this.scene.add(land);
    /* the river */
    const w=new Shape();w.shade=0;for(let i=-26;i<26;i++){const x0=i*2.4,x1=x0+2.4,a0=this.riverAt(x0),a1=this.riverAt(x1);w.quad(v3(x0,-.12,a0+3.4),v3(x1,-.12,a1+3.4),v3(x1,-.12,a1-3.4),v3(x0,-.12,a0-3.4),i%2?'#8fb6d6':'#9fc3de',{vary:.12})}
    this.river=mesh(w,paint(),{cast:false});this.scene.add(this.river);
    /* trees: thick to the north and west, scattered elsewhere, and none on the lots people build on */
    const spots=[[],[],[],[],[],[],[],[]],add=(x,z,k)=>spots[(rnd()*4|0)+(Math.hypot(x,z)>23?4:0)].push([x,h(x,z)-.06,z,k]);
    for(const [i,j] of FEATURES.forest)for(let q=0;q<4;q++)add(X(i)+(q%2?.5:-.5)+(rnd()-.5)*.6,Z(j)+(q>1?.5:-.5)+(rnd()-.5)*.6,.72+rnd()*.5);
    for(let q=0;q<1500;q++){
      const a=rnd()*Math.PI*2,r=14+Math.pow(rnd(),.7)*62,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.max(Math.abs(x),Math.abs(z))<13.4)continue;
      const thick=(z<-10?.95:0)+(x<-12?.6:0)+.16+(Math.sin(x*.4)*Math.sin(z*.37)>.45?.35:0);if(rnd()>thick)continue;if(z>12&&Math.abs(z-this.riverAt(x))<4.6)continue;if(Math.abs(z-Z(FEATURES.rail))<1.6)continue;
      add(x,z,.8+rnd()*.75);
    }
    this.trees=spots.map((l,k)=>{const g=M.tree(k%4,k>3).geo(),im=new T.InstancedMesh(g,paint(),l.length),m=new T.Matrix4(),q=new T.Quaternion(),up=v3(0,1,0);l.forEach(([x,y,z,s],i)=>{q.setFromAxisAngle(up,rnd()*6.28);im.setMatrixAt(i,m.compose(v3(x,y,z),q,v3(s,s*(.9+rnd()*.25),s)))});im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;this.scene.add(im);return im});
    /* rails, sleepers and telegraph poles, half buried */
    const R=new Shape(),rz=Z(FEATURES.rail);for(let i=-34;i<34;i++){const x=i*1.05;if(x>-6&&x<10&&false)continue;R.box(x,h(x,rz)<.4?0:h(x,rz)-.1,rz,.2,.09,1.1,'#5a4636')}
    for(const z of [-.36,.36])for(let i=-18;i<18;i++){const x=i*2;R.box(x,.09,rz+z,2,.05,.05,'#8d97a6')}
    this.scene.add(mesh(R));
    const tp=M.telegraph().geo(),tm=paint();this.poles=[];for(let i=-5;i<6;i++){const x=i*5.2+1,z=rz-1.06-LOT*.0;if(Math.abs(x)<13&&false)continue;const m=mesh(tp,tm);m.position.set(x,.1,z);if(Math.abs(x)>13)this.scene.add(m)}
    /* things you can build next to */
    const put=(s,i,j,ry=0,o={})=>{const m=mesh(s,null,o);m.position.set(X(i),.06,Z(j));m.rotation.y=ry;this.scene.add(m);return m};
    FEATURES.seam.forEach(([i,j],k)=>{const m=put(M.seam(k),i,j,k);this.things.set('seam'+i+','+j,{m})});
    FEATURES.old.forEach(([i,j],k)=>{const m=put(M.foundations(k),i,j,k*1.57);this.things.set('old'+i+','+j,{m})});
    FEATURES.rocks.forEach(([i,j],k)=>put(M.rock(k),i,j,k*2));
    /* a line of mountains */
    const mt=new Shape();mt.shade=0;reseed(41);for(let i=0;i<26;i++){const a=-Math.PI*.98+i/25*Math.PI*.96,r=118+rnd()*22,H=26+rnd()*30,x=Math.cos(a)*r,z=Math.sin(a)*r;const n=7,W=22+rnd()*12,pk=v3(x+(rnd()-.5)*8,H,z);for(let k=0;k<n;k++){const p0=k/n*6.283,p1=(k+1)/n*6.283,A=v3(x+Math.cos(p0)*W,-2,z+Math.sin(p0)*W),B=v3(x+Math.cos(p1)*W,-2,z+Math.sin(p1)*W),ma=A.clone().lerp(pk,.55+rnd()*.14),mb=B.clone().lerp(pk,.55+rnd()*.14);mt.tri(pk,mb,ma,'#dfe8f5',{vary:.05});mt.quad(B,A,ma,mb,'#6e7fa6',{vary:.1})}}
    const mm=mesh(mt,paint({land:-1}),{cast:false,receive:false});mm.frustumCulled=false;this.scene.add(mm);
  }
  riverAt(x){return 18.4+Math.sin(x*.09+.8)*2.6}

  /* ---- weather and smoke: moved by the graphics card, so they cost almost nothing ---- */
  makeSnow(){
    const n=this.flakes=2400,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    const a=new Float32Array(n*4);for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('aR',new T.InstancedBufferAttribute(a,4));g.instanceCount=n;
    this.fall={uAmt:{value:.3},uGale:{value:0},uMid:{value:v3()},uDrift:{value:new T.Vector3()},uFlake:{value:new T.Color('#fff')}};
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,...this.fall},vertexShader:`attribute vec4 aR;uniform float uTime,uAmt,uGale;uniform vec3 uMid,uDrift;varying vec2 q;varying float vA;
      void main(){q=position.xy;vec3 b=vec3(26.,13.,26.);
        vec3 p=aR.xyz*b+uDrift*(.75+aR.w*.5);p.x+=sin(uTime*.8+aR.w*40.)*.3;p.z+=cos(uTime*.7+aR.x*40.)*.25;
        p=mod(p-uMid,b)-b*.5+uMid;
        vec4 v=viewMatrix*vec4(p,1.);vec3 wd=normalize((viewMatrix*vec4(1.,-.34,.22,0.)).xyz);float s=(.018+.026*aR.w)*(1.-uGale*.45);
        vec2 ax=normalize(wd.xy+vec2(.0001)),ay=vec2(-ax.y,ax.x);v.xy+=(ax*position.x*(1.+uGale*15.*(.4+aR.y*.6))+ay*position.y)*s;
        gl_Position=projectionMatrix*v;vA=step(aR.w*.999+fract(aR.x*7.)*.0,uAmt)*smoothstep(1.,4.,-v.z);}`,
      fragmentShader:`varying vec2 q;varying float vA;uniform float uGale;uniform vec3 uFlake;void main(){float a=1.-smoothstep(.45,1.,length(q));gl_FragColor=vec4(uFlake,a*vA*mix(.92,.6,uGale));if(gl_FragColor.a<.02)discard;
      #include <colorspace_fragment>
      }`});
    const s=this.snow=new T.Mesh(g,m);s.frustumCulled=false;s.renderOrder=20;this.scene.add(s);
  }
  makeSmoke(){
    const max=this.puffMax=640,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    this.puffAt=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.puffKind=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('aP',this.puffAt);g.setAttribute('aK',this.puffKind);g.instanceCount=0;
    this.smokeU={uGale:{value:0},uSmoke:{value:new T.Color('#8fa0c4')},uSoot:{value:new T.Color('#3a4157')}};
    const m=new T.ShaderMaterial({uniforms:{...U,...this.smokeU},vertexShader:`attribute vec4 aP,aK;uniform float uTime,uGale;varying vec2 q,qU;varying float vA,vK,vL,vS;
      void main(){q=position.xy;vS=aK.x*17.;float age=fract(uTime*aK.y+aK.x);float s=aP.w*(.16+age*.62);vec3 p=aP.xyz;float w=.55+uGale*2.6;
        p.x+=age*age*3.4*w+age*.5*w;p.y+=(1.-exp(-age*2.2))*(2.1-uGale*1.4);p.z+=sin(aK.x*40.+age*5.)*.22*age+age*.5*w*.3;
        vec4 v=viewMatrix*vec4(p,1.);float a=aK.x*30.+age*1.2;qU=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;v.xy+=qU*s;gl_Position=projectionMatrix*v;
        vA=smoothstep(0.,.08,age)*(1.-smoothstep(.35,1.,age))*aK.w;vK=aK.z;vL=age;}`,
      fragmentShader:`varying vec2 q,qU;varying float vA,vK,vL,vS;uniform vec3 uSmoke,uSoot,uHaze;uniform float uNight;${GRAIN}
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      void main(){float b=n2(q*2.3+vS*3.)-.5,r=length(q)+b*.55;float a=(1.-smoothstep(.12,.98,r))*vA*.94;if(a<speck()+.5)discard;vec3 c=mix(uSmoke,uSoot,vK);c*=.8+.34*smoothstep(-.7,.75,qU.y+b*.9);c=mix(c,vec3(1.,.55,.25),.55*(1.-smoothstep(0.,.16,vL))*uNight*(1.-vK*.4));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`});
    this.smoke=new T.Mesh(g,m);this.smoke.frustumCulled=false;this.scene.add(this.smoke);
  }
  setSmoke(list){
    /* list of [x,y,z,size,soot,amount] */
    let k=0;const P=this.puffAt.array,K=this.puffKind.array;reseed(5);
    for(const [x,y,z,s,soot=0,amt=1] of list){const n=Math.round(5+s*4);for(let i=0;i<n&&k<this.puffMax;i++,k++){P.set([x,y,z,s*(.8+rnd()*.5)],k*4);K.set([i/n+rnd()*.05,.13+rnd()*.03,soot,amt],k*4)}}
    this.smoke.geometry.instanceCount=k;this.puffAt.needsUpdate=this.puffKind.needsUpdate=true;
  }
  makeGlow(){
    const max=this.glowMax=260,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
    this.glowAt=new T.InstancedBufferAttribute(new Float32Array(max*4),4);this.glowCol=new T.InstancedBufferAttribute(new Float32Array(max*4),4);g.setAttribute('aP',this.glowAt);g.setAttribute('aC',this.glowCol);g.instanceCount=0;
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:U,vertexShader:`attribute vec4 aP,aC;varying vec2 q;varying vec4 vC;uniform float uTime;void main(){q=position.xy;vC=aC;vec4 v=viewMatrix*vec4(aP.xyz,1.);v.xyz*=1.-.35/length(v.xyz);v.xy+=position.xy*aP.w;gl_Position=projectionMatrix*v;vC.a*=.92+.08*sin(uTime*6.+aP.x*9.)*sin(uTime*2.7+aP.z*5.);}`,
      fragmentShader:`varying vec2 q;varying vec4 vC;uniform float uNight;${GRAIN}void main(){float r=length(q);float f=pow(clamp(1.-r,0.,1.),2.2);gl_FragColor=vec4(vC.rgb*grainy(f,.8)*vC.a*(.25+.75*uNight),1.);}`});
    this.glow=new T.Mesh(g,m);this.glow.frustumCulled=false;this.glow.renderOrder=10;this.scene.add(this.glow);
  }
  /* geese, going north again */
  makeBirds(){
    const n=11,g=new T.InstancedBufferGeometry(),p=[];/* two bent wings and a body, and how far out each corner is */
    for(const s of [-1,1])p.push(0,0,-.11, 0,0,.1, s*.42,0,-.13, s*.42,0,-.13, 0,0,.1, s*.46,0,.03, s*.42,0,-.13, s*.46,0,.03, s*1.02,0,.16);p.push(-.06,.01,-.12, .06,.01,-.12, 0,.01,.34, -.06,.01,-.12, 0,.01,-.62, .06,.01,-.12, -.06,.01,.4, .06,.01,.4, 0,.01,.18);
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));const a=new Float32Array(n*3);for(let i=0;i<n;i++){const r=Math.ceil(i/2),s=i%2?1:-1;a.set([s*r*1.05+(rnd()-.5)*.3,r*.95+(rnd()-.5)*.3,rnd()*6.28],i*3)}g.setAttribute('aB',new T.InstancedBufferAttribute(a,3));g.instanceCount=n;
    const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`attribute vec3 aB;uniform float uTime;varying float vL;void main(){float turn=floor(uTime/38.),t=fract(uTime/38.),k=fract(sin(turn*12.9)*437.5);vec3 p=position*.5;float f=sin(uTime*7.+aB.z);float o=abs(position.x);p.y+=(f*.42*o+f*.2*o*o-.1*o)*.5;
        vec3 q=vec3(aB.x+(k-.5)*15.,9.5+k*2.+sin(uTime*.6+aB.z)*.25,aB.y);float c=.5+(k-.5)*.5,z=mix(46.,-74.,t);vec2 d=vec2(sin(c),cos(c));vec3 w;w.xz=vec2((p.x+q.x)*d.y+(p.z+q.z+z)*d.x,-(p.x+q.x)*d.x+(p.z+q.z+z)*d.y);w.y=p.y+q.y;vL=.5+.5*f;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader:`varying float vL;uniform vec3 uSkyAmb;uniform float uNight;void main(){gl_FragColor=vec4(mix(vec3(.02,.025,.05),vec3(.11,.10,.12),vL)*(1.-.5*uNight),1.);
      #include <colorspace_fragment>
      }`});
    this.birds=new T.Mesh(g,m);this.birds.frustumCulled=false;this.birds.visible=false;this.birds.renderOrder=5;this.scene.add(this.birds);
  }
  setGlow(list){let k=0;for(const [x,y,z,s,c,a] of list){if(k>=this.glowMax)break;const h=hue(c);this.glowAt.array.set([x,y,z,s],k*4);this.glowCol.array.set([h.r,h.g,h.b,a],k*4);k++}this.glow.geometry.instanceCount=k;this.glowAt.needsUpdate=this.glowCol.needsUpdate=true}

  /* paint the town's warmth into the map that the snow and walls read. fn draws with add(x,z,radius,channel,strength) */
  paintHeat(fn,snap){
    const cur=this.heat[1],old=this.heat[0];
    if(snap){U.uHeatMix.value=1}else{old.g.globalCompositeOperation='copy';old.g.drawImage(cur.c,0,0);old.t.needsUpdate=true;U.uHeatMix.value=0}
    const g=cur.g,k=MAPPX/BOX;g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,MAPPX,MAPPX);g.globalCompositeOperation='lighter';
    const C=['255,0,0','0,255,0','0,0,255'];
    fn((x,z,r,ch,a=1,hard=0)=>{const px=(x+HALF)*k,pz=(z+HALF)*k,R=r*k,q=g.createRadialGradient(px,pz,R*hard,px,pz,R);q.addColorStop(0,`rgba(${C[ch]},${a})`);q.addColorStop(.5,`rgba(${C[ch]},${a*.42})`);q.addColorStop(1,`rgba(${C[ch]},0)`);g.fillStyle=q;g.fillRect(px-R,pz-R,R*2,R*2)},g,k);
    cur.t.needsUpdate=true;
  }

  /* ---- light ---- */
  setLight(hour,storm){
    let i=0;while(i<HOURS.length-2&&HOURS[i+1].h<=hour)i++;const a=HOURS[i],b=HOURS[i+1],t=ease(clamp((hour-a.h)/(b.h-a.h))),s=storm*.86,mix=(k,o)=>o.copy(a[k]).lerp(b[k],t).lerp(STORM[k],s*(1-.45*lerp(a.n,b.n,t)));
    mix('sun',this.sun.color);this.sun.intensity=lerp(a.k,b.k,t)*Math.PI*lerp(1,.5,s)*.62;mix('sky',U.uSkyAmb.value);mix('gnd',U.uGroundAmb.value);mix('haze',U.uHaze.value);mix('top',this.sky.uTop.value);this.sky.uLow.value.copy(U.uHaze.value);
    const n=U.uNight.value=lerp(a.n,b.n,t);U.uGlowAmt.value=lerp(.16,1,n)*(1-U.uThaw.value*.3);this.sky.uStars.value=n*(1-s);this.sky.uAur.value=n*(1-s)*(this.aurora??.5);
    this.smokeU.uSmoke.value.copy(U.uSkyAmb.value).lerp(hue('#ffffff'),.28).multiplyScalar(1.15);this.smokeU.uSoot.value.copy(U.uGroundAmb.value).multiplyScalar(.9);
    this.fall.uFlake.value.copy(hue('#ffffff')).lerp(U.uSkyAmb.value,.25+n*.25).multiplyScalar(1.1);
    const far=this.haze||0;U.uHazeNear.value=lerp(46,15,storm)+far;U.uHazeFar.value=lerp(150,62,storm)+far*1.2;
    /* the spring: a warmer sun, open water, no more snow in the air */
    const th=U.uThaw.value,day=1-n;if(th>0){this.sun.color.lerp(hue('#ffe3b0'),.45*th*day);U.uHaze.value.lerp(hue('#cfe6e4'),.5*th*day);U.uSkyAmb.value.lerp(hue('#7fa3c4'),.35*th*day);U.uGroundAmb.value.lerp(hue('#56603c'),.5*th*day);this.sky.uTop.value.lerp(hue('#5aa7d6'),.5*th*day)}
    const wet=clamp((th-.2)/.4);this.river.material.u.uGhostAmt.value=wet*.82;this.river.material.u.uGhost.value.copy(hue('#2d7396')).multiplyScalar(lerp(1,.2,n));
    this.fall.uGale.value=this.smokeU.uGale.value=storm;this.fall.uAmt.value=clamp(Math.max(this.snowing*(1-clamp(th*3)),storm))*(this.flakeMul??1);if(this.birds)this.birds.visible=th>.12&&n<.6;
  }

  /* ---- camera ---- */
  place(){
    const v=this.view,c=Math.cos(v.pitch)*v.d;this.cam.position.set(v.x+Math.sin(v.yaw)*c,Math.sin(v.pitch)*v.d+(v.y||0),v.z+Math.cos(v.yaw)*c);this.cam.lookAt(v.x,v.y||0,v.z);this.fall.uMid.value.set(v.x,4,v.z);
  }
  pick(px,py){
    const n=new T.Vector2(px/this.w*2-1,-(py/this.h)*2+1),r=new T.Raycaster();this.cam.updateMatrixWorld();r.setFromCamera(n,this.cam);const o=r.ray.origin,d=r.ray.direction;if(d.y>=-.01)return null;const t=-(o.y-.1)/d.y;return v3(o.x+d.x*t,0,o.z+d.z*t);
  }
  toScreen(x,y,z){const p=v3(x,y,z).project(this.cam);return[(p.x*.5+.5)*this.w,(-p.y*.5+.5)*this.h,p.z<1]}
  render(dt){
    this.t+=dt;U.uTime.value=this.t;U.uHeatMix.value=Math.min(1,U.uHeatMix.value+dt/1.6);
    const g=this.fall.uGale.value,D=this.fall.uDrift.value;D.x+=dt*(.5+g*11);D.y-=dt*(.85+g*3.2);D.z+=dt*(.12+g*1.3);
    this.r.render(this.scene,this.cam);
  }
}
export {M,WEST};
