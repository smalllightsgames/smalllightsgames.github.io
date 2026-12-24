/* The night sky behind the trail and the places you visit, and the far hills in front of it. */
import {T,U,GRAIN,Shape,paint,mesh,rnd,v3} from './gfx.js';

export class Backdrop{
  constructor(){
    this.u={uTop:{value:new T.Color('#0a1330')},uLow:{value:new T.Color('#33518a')},uAur:{value:.8},uStars:{value:1},uAsp:{value:1},uSlide:{value:0},uHor:{value:.42}};
    const m=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{...U,...this.u},vertexShader:'varying vec2 p;void main(){p=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:`varying vec2 p;uniform vec3 uTop,uLow;uniform float uAur,uStars,uTime,uAsp,uSlide,uHor;${GRAIN}
        float h1(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
        float n1(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
        void main(){float y=(p.y-uHor)/(1.-uHor);float t=grainy(smoothstep(-.05,.85,y),.6);vec3 c=mix(uLow,uTop,t);vec2 q=vec2(p.x*uAsp+uSlide,p.y)*26.;
          vec2 g=floor(q);float r=h1(g+3.);vec2 o=fract(q)-.5-(vec2(h1(g+5.),h1(g+9.))-.5)*.8;c+=step(.72,r)*(1.-smoothstep(.0,.045+.05*fract(r*37.),length(o)))*uStars*smoothstep(.02,.35,y)*(.55+.45*sin(uTime*1.7+r*90.));
          float a=p.x*max(uAsp,.9)*1.7+uSlide;
          for(int k=0;k<2;k++){float K=float(k),w=.3+K*.2+n1(vec2(a*1.5+uTime*.03+K*7.,1.+K))*.24+n1(vec2(a*4.-uTime*.04,4.+K))*.07,d=y-w;
            float cur=smoothstep(0.,.02,d)*exp(-d*(4.6+K*2.))*(.45+.55*n1(vec2(a*19.+uTime*.15,2.+K)))*(.35+.65*n1(vec2(a*2.3-uTime*.05,8.+K)));c+=grainy(clamp(cur*(1.-K*.35),0.,1.),.9)*uAur*mix(vec3(.10,.85,.58),vec3(.38,.28,.92),clamp(d*2.6,0.,1.))*.75;}
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));this.m=new T.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=-20;this.m.userData.keep=1;
  }
  set(world,asp,hor){const s=world.sky,n=U.uNight.value;this.u.uTop.value.copy(s.uTop.value);this.u.uLow.value.copy(s.uLow.value).lerp(U.uSkyAmb.value,.35);this.u.uStars.value=s.uStars.value;this.u.uAur.value=n*(1-Math.min(1,world.storm_||0))*(world.aurora??.8);this.u.uAsp.value=asp;this.u.uHor.value=hor}
}
/* a ridge of hills with snow on its shoulders. z is how far back, H how high. */
export function hills(z,H,W,n,c1,c2,base=-4){
  const s=new Shape();s.shade=0;const pts=[];for(let i=0;i<=n;i++)pts.push(v3(-W/2+i*W/n+(rnd()-.5)*W/n*.5,base+H*(i%2?.55+rnd()*.45:.18+rnd()*.3),z+(rnd()-.5)*3));
  for(let i=0;i<n;i++){const a=pts[i],b=pts[i+1],ab=a.clone().setY(base-3).setZ(z+7),bb=b.clone().setY(base-3).setZ(z+7),m=a.clone().lerp(b,.5).setY((a.y+b.y)/2-H*.12).setZ(z+3.4),left=b.y>a.y;
    s.tri(a,m,b,left?c1:c2,{vary:.06}).tri(a,ab,m,left?c2:c1,{vary:.06}).tri(m,bb,b,left?c1:c2,{vary:.06}).tri(ab,bb,m,c2,{vary:.06})}
  const m=mesh(s,paint({land:-1}),{cast:false,receive:false});m.frustumCulled=false;return m;
}
