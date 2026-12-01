export const quadVert = /* glsl */ `#version 300 es
in vec2 uv; in vec2 position; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`

const common = /* glsl */ `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }
`
// Five painted layers, wind, fog, god-rays, and the ink reveal of the intro.
export const heroFrag = common + /* glsl */ `
uniform sampler2D tSky,tFar,tCas,tMid,tFore,tSit,tFlow;
uniform vec2 uRes,uPar; uniform float uTime,uWind,uPush,uCloud,uPaper,uInk,uReveal,uSit,uScarf,uPost; uniform vec3 uMist;
vec2 cover(vec2 uv){ float ca=uRes.x/uRes.y, ia=16./9.; vec2 s=ca>ia?vec2(1.,ia/ca):vec2(ca/ia,1.); return vec2(uv.x*s.x+(1.-s.x)*.78, uv.y*s.y+(1.-s.y)*.5); }
vec2 lay(vec2 uv,float d){ float z=1.035+uPush*d*.22; return (uv-vec2(.62,.5))/z+vec2(.62,.5)-uPar*d/uRes; }
vec4 over(vec4 b,vec4 t){ return vec4(mix(b.rgb,t.rgb,t.a),1.); }
void main(){
  vec2 uv=cover(vUv), flow=texture(tFlow,vUv).rg*uPost;
  vec2 su=lay(uv,.12); su.y+=uPush*.12;
  vec4 c=vec4(texture(tSky,su).rgb,1.);
  vec2 md=(su-vec2(.719,.742))*vec2(16./9.,1.);
  float cl=smoothstep(.5,.85,fbm(vec2(su.x*3.-uTime*.02,su.y*6.)));
  c.rgb=mix(c.rgb,c.rgb*.62+uMist*.1,cl*.5*smoothstep(.4,.75,su.y));
  float r=length(md), rays=pow(fbm(md/max(r,.001)*2.6+uTime*.03),2.)*smoothstep(.75,.1,r)*smoothstep(.1,.2,r);
  c.rgb+=uMist*rays*.5*(1.-uCloud)*uPost;
  c=over(c,texture(tFar,lay(uv,.3)));
  c=over(c,texture(tCas,lay(uv,.5)));
  vec2 fu=vec2(uv.x*2.2-uTime*.012*(1.+uWind),uv.y*5.)+flow*.6;
  float fog=smoothstep(.42,.8,fbm(fu))*smoothstep(.1,.3,uv.y)*smoothstep(.62,.36,uv.y)*smoothstep(.25,.55,uv.x);
  c.rgb=mix(c.rgb,uMist,fog*.4);
  vec2 mu=lay(uv,.75); mu.x+=sin(uTime*1.2+mu.x*40.)*.0012*uWind*smoothstep(.2,.7,mu.y);
  c=over(c,texture(tMid,mu));
  vec2 f=lay(uv,1.);
  float br=smoothstep(.55,.0,distance(f,vec2(1.02,.97)))*step(.6,f.y);
  f+=vec2(sin(uTime*1.7+f.y*20.),cos(uTime*1.3+f.x*18.))*.0035*uWind*br;
  float sc=smoothstep(.803,.876,f.x)*step(f.x,.9), wav=sin(uTime*(3.+uWind*2.)-f.x*110.);
  vec2 fs=f; fs.y+=wav*.011*(.4+uWind)*uScarf*sc*smoothstep(.36,.39,f.y)*smoothstep(.47,.44,f.y);
  vec2 ft=f; ft.y+=wav*.008*uWind*sc*smoothstep(.29,.32,f.y)*smoothstep(.41,.38,f.y);
  c=over(c,mix(texture(tFore,fs),texture(tSit,ft),uSit));
  c.rgb*=mix(1.,.74,uCloud);
  if(uReveal<1.){
    float n=fbm(vUv*vec2(uRes.x/uRes.y,1.)*3.2), pn=.94+.06*ns(vUv*uRes*.4);
    float d=length((vUv-vec2(.56,.52))*vec2(uRes.x/uRes.y,1.))+(n-.5)*.35;
    float blot=1.-smoothstep(uInk-.12,uInk,d);
    vec3 base=mix(vec3(.95,.918,.85)*pn*uPaper,vec3(.043,.063,.125)*(.8+n*.5),blot);
    float k=uReveal*1.4-.2, m=smoothstep(n-.08,n+.08,k);
    o=vec4(mix(base,c.rgb,m),1.);
  } else o=c;
}`
// Paintings, transitions, slash, ripple, haze, lens rain, whip, bloom, paper and grain.
export const sceneFrag = common + /* glsl */ `
uniform sampler2D tA,tB,tFlow,tDA,tDB,tLA,tLB; uniform vec2 uRes,uShockAt,uPar,uCut; uniform float uDolA,uDolB; uniform int uMode,uSwayA,uSwayB; uniform float uLitA,uLitB,uShockAmp,uWind;
uniform float uHeroA,uHeroB,uP,uTime,uVel,uSlash,uAngle,uChroma,uShock,uHaze,uLens,uDim,uWhip,uPost,uFlash,uRays;
float asp;
vec2 cover(vec2 uv,float hero){ if(hero>.5) return uv; float ia=16./9.; vec2 s=asp>ia?vec2(1.,ia/asp):vec2(asp/ia,1.); return (uv-.5)*s/(1.06+.012*sin(uTime*.12))+.5-uPar*.5/uRes; }
// Cloth and leaves bend in the shared wind: 1 the rampart's banners, 2 treetops.
vec2 sway(vec2 c,int k){
  if(k==1){ float b=smoothstep(.02,.06,c.x)*smoothstep(.17,.14,c.x)*smoothstep(.36,.44,c.y)+smoothstep(.69,.72,c.x)*smoothstep(.81,.78,c.x)*smoothstep(.24,.30,c.y)*smoothstep(.66,.60,c.y)+smoothstep(.85,.89,c.x)*smoothstep(.46,.52,c.y); c.x+=b*sin(uTime*(2.+uWind*2.)+c.y*26.+c.x*30.)*.004*(.4+uWind); }
  if(k==2) c.x+=sin(uTime*1.1+c.x*9.+c.y*3.)*.0022*(.3+uWind)*smoothstep(.45,1.,c.y);
  return c; }
vec3 pick(sampler2D t,sampler2D td,sampler2D tl,vec2 uv,float hero,float lit,int k,float dol){
  vec2 c=cover(uv,hero); if(hero>.5) return texture(t,c).rgb;
  // the camera walks in: what is near grows faster than what is far
  if(dol>0.){ vec2 f=c-vec2(.5,.47); c=vec2(.5,.47)+f/(1.+dol*.3); for(int i=0;i<3;i++){ float q=texture(td,c).r; c=mix(c,vec2(.5,.47)+f/(1.+dol*(.1+q*q*1.15)),.7); } }
  c=sway(c-uPar*(texture(td,c).r-.3)*1.5/uRes,k);
  vec3 v=texture(t,c).rgb; return lit>.001?mix(v,texture(tl,c).rgb,lit):v; }
vec3 A(vec2 uv){ return pick(tA,tDA,tLA,uv,uHeroA,uLitA,uSwayA,uDolA); }
vec3 B(vec2 uv){ return pick(tB,tDB,tLB,uv,uHeroB,uLitB,uSwayB,uDolB); }
vec2 dirT(){ return vec2(cos(uAngle),sin(uAngle)); }
float sideOf(vec2 uv){ return dot((uv-uCut)*vec2(asp,1.),vec2(-sin(uAngle),cos(uAngle))); }
float box(vec2 p){ return step(0.,p.x)*step(p.x,1.)*step(0.,p.y)*step(p.y,1.); }
vec3 mixScene(vec2 uv){
  if(uP<=0.) return A(uv);
  if(uP>=1.) return B(uv);
  vec2 q=uv*vec2(asp,1.); float n=fbm(q*3.);
  if(uMode==0){ float d=n*.45+.1*(1.-uv.y)+.45*texture(tDB,cover(uv,uHeroB)).r, e=uP*1.3-.15; return mix(A(uv),B(uv),smoothstep(d-.04,d+.02,e))*(1.-smoothstep(.1,.0,abs(d-e))*.75); }
  if(uMode==1){ float d=sideOf(uv), e=mix(1.25,-1.25,uP); vec2 off=dirT()*.02*(1.-uP); return mix(A(uv+off),B(uv-off),step(e,d))+vec3(1.,.92,.7)*smoothstep(.006,.0,abs(d-e)); }
  if(uMode==2){
    float s=uP*.5, l=step(uv.x,.5-s), r=step(.5+s,uv.x); vec2 ul=uv+vec2(l*s-r*s,0.); vec2 g=abs(fract(ul*vec2(asp*4.,5.))-.5);
    vec3 paper=mix(vec3(.93,.88,.78),vec3(.16,.11,.09),smoothstep(.47,.49,max(g.x,g.y)));
    vec3 a=mix(A(ul),paper,smoothstep(0.,.12,uP)*smoothstep(1.,.9,uP)*.86);
    float shade=smoothstep(.0,.05,min(uv.x-(.5-s),(.5+s)-uv.x));
    return mix(a,B(uv)*mix(.5,1.,shade),1.-max(l,r)); }
  if(uMode==3){ float d=n*.55+uv.y*.45, e=uP*1.25-.12, m=smoothstep(d-.01,d+.01,e), ch=smoothstep(-.16,.0,e-d)*(1.-m); return mix(A(uv)*(1.-ch*.85),B(uv),m)+vec3(1.,.42,.1)*smoothstep(.06,.0,abs(d-e))*(.6+.4*ns(q*40.+uTime*2.)); }
  if(uMode==4){ float w=smoothstep(0.,.5,uP)*smoothstep(1.,.5,uP), fl=smoothstep(.5,.9,fbm(q*5.+vec2(uTime*.5,uTime*.8))); return mix(mix(A(uv),B(uv),smoothstep(.25,.5,uP-.22*(texture(tDB,cover(uv,uHeroB)).r-.5))),vec3(.86,.9,.94),clamp(w*(.8+fl*.4),0.,.94)); }
  if(uMode==5){
    float w=smoothstep(0.,.45,uP)*smoothstep(1.,.55,uP); vec3 s=mix(A(uv),B(uv),smoothstep(.38,.62,uP));
    float st=smoothstep(.75,1.,ns(vec2(uv.x*asp*90.+uv.y*14.,uv.y*3.+uTime*9.)));
    float bolt=smoothstep(.012,.0,abs(uv.x-.62-(fbm(vec2(uv.y*5.,3.))-.5)*.22))*smoothstep(.2,.5,uv.y)*smoothstep(.36,.46,uP)*smoothstep(.6,.5,uP);
    return s*(1.-w*.6)+st*w*.1+vec3(.75,.85,1.)*bolt*.5; }
  if(uMode==6){
    // both halves slide along the blade and fall, one faster than the other; the next painting bleeds in beneath
    vec3 c=mix(vec3(.03,.045,.09),B(uv),smoothstep(n-.1,n+.05,uP*1.6-.2));
    float t=max(0.,uP-.06);
    for(int i=0;i<2;i++){ float s=i==0?1.:-1.; vec2 ua=uv-(dirT()*s*(.015+.2*t)+vec2(0.,-(i==0?1.2:1.7)*t*t)); if(sideOf(ua)*s>0.&&box(ua)>.5) c=A(ua); }
    return c+vec3(1.,.92,.7)*smoothstep(.004,.0,abs(sideOf(uv)))*smoothstep(.12,.0,uP); }
  if(uMode==7){ // straight through: the near falls past, the far opens into the next place
    float dA=texture(tDA,cover(uv,uHeroA)).r, e=uP*1.75-.42-dA*.22+(n-.5)*.4+(1.-smoothstep(.0,.75,length((uv-vec2(.5,.53))*vec2(asp*.75,1.))))*.3;
    vec3 b=B(uv), air=textureLod(tB,cover(uv,uHeroB),5.).rgb*.75+.012;
    return mix(mix(A(uv),b,smoothstep(.05,.5,e)),air,sin(3.1416*uP)*(.35+.4*n)*(1.-dA*.6)); }
  return mix(A(uv),B(uv),uP);
}
vec3 look(vec2 uv){
  uv+=dirT()*sign(sideOf(uv))*uSlash*18./uRes.x;
  if(uWhip>.01){ vec3 s=vec3(0.); for(int i=0;i<8;i++) s+=mixScene((uv-.5)*(1.-uWhip*.5*float(i)/8.)+.5); return s/8.; }
  return mixScene(uv);
}
void main(){
  asp=uRes.x/uRes.y; vec2 uv=vUv;
  uv.y+=sin(uv.x*3.1416)*uVel*.018; uv.x-=(uv.x-.5)*abs(uVel)*.01;
  vec3 fl=texture(tFlow,vUv).rgb; uv-=fl.rg*.018*uPost;
  if(uShock>0.){ vec2 d=(vUv-uShockAt)*vec2(asp,1.); float w=smoothstep(.09,.0,abs(length(d)-uShock)); uv-=normalize(d+1e-4)*w*.03*uShockAmp*max(0.,1.2-uShock); }
  if(uHaze>0.) uv.x+=(ns(vec2(uv.x*14.,uv.y*22.-uTime*1.6))-.5)*.007*uHaze*smoothstep(.75,.1,uv.y)*uPost;
  if(uLens>0.&&uPost>.5){ vec2 g=uv*vec2(asp,1.)*7.; g.y+=uTime*.35; float h=h21(floor(g)); vec2 f=fract(g)-.5-(vec2(h,fract(h*17.))-.5)*.6; float dr=smoothstep(.16,.0,length(f*vec2(1.,.75)))*step(.62,h); uv+=f*dr*.16*uLens; }
  vec3 c=look(uv);
  if(uChroma>.01){ vec2 k=dirT()*uChroma*7./uRes.x; c.r=look(uv+k).r; c.b=look(uv-k).b; }
  if(uPost>.5&&uWhip<.01){ vec3 g=uP>.5?textureLod(tB,cover(uv,uHeroB),4.).rgb*(1.-uHeroB):textureLod(tA,cover(uv,uHeroA),4.).rgb*(1.-uHeroA); c+=max(g-.55,0.)*.35; }
  if(uRays>0.){ vec2 d=vUv-vec2(.5,1.1); c+=vec3(1.,.85,.55)*pow(fbm(vec2(atan(d.x,d.y)*9.,uTime*.05)),3.)*uRays*.5*smoothstep(1.2,.2,length(d)); }
  if(uWhip>.01){ vec2 d=(vUv-.5)*vec2(asp,1.); c+=smoothstep(.72,.95,ns(vec2(atan(d.y,d.x)*24.,uTime*18.)))*smoothstep(.15,.6,length(d))*uWhip*.28; }
  c*=1.-clamp(fl.b,0.,1.)*.28*uPost;
  c+=vec3(.85,.9,1.)*uFlash;
  c*=uDim*mix(1.,.72,smoothstep(.45,1.05,length(vUv-.5)));
  c*=.965+.035*ns(vUv*uRes*.35); c+=(h21(vUv*uRes+fract(uTime)*60.)-.5)*.022;
  o=vec4(c,1.);
}`
// Ambient particles: stateless, positioned from a seed and time.
export const ambientVert = /* glsl */ `#version 300 es
in vec4 seed; uniform float uTime,uDrift,uDpr,uAlpha; uniform int uType; out float vA,vR; out vec3 vC; flat out int vT;
void main(){
  float a=seed.x,b=seed.y,c=seed.z,d=seed.w,t=uTime; vec2 p; float s=6.,al=1.; vR=0.; vC=vec3(1.);
  if(uType==0||uType==1){ p=vec2(fract(a+uDrift*(.5+c*.7)+sin(t*.8+d*6.3)*.02),1.1-fract(b+t*(.045+.05*c))*1.2); s=(7.+c*11.)*(uType==1?.7:1.); vR=t*(1.+c*2.)+d*6.; vC=uType==0?mix(vec3(.886,.345,.235),vec3(.95,.55,.25),d*.7):vec3(.98,.86,.88); al=.9; }
  else if(uType==2){ p=vec2(fract(a+uDrift*.35*(.4+c)+sin(t*.5+d*6.3)*.015),1.1-fract(b+t*(.035+.05*c))*1.2); s=2.+c*6.; al=.35+.6*c; }
  else if(uType==3){ float y=fract(b+t*(.9+c*.5)); p=vec2(fract(a+uDrift*.2-y*.12),1.1-y*1.2); s=26.+c*22.; al=.28; vC=vec3(.75,.84,.95); }
  else if(uType==4){ float y=fract(b+t*(.06+.1*c)); p=vec2(fract(a+sin(t*1.5+d*6.3)*.02+uDrift*.2),y*1.1-.05); s=2.+c*4.; al=(1.-y)*.95; vC=mix(vec3(1.,.75,.35),vec3(.89,.35,.24),y); }
  else if(uType==5){ p=vec2(a+sin(t*.35+d*9.)*.04,.08+b*.42+cos(t*.5+c*9.)*.03); s=8.+c*8.; al=pow(max(0.,sin(t*1.1+d*6.3)),2.); vC=vec3(.98,.85,.45); }
  else if(uType==6){ p=vec2(fract(a+t*.006*(1.+c)+uDrift*.05),fract(b+sin(t*.2+d*6.)*.03)); s=1.5+c*3.; al=.5*(.5+.5*sin(t+d*6.3)); vC=vec3(1.,.93,.75); }
  else { float y=fract(b+t*.03); p=vec2(fract(a+uDrift*.1),y); s=60.+c*80.; al=.05*(1.-y); vC=vec3(.8,.85,.9); }
  gl_Position=vec4(p*2.-1.,0.,1.); gl_PointSize=s*uDpr; vA=al*uAlpha; vT=uType;
}`
export const burstVert = /* glsl */ `#version 300 es
in vec4 data; in vec2 look; uniform float uDpr; uniform vec2 uRes; out float vA,vR; out vec3 vC; flat out int vT;
void main(){ vT=int(look.x+.5); vA=look.y; vR=data.w; vC=vT==0?vec3(.886,.345,.235):vT==8||vT==10?vec3(.05,.06,.1):vT==9?vec3(1.,.82,.45):vT==7?vec3(.5,.5,.54):vec3(.86,.91,.96); vec2 p=data.xy/uRes*2.-1.; gl_Position=vec4(p.x,-p.y,0.,1.); gl_PointSize=data.z*uDpr; }`
export const pointFrag = /* glsl */ `#version 300 es
precision highp float; in float vA,vR; in vec3 vC; flat in int vT; out vec4 o;
void main(){
  vec2 p=gl_PointCoord-.5; float ca=cos(vR),sa=sin(vR); vec2 q=mat2(ca,-sa,sa,ca)*p; float m;
  if(vT==0){ q.x*=1.+.8*abs(sin(vR*.7)); m=smoothstep(.02,-.02,length(q)-.3-.17*cos(atan(q.y,q.x)*5.)); }
  else if(vT==1){ q.x*=1.6+.8*sin(vR); m=smoothstep(.03,-.03,length(q)-.36+q.y*.25); }
  else if(vT==3){ m=smoothstep(.02,.0,abs(p.x-p.y*.1))*smoothstep(.5,.1,abs(p.y)); }
  else if(vT==10){ float w=abs(p.x); m=smoothstep(.05,.0,abs(p.y+.1-w*(.5+.5*sin(vR*9.))+w*w*.6))*step(w,.45); }
  else m=pow(smoothstep(.5,.0,length(p)),vT==7?1.:1.6);
  if(m*vA<.01) discard;
  o=vec4(vC,m*vA);
}`
