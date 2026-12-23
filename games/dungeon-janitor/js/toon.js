/* Dungeon Janitor: the drawing style. Flat two-tone colour, hard shadows, and an ink line wherever two things meet.
   Every surface writes a number (its id) into the alpha channel; the ink pass draws a line between different numbers. */
(function () {
  const DJ = globalThis.DJ, T = globalThis.THREE; if (!T) return;
  const { MESS } = DJ, lin = (h) => new T.Color(h);
  // ids: 0 nothing, 1 backdrop, 2 clean floor, 3-10 spills, 11 wall, 12-14 wall tops, 15 flame, 16 effects, 20+ props, 1000+ actors
  const U = { uTime: { value: 0 }, uLM: { value: null }, uMap: { value: new T.Vector2(1, 1) }, uDim: { value: 0.9 }, uShade: { value: new T.Color(0.6, 0.55, 0.8) }, uWarm: { value: new T.Color(1.08, 1.02, 0.9) }, uSpot: { value: new T.Vector3() }, uFx: { value: [new T.Vector4(), new T.Vector4()] }, uFc: { value: [new T.Color(), new T.Color()] } };
  const PARS = `
  varying vec3 vWP; varying vec2 vAt; uniform float uTime,uDim; uniform vec2 uMap; uniform sampler2D uLM; uniform vec3 uShade,uWarm,uSpot; uniform vec4 uFx[2]; uniform vec3 uFc[2];
  float aa(float e,float x){float w=fwidth(x)*.75+1e-5; return smoothstep(e-w,e+w,x);}
  float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  vec3 pools(vec3 c,vec2 p,float dim){ vec3 l=texture2D(uLM,p/uMap).rgb; float I=max(l.r,max(l.g,l.b)); float k=.5*aa(.4,I)+.5*aa(.62,I); k=max(k,aa(0.,uSpot.z-length(p-uSpot.xy))); c*=mix(vec3(dim),uWarm,k);
    for(int i=0;i<2;i++){ float q=aa(0.,uFx[i].z-length(p-uFx[i].xy)); c=mix(c,c*.55+uFc[i]*.55,q*uFx[i].w); } return c; }`;
  const SUN = `float sun=1.;
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  if(receiveShadow){ DirectionalLightShadow q0=directionalLightShadows[0]; sun=smoothstep(.3,.7,getShadow(directionalShadowMap[0],q0.shadowMapSize,q0.shadowBias,q0.shadowRadius,vDirectionalShadowCoord[0])); }
  #endif`;
  const TINT_END = `
  float nl=dot(normal,directionalLights[0].direction); vec3 b=diffuseColor.rgb; float gw=step(.01,vTint.a), mt=step(.01,-vTint.a), nm=step(vOid,14.5)*step(10.5,vOid)*step(uId,.5);
  vec3 c=b*mix(uShade,vec3(1.),max(gw,aa(.14,nl))); c=mix(c,min(b*1.45+.06,vec3(1.)),mt*aa(.86,nl));
  #ifndef PLAIN
  if(nm<.5) c=pools(c,vAt,uId>.5?max(uDim,uDim*.4+.6):uDim); else c*=mix(uDim,1.,.75);
  #endif
  c=mix(c,b,gw); c=mix(c,mix(uCoat*uShade,uCoat,aa(.14,nl)),uCoatA); c=mix(c,vec3(1.,.97,.93),clamp(uHit*1.3,0.,.9));
  gl_FragColor=vec4(c,uId>.5?1000.+mod(vOid+uId,1000.):max(vOid,11.));`;
  const FLOOR_PARS = `uniform sampler2D tM0,tM1,tFx,tTile; uniform vec3 sA,sB,sG; uniform vec3 mc[9];
  vec4 bs(sampler2D t,vec2 g){ vec2 sz=uMap*${DJ.S}.,p=g*${DJ.S}.-.5,f=fract(p),i=p-f,f2=f*f,f3=f2*f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3; vec2 h0=(i-.5+w1/a)/sz,h1=(i+1.5+w3/b)/sz;
    return a.y*(a.x*texture2D(t,h0)+b.x*texture2D(t,vec2(h1.x,h0.y)))+b.y*(a.x*texture2D(t,vec2(h0.x,h1.y))+b.x*texture2D(t,h1)); }
  vec3 cell(vec2 p){ vec2 q=floor(p); return vec3(fract(p)-.5-(vec2(h21(q+3.1),h21(q+7.7))-.5)*.5,h21(q)); }
  float star(vec2 p,float r){ return aa(0.,r-(sqrt(abs(p.x))+sqrt(abs(p.y)))); }`;
  const FLOOR_FRAG = `
  vec2 g=vWP.xz; vec4 ti=texture2D(tTile,(floor(g)+.5)/uMap); if(ti.r>.5||ti.g>.5) discard; float id=2.;
  vec2 q=floor(g),f=fract(g); float r0=h21(q+7.); vec3 col=mix(sA,sB,mod(q.x+q.y,2.)); float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); col=mix(sG,col,aa(.022,ed));
  if(r0>.9){ vec2 p=(f-.5)*(r0>.95?vec2(-1.,1.):vec2(1.)); float s=p.x+p.y*.6; float m1=aa(0.,.022-abs(s))*aa(0.,.16-abs(p.y)), m2=aa(0.,.022-abs(s-.16))*aa(0.,.09-abs(p.y+.04)); col=mix(col,sG,max(m1,m2)*.75); }
  vec4 fx=texture2D(tFx,g/uMap); vec2 w=g+.045*vec2(sin(g.y*6.3+1.),sin(g.x*5.7+2.)); vec4 a=bs(tM0,w),b=bs(tM1,w); float h=0.; int ty=0;
  if(a.x>h){h=a.x;ty=1;} if(a.y>h){h=a.y;ty=2;} if(a.z>h){h=a.z;ty=3;} if(a.w>h){h=a.w;ty=4;} if(b.x>h){h=b.x;ty=5;} if(b.y>h){h=b.y;ty=6;} if(b.z>h){h=b.z;ty=7;} if(b.w>h){h=b.w;ty=8;}
  vec2 gr=vec2(dFdx(h)/max(1e-5,abs(dFdx(g.x))),dFdy(h)/max(1e-5,abs(dFdy(g.y)))); float gl=length(gr), d=(h-.3)/max(gl,.35); vec2 gd=gr/max(gl,1e-4);
  float gm=fx.b; vec3 st=cell(g*1.25); float tw=max(0.,sin(uTime*2.4+st.z*40.)); col=mix(col,vec3(1.),.3*gm); col=mix(col,vec3(1.),star(st.xy,.62*tw)*step(.02,gm)*step(.35,st.z));
  float on=step(.3,h);
  if(ty>0){ vec3 m=mc[ty],k; float t=uTime;
    if(ty==1){ k=cell(g*2.3); m=mix(m,mc[1]*.66,aa(0.,.13+.13*k.z-length(k.xy))); m=mix(m,vec3(1.),aa(0.,.045-length(k.xy+vec2(.07,.07)))*step(.3,k.z)); }
    else if(ty==2){ float s=sin(g.x*4.2+sin(g.y*5.+t*.35)*1.3+g.y*2.6); m=mix(m,mc[5],aa(.62,s)); m=mix(m,vec3(.1,.72,.66),aa(.86,s)); }
    else if(ty==3){ vec2 p=g*vec2(1.6,4.); float row=floor(p.y); p.x+=row*.37+t*.12*(mod(row,2.)*2.-1.); float y=fract(p.y)-.5-.13*sin(p.x*11.); m=mix(m,mix(m,vec3(1.),.62),aa(0.,.085-abs(y))*aa(0.,.27-abs(fract(p.x)-.5))*step(.45,h21(vec2(floor(p.x),row)))); }
    else if(ty==4){ k=cell(g*2.2); float u=fract(t*.22+k.z*5.),R=.27*smoothstep(0.,.75,u)*(.6+.6*k.z)*step(u,.93),l=length(k.xy); m=mix(m,m*.62,aa(0.,R-l)); m=mix(m,mix(m,vec3(.85,1.,.35),.75),aa(0.,R-.055-l)); m=mix(m,vec3(1.),aa(0.,.05-length(k.xy+vec2(R*.4)))*step(.12,R)); }
    else if(ty==5){ float s=sin(length(g-floor(g)-.5)*13.+atan(f.y-.5,f.x-.5)*2.-t*1.4); m=mix(m,m*.6,aa(.35,s)); k=cell(g*2.1+4.); m=mix(m,vec3(1.,.93,.7),star(k.xy,.6*max(0.,sin(t*2.2+k.z*30.)))*step(.45,k.z)); }
    else if(ty==6){ k=cell(g*3.2); m=mix(m,m*.55,aa(0.,.1+.2*k.z-length(k.xy))); k=cell(g*2.3+5.); m=mix(m,m*1.7+.02,aa(0.,.13*k.z-length(k.xy))); }
    else if(ty==7){ k=cell(g*4.4); float z=k.z*4.; vec3 cc=z<1.?vec3(1.,.16,.36):z<2.?vec3(.1,.75,.85):z<3.?vec3(1.):vec3(.55,.24,.95); float l=abs(k.x)+abs(k.y); m=mix(m,cc,aa(0.,.23-l)); m=mix(m,vec3(1.),aa(0.,.23-l)*step(.93,sin(t*3.+k.z*60.))); }
    else { float s=fract((g.x+g.y)*1.15); m=mix(m,vec3(1.),aa(0.,.055-abs(s-.3))+aa(0.,.022-abs(s-.44))); }
    if(ty!=6&&ty!=7){ float side=dot(gd,vec2(.6,-.8)); m=mix(m,m*.68,aa(0.,.075-d)*step(side,-.1)); m=mix(m,vec3(1.),aa(0.,.028-abs(d-.115))*aa(.62,side)*.95); }
    col=mix(col,m,on); id=mix(id,float(ty)+2.,on); }
  vec3 un=col; col*=mix(uShade,vec3(1.),sun); col=pools(col,g,uDim);
  float fk=fx.r+.16*sin(g.x*9.+uTime*7.)*sin(g.y*8.-uTime*6.); if(fx.r>.02&&fk>.3){ col=fk>.62?vec3(1.,.8,.16):vec3(1.,.32,.04); id=15.; }
  if(fx.g>.02){ float zz=abs(fract(g.y*3.)-.5)*.5, l=abs(fract(g.x*1.4+zz+floor(uTime*16.)*.37)-.5); col=mix(mix(col,vec3(.35,.8,1.),.35*fx.g),vec3(1.,1.,.75),aa(0.,.07-l)*step(.15,fx.g)); }
  gl_FragColor=vec4(col,id);`;

  // o.actor: an id offset; actors get the heavier outline. o.plain: icons, with no dungeon around them
  function toon(kind, o = {}) {
    const { actor = 0, plain = false, uni, ...rest } = o, m = new T.MeshLambertMaterial(rest), u = { uHit: { value: 0 }, uCoat: { value: lin('#bfeaf7') }, uCoatA: { value: 0 }, uId: { value: actor } }; m.u = u; if (plain) m.defines = { ...m.defines, PLAIN: 1 };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U, u, uni);
      const tint = kind === 'tint';
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWP; varying vec2 vAt; uniform float uId; ${tint ? 'attribute vec4 tint; attribute float oid; varying vec4 vTint; varying float vOid;' : ''}`)
        .replace('#include <project_vertex>', `#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz; vAt=uId>.5?modelMatrix[3].xz:vWP.xz; ${tint ? 'vTint=tint; vOid=oid;' : ''}`);
      let f = s.fragmentShader.replace('#include <common>', `#include <common>\n${PARS}\n${tint ? 'varying vec4 vTint; varying float vOid; uniform float uHit,uCoatA,uId; uniform vec3 uCoat;' : FLOOR_PARS}`).replace('#include <color_fragment>', tint ? 'diffuseColor.rgb*=vTint.rgb;' : '');
      for (const k of ['lights_lambert_fragment', 'lights_fragment_begin', 'lights_fragment_maps', 'lights_fragment_end', 'aomap_fragment', 'tonemapping_fragment', 'colorspace_fragment', 'fog_fragment', 'dithering_fragment', 'premultiplied_alpha_fragment']) f = f.replace(`#include <${k}>`, '');
      s.fragmentShader = f.replace('#include <opaque_fragment>', tint ? TINT_END : SUN + FLOOR_FRAG);
    };
    m.customProgramCacheKey = () => 'toon' + kind + plain; return m;
  }
  // see-through things leave the ids alone, so lines behind them still show
  const glass = (m) => { Object.assign(m, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquationAlpha: T.AddEquation, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor }); return m; };

  /* ---------- the ink pass ---------- */
  const DIRS = Array.from({ length: 12 }, (_, i) => `vec2(${Math.cos((i * Math.PI) / 6).toFixed(4)},${Math.sin((i * Math.PI) / 6).toFixed(4)})`).join(',');
  class Ink {
    constructor(r, icon) {
      this.r = r; this.icon = icon; this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 });
      this.u = { t: { value: this.rt.texture }, uR: { value: 1.4 }, uInk: { value: lin('#181238') }, uT: { value: 0 }, uSus: { value: 0 }, uGrey: { value: 0 }, uIris: { value: new T.Vector3(0, 0, 1e5) } };
      const m = new T.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp sampler2D; varying vec2 v; uniform sampler2D t; uniform float uR,uT,uSus,uGrey; uniform vec3 uInk,uIris; const vec2 D[12]=vec2[12](${DIRS});
        vec3 enc(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));}
        void main(){ ivec2 P=ivec2(gl_FragCoord.xy),M=textureSize(t,0)-1; vec4 c=texelFetch(t,P,0); float a=c.a,n=0.,m=0.,hi=a,lo=1e5,up=0.; vec3 hc=c.rgb,oc=c.rgb; bool act=a>=1000.;
          for(int i=0;i<12;i++){ vec4 s=texelFetch(t,clamp(P+ivec2(round(D[i]*uR*.85)),ivec2(0),M),0); lo=min(lo,s.a); up=max(up,s.a); if(abs(s.a-a)>.3){ n+=1.; oc=s.rgb; if(s.a>hi){hi=s.a;hc=s.rgb;} } float b=texelFetch(t,clamp(P+ivec2(round(D[i]*uR*1.65)),ivec2(0),M),0).a; if((b>=1000.)!=act) m+=1.; }
          float k=max(smoothstep(.09,.32,n/12.),smoothstep(.06,.3,m/12.)); if(n>11.5&&up-lo<.3){ k=0.; c.rgb=oc; } vec3 ink=uInk; ${icon ? 'float al=max(k,smoothstep(.4,1.4,a)); vec3 o=enc(mix(c.rgb,ink,k)); gl_FragColor=vec4(o*al,al);' : `if(hi<10.6&&m<.5) ink=hc*.4;
          vec3 o=enc(clamp(mix(c.rgb,ink,k),0.,1.)); o=mix(o,vec3(dot(o,vec3(.3,.59,.11))),uGrey);
          vec2 p=v-.5; float e=smoothstep(.34,.74,length(p*vec2(1.,.94)))*uSus*(1.1+.12*sin(uT*8.)); vec2 g=gl_FragCoord.xy/(uR*8.); g.x+=.5*mod(floor(g.y),2.); float r=length(fract(g)-.5); o=mix(o,vec3(.93,.15,.36),smoothstep(-.06,.06,e*.95-r)*step(.03,e));
          float q=length(gl_FragCoord.xy-uIris.xy)-uIris.z; o=mix(o,enc(uInk),smoothstep(-1.,1.,q)); gl_FragColor=vec4(o,1.);`} }` });
      this.q = new T.Mesh(new T.PlaneGeometry(2, 2), m); this.q.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.q); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    size(w, h, line) { this.rt.setSize(w, h); this.u.uR.value = line; }
    draw(scene, cam) { const r = this.r; r.setRenderTarget(this.rt); r.render(scene, cam); r.setRenderTarget(null); r.render(this.qs, this.qc); }
    dispose() { this.rt.dispose(); this.q.material.dispose(); }
  }
  // one key light, front left and high, so shadows fall to the right
  const SUNDIR = new T.Vector3(-6, 11, 5).normalize();
  DJ.toon = { U, toon, glass, Ink, SUNDIR, floorU: () => ({ tM0: { value: null }, tM1: { value: null }, tFx: { value: null }, tTile: { value: null }, sA: { value: new T.Color() }, sB: { value: new T.Color() }, sG: { value: new T.Color() }, mc: { value: Array.from({ length: 9 }, (_, i) => lin(i ? MESS[i].color : '#000')) } }) };
})();
