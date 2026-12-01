const noise = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }`
const head = `#version 300 es\nprecision highp float;\n`
// Moon behind, a cold sky above, one warm lantern out of frame. Fog glows towards the moon.
const light = /* glsl */ `
uniform vec3 cameraPosition,uMoonDir; const vec3 MOON=vec3(.62,.78,1.05), LAMP=vec3(-4.6,.9,-.6);
vec3 fogged(vec3 c,vec3 w){ vec3 v=w-cameraPosition; float d=length(v); v/=d; float g=pow(max(dot(v,uMoonDir),0.),10.);
  float f=1.-exp(-max(0.,d-5.)*.042); f=max(f,smoothstep(1.5,-.1,w.y)*smoothstep(2.,10.,d)*.85);
  return mix(c,mix(vec3(.012,.024,.052),vec3(.10,.155,.25),g),f); }
vec3 lit(vec3 alb,vec3 N,vec3 w,float rough,float spec,float back){
  vec3 V=normalize(cameraPosition-w),L=uMoonDir,H=normalize(L+V); float nl=dot(N,L),nv=max(dot(N,V),0.);
  vec3 c=alb*MOON*(max(nl,0.)*2.1+back*pow(max(dot(-V,L),0.),5.)*1.5);
  c+=alb*mix(vec3(.010,.014,.022),vec3(.045,.065,.11),N.y*.5+.5);
  float a=rough*rough,nh=max(dot(N,H),0.),q=nh*nh*(a*a-1.)+1.; c+=MOON*spec*min(6.,a*a/(3.14*q*q))*max(nl+.25,0.);
  c+=MOON*pow(1.-nv,4.)*spec*smoothstep(-.35,.5,nl)*1.4;
  vec3 k=LAMP-w; float kd=dot(k,k); k/=sqrt(kd); c+=(alb*max(dot(N,k),0.)*vec3(1.,.42,.13)*5.+spec*pow(max(dot(N,normalize(k+V)),0.),40.)*vec3(1.,.5,.2)*1.4)*4./(2.+kd);
  return c; }`
const sway = /* glsl */ `
uniform float uTime,uPhase,uSway; vec3 swayed(vec3 p,float y){ float k=.0017*y*y*uSway; p.x+=sin(uTime*.9+uPhase+y*.25)*k; p.z+=cos(uTime*.7+uPhase*1.7)*k*.6; return p; }`

// Out: linear colour, and distance from the eye in alpha.
export const culmVert = head + /* glsl */ `
in vec3 position,normal; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uR; out vec3 vL,vW,vN;
${sway}
void main(){ vec3 p=position*vec3(uR,1.,uR); vL=p; vec4 w=modelMatrix*vec4(swayed(p,p.y),1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`
export const culmFrag = head + /* glsl */ `
in vec3 vL,vW,vN; out vec4 o; uniform vec4 uLo,uHi; uniform float uPhase,uGlow,uFade;
${noise}${light}
void main(){
  float lo=dot(uLo.xyz,vL)-uLo.w, hi=uHi.w-dot(uHi.xyz,vL);
  if(lo<0.||hi<0.) discard;
  if(uFade<1.&&h21(floor(gl_FragCoord.xy))>uFade) discard;
  float ang=atan(vL.z,vL.x), y=vL.y/.62, f=fract(y), node=min(f,1.-f);
  vec3 c;
  if(!gl_FrontFacing){ // the hollow inside, seen only through a cut
    float ring=.75+.25*ns(vec2(ang*9.,vL.y*30.)); c=lit(vec3(.78,.66,.40)*ring,normalize(vec3(0.,.8,.6)),vW,.6,.1,0.)+vec3(.05,.045,.03);
  } else {
    vec3 N=normalize(vN), T=normalize(cross(N,vec3(0.,1.,0.)));
    float fib=ns(vec2(ang*46.+uPhase*9.,vL.y*1.4)), blot=fbm(vec2(ang*1.6+uPhase*5.,vL.y*.8)), age=fract(uPhase*3.7);
    N=normalize(N+T*(fib-.5)*.16);
    vec3 alb=mix(vec3(.085,.15,.045),vec3(.22,.27,.085),blot); alb=mix(alb,vec3(.27,.235,.11),age*age*.55); alb*=.78+.36*fib;
    alb*=mix(1.,.35,smoothstep(.030,.008,node)); // the groove
    float powder=smoothstep(.0,.03,1.-f)*smoothstep(.16,.02,1.-f); alb=mix(alb,vec3(.40,.43,.38),powder*(.35+.4*blot)); // waxy bloom under each joint
    alb=mix(alb,vec3(.05,.06,.035),smoothstep(1.3,.0,vL.y)*smoothstep(.35,.7,blot+.1)*.8); // moss and damp at the foot
    c=lit(alb,N,vW,mix(.30,.55,blot)+powder*.2,.16*(1.-powder*.7),.10);
  }
  float e=uLo.w==0.?hi:min(lo,hi); c+=vec3(1.9,.82,.24)*smoothstep(.075,.0,e)*uGlow*1.3+vec3(.7,.2,.04)*smoothstep(.3,.0,e)*uGlow*.4;
  o=vec4(fogged(c,vW),distance(vW,cameraPosition));
}`
export const leafVert = head + /* glsl */ `
in vec3 position,anchor; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform vec4 uLo,uHi; out vec3 vW; out float vS;
${sway}
void main(){ float keep=step(uLo.w,dot(uLo.xyz,anchor))*step(dot(uHi.xyz,anchor),uHi.w);
  vec3 q=position-anchor; q.y+=sin(uTime*2.3+anchor.y*7.+anchor.x*9.)*.12*length(q)*min(1.,uSway);
  vec4 w=modelMatrix*vec4(swayed(anchor+q*keep,anchor.y),1.); vW=w.xyz; vS=fract(anchor.y*13.7); gl_Position=projectionMatrix*viewMatrix*w; }`
export const leafFrag = head + /* glsl */ `
in vec3 vW; in float vS; out vec4 o; uniform float uFade;
${noise}${light}
void main(){ if(uFade<1.&&h21(floor(gl_FragCoord.xy))>uFade) discard; vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,cameraPosition-vW)<0.) N=-N;
  vec3 c=lit(mix(vec3(.035,.075,.022),vec3(.13,.18,.05),vS),N,vW,.45,.10,.9); o=vec4(fogged(c,vW),distance(vW,cameraPosition)); }`
export const groundVert = head + `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
export const groundFrag = head + /* glsl */ `
in vec3 vW; out vec4 o; ${noise}${light}
void main(){ vec2 p=vW.xz; float a=fbm(p*3.),b=fbm(p*11.+4.); vec3 N=normalize(vec3((fbm(p*9.)-.5)*1.5,1.,(fbm(p*9.+30.)-.5)*1.5));
  vec3 c=lit(mix(vec3(.022,.024,.014),vec3(.10,.085,.05),smoothstep(.35,.75,b))*(.5+a),N,vW,.5,.07,0.); o=vec4(fogged(c,vW),distance(vW,cameraPosition)); }`
export const nameVert = head + `in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`
export const nameFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tMap; uniform float uLit;
void main(){ vec4 t=texture(tMap,vUv); if(t.a<.5) discard; o=vec4(mix(vec3(1.25,1.02,.66),vec3(.75,.06,.03),step(.3,t.r-t.b))*uLit,40.); }`
export const bitVert = head + /* glsl */ `
in vec3 pos; in vec4 look; uniform mat4 viewMatrix,projectionMatrix; uniform float uPx; out vec4 vK; void main(){ vK=look; vec4 m=viewMatrix*vec4(pos,1.); gl_Position=look.y<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m; gl_PointSize=min(72.,look.x*uPx/-m.z); }`
export const bitFrag = head + /* glsl */ `
in vec4 vK; out vec4 o; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vK.z),s=sin(vK.z); p=mat2(c,-s,s,c)*p;
  if(vK.w<.5){ p.y*=5.+7.*abs(sin(vK.z*1.3)); if(length(p)>.48) discard; o=vec4(vec3(.05,.075,.04)+vec3(.16,.2,.2)*pow(abs(cos(vK.z*1.7)),6.),12.); }
  else { if(length(p)>.42) discard; o=vec4(3.2,1.5,.45,12.); } }`
export const quadVert = head + `in vec2 uv,position; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`
// Plate, light shafts, the slash, and a film finish.
export const filmFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tS,tPlate; uniform vec2 uRes,uMoon,uA,uB; uniform float uTime,uAge,uSplit,uStark,uDpr,uPlate,uShafts,uExpo; ${noise}
vec3 plate(vec2 uv){ float a=uRes.x/uRes.y,ia=16./9.; vec2 s=a>ia?vec2(1.,ia/a):vec2(a/ia,1.); vec3 c=texture(tPlate,(uv-.5)*s/1.06+.5).rgb; return c*c*1.15*uPlate; }
vec3 at(vec2 uv){ vec4 s=texture(tS,uv); if(s.a>59.5) return plate(uv); return s.a>39.?s.rgb:mix(s.rgb,plate(uv),smoothstep(13.,33.,s.a)); }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
vec3 smoothed(vec2 uv){ // edge blending along the local gradient
  vec2 e=1./uRes; vec3 m=at(uv),a=at(uv+vec2(-e.x,-e.y)),b=at(uv+vec2(e.x,-e.y)),c=at(uv+vec2(-e.x,e.y)),d=at(uv+e);
  float la=lum(a),lb=lum(b),lc=lum(c),ld=lum(d),lm=lum(m),lo=min(lm,min(min(la,lb),min(lc,ld))),hi=max(lm,max(max(la,lb),max(lc,ld)));
  if(hi-lo<max(.006,hi*.14)) return m;
  vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float r=1./(min(abs(dir.x),abs(dir.y))+max((la+lb+lc+ld)*.03,.002)); dir=clamp(dir*r,-6.,6.)*e;
  return .5*(at(uv-dir*.17)+at(uv+dir*.17)); }
void main(){
  vec2 px=vUv*uRes, dir=normalize(uB-uA+1e-4), nor=vec2(-dir.y,dir.x); float side=dot(px-uA,nor);
  vec2 uv=(px+dir*sign(side)*uSplit*16.*uDpr)/uRes;
  vec3 c=smoothed(uv);
  float ca=uSplit*5.*uDpr+1.2*dot(vUv-.5,vUv-.5)*uDpr; c.r=mix(c.r,at(uv+dir*ca/uRes).r,step(.4,ca)); c.b=mix(c.b,at(uv-dir*ca/uRes).b,step(.4,ca));
  // light shafts: what reaches the eye from the moon between the stalks
  if(uShafts>0.){ vec2 to=(uMoon/uRes-uv)/40.; vec2 q=uv+to*h21(gl_FragCoord.xy); vec3 s=vec3(0.); float w=1.;
    for(int i=0;i<40;i++){ vec4 t=texture(tS,q); vec3 k=t.a>59.5?plate(q):t.a>39.?t.rgb*.25:vec3(0.); s+=max(k-.30,0.)*w; w*=.975; q+=to; }
    c+=s/40.*vec3(.72,.88,1.2)*uShafts*(.8+.4*fbm(uv*vec2(5.,2.)+vec2(uTime*.04,0.))); }
  float fog=smoothstep(.36,.0,vUv.y)*(.35+.65*fbm(vec2(vUv.x*uRes.x/uRes.y*2.2-uTime*.03,vUv.y*6.+uTime*.015))); c=mix(c,vec3(.022,.036,.062),fog*.5);
  if(uAge<1.){
    vec2 p=vUv*uRes; float L=length(uB-uA), t=clamp(dot(p-uA,dir)/L,-.12,1.12), dd=distance(p,uA+dir*t*L), grow=smoothstep(t,t+.06,uAge*16.);
    float wd=uDpr*5.*(1.-uAge)*smoothstep(-.12,.35,t)*smoothstep(1.12,.75,t)*grow, live=step(.01,wd)*smoothstep(1.,.7,uAge);
    c+=vec3(1.4,.7,.25)*smoothstep(wd*9.,0.,dd)*smoothstep(wd*9.,0.,dd)*.6*live; c=mix(c,vec3(3.,2.8,2.4),smoothstep(wd+1.,wd*.4,dd)*live);
  }
  c*=uExpo;
  c=mix(vec3(lum(c)),c,.82);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  if(uStark>0.){ float l=lum(c); c=mix(c,mix(vec3(.01,.015,.03),vec3(.95,.97,1.),smoothstep(.22,.42,l)),uStark); }
  c*=1.-.5*smoothstep(.35,.95,length((vUv-.5)*vec2(1.1,1.)));
  c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.035;
  o=vec4(c,1.);
}`
