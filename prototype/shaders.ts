const noise = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }`
const head = `#version 300 es\nprecision highp float;\n`
const fog = /* glsl */ `
vec3 fogged(vec3 c,float d,float y){ float f=smoothstep(5.,24.,d); f=max(f,smoothstep(1.6,-.2,y)*smoothstep(3.,14.,d)); return mix(c,vec3(.80,.79,.755),f*.93); }`
const sway = /* glsl */ `
uniform float uTime,uPhase,uSway; vec3 swayed(vec3 p,float y){ float k=.0021*y*y*uSway; p.x+=sin(uTime*.9+uPhase+y*.25)*k; p.z+=cos(uTime*.7+uPhase*1.7)*k*.6; return p; }`

// Out: colour, and distance from the eye in alpha. The ink pass draws its outlines from that distance.
export const culmVert = head + /* glsl */ `
in vec3 position,normal; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform float uR; out vec3 vL,vW,vN;
${sway}
void main(){ vec3 p=position*vec3(uR,1.,uR); vL=p; vec4 w=modelMatrix*vec4(swayed(p,p.y),1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`
export const culmFrag = head + /* glsl */ `
in vec3 vL,vW,vN; out vec4 o; uniform vec4 uLo,uHi; uniform vec3 cameraPosition; uniform float uPhase,uGlow,uFade;
${noise}${fog}
void main(){
  float lo=dot(uLo.xyz,vL)-uLo.w, hi=uHi.w-dot(uHi.xyz,vL);
  if(lo<0.||hi<0.) discard;
  float d=distance(vW,cameraPosition), ang=atan(vL.z,vL.x);
  vec3 ink=vec3(.025,.04,.06), wash=vec3(.15,.25,.235);
  vec3 c;
  if(!gl_FrontFacing) c=vec3(.93,.86,.66); // the hollow inside, seen only through a cut
  else {
    vec3 V=normalize(cameraPosition-vW); float rim=abs(dot(normalize(vN),V));
    float streak=ns(vec2(ang*5.+uPhase*9.,vL.y*.9+uPhase)), node=abs(fract(vL.y/.62)-.5);
    float t=smoothstep(.15,.85,rim)*.75+streak*.4-.12; t+=.22*dot(normalize(vN),vec3(.6,.3,-.2));
    t=mix(floor(t*4.)/4.,t,.45); // pooled washes
    c=mix(ink,wash,clamp(t,0.,1.)); c=mix(c,vec3(.62,.66,.56),smoothstep(.66,.8,streak)*smoothstep(.5,.9,rim)*.5); // dry brush
    c*=1.-.65*smoothstep(.462,.485,node); c+=.10*smoothstep(.44,.456,node)*smoothstep(.478,.462,node);
  }
  float e=uLo.w==0.?hi:min(lo,hi); c=mix(c,vec3(1.,.86,.5),smoothstep(.09,.0,e)*uGlow);
  c=fogged(c,d,vW.y); if(uFade<1.&&h21(floor(gl_FragCoord.xy))>uFade) discard;
  o=vec4(c,d);
}`
export const leafVert = head + /* glsl */ `
in vec3 position,anchor; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; uniform vec4 uLo,uHi; out vec3 vW; out float vS;
${sway}
void main(){ float keep=step(uLo.w,dot(uLo.xyz,anchor))*step(dot(uHi.xyz,anchor),uHi.w);
  vec3 q=position-anchor; float f=sin(uTime*2.3+anchor.y*7.+anchor.x*9.)*.12*length(q)*min(1.,uSway); q.y+=f;
  vec4 w=modelMatrix*vec4(swayed(anchor+q*keep,anchor.y),1.); vW=w.xyz; vS=fract(anchor.y*13.7); gl_Position=projectionMatrix*viewMatrix*w; }`
export const leafFrag = head + /* glsl */ `
in vec3 vW; in float vS; out vec4 o; uniform vec3 cameraPosition; uniform float uFade;
${noise}${fog}
void main(){ float d=distance(vW,cameraPosition); vec3 c=mix(vec3(.04,.07,.075),vec3(.17,.27,.22),vS*vS); if(uFade<1.&&h21(floor(gl_FragCoord.xy))>uFade) discard; o=vec4(fogged(c,d,vW.y),d); }`
export const groundVert = head + `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW; void main(){ vW=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`
export const groundFrag = head + /* glsl */ `
in vec3 vW; out vec4 o; uniform vec3 cameraPosition; ${noise}${fog}
void main(){ float d=distance(vW,cameraPosition), n=fbm(vW.xz*vec2(.7,1.6)); vec3 c=mix(vec3(.10,.14,.16),vec3(.42,.45,.42),smoothstep(.3,.75,n)); c=mix(c,vec3(.80,.79,.755),smoothstep(4.,13.,d)); o=vec4(c,d); }`
export const nameVert = head + `in vec3 position; in vec2 uv; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`
export const nameFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tMap; ${noise}
void main(){ vec4 t=texture(tMap,vUv); float a=t.a-(fbm(vUv*vec2(22.,60.))-.5)*.5; if(a<.4) discard; vec3 c=mix(vec3(.05,.07,.12),vec3(.70,.16,.10),step(.3,t.r-t.b)); o=vec4(c,59.); }`
export const bitVert = head + /* glsl */ `
in vec3 pos; in vec4 look; uniform mat4 viewMatrix,projectionMatrix; uniform float uPx; out vec4 vK; void main(){ vK=look; vec4 m=viewMatrix*vec4(pos,1.); gl_Position=look.y<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m; gl_PointSize=min(64.,look.x*uPx/-m.z); }`
export const bitFrag = head + /* glsl */ `
in vec4 vK; out vec4 o; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vK.z),s=sin(vK.z); p=mat2(c,-s,s,c)*p;
  if(vK.w<.5){ p.y*=5.+7.*abs(sin(vK.z*1.3)); if(length(p)>.48) discard; o=vec4(.09,.15,.13,20.); }
  else { if(length(p)>.42) discard; o=vec4(1.,.87,.55,20.); } }`
export const quadVert = head + `in vec2 uv,position; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`
export const inkFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tS; uniform vec2 uRes,uMoon,uA,uB; uniform float uTime,uHor,uMoonR,uAge,uSplit,uStark,uDpr; ${noise}
void main(){
  vec2 px=vUv*uRes, dir=normalize(uB-uA+1e-4), nor=vec2(-dir.y,dir.x); float side=dot(px-uA,nor);
  px+=dir*sign(side)*uSplit*14.;
  px+=(vec2(ns(px*.045),ns(px*.045+40.))-.5)*2.2; // a hand, not a plotter
  vec2 uv=px/uRes, e=1.25/uRes; vec4 s=texture(tS,uv); float asp=uRes.x/uRes.y; vec2 q=uv*vec2(asp,1.);
  // the moon is bare paper; the night is the wash around it
  float m=distance(px,uMoon)/uMoonR, n=fbm(q*2.2+vec2(uTime*.006,0.)), n2=fbm(q*vec2(1.2,4.)+9.);
  vec3 paper=vec3(.955,.93,.865);
  float w=(.52+.5*smoothstep(.1,1.,uv.y)+.4*(n-.5))*smoothstep(.95,2.1,m+(n-.5)*.4); w=mix(w,w*.75+.14*n2,.6);
  w*=smoothstep(1.,1.015+.02*n,m); w=clamp(w+.10*smoothstep(1.06,1.,m)*step(1.,m),0.,.94);
  vec3 sky=mix(paper,vec3(.04,.085,.215),w); sky=mix(sky,vec3(.80,.79,.755),smoothstep(uHor+.24,uHor-.01,uv.y));
  sky-=smoothstep(.5,.72,fbm(q*5.+3.))*.05*step(m,1.);
  vec3 c=s.a>59.5?sky:s.rgb;
  float D=min(s.a,60.), ed=0.; vec2 off[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
  for(int i=0;i<4;i++){ float k=min(texture(tS,uv+off[i]*e*(1.+.9*ns(px*.02))).a,60.); ed=max(ed,(k-D)/max(D,1.)); }
  c=mix(c,vec3(.03,.045,.07),smoothstep(.05,.28,ed)*smoothstep(24.,9.,D)*.85);
  // wet ink spreads a little past its edge
  vec3 b=vec3(0.); for(int i=0;i<6;i++){ float a=float(i)*1.047+ns(px*.03)*6.; vec2 t=uv+vec2(cos(a),sin(a))*5./uRes; vec4 k=texture(tS,t); b+=k.a>59.5?sky:k.rgb; } b/=6.;
  c=min(c,mix(c,b,.45));
  c*=.965+.05*ns(gl_FragCoord.xy/uDpr*vec2(.9,.22))-.035*step(.8,h21(floor(gl_FragCoord.xy/uDpr/1.5)));
  c*=1.-.28*smoothstep(.45,.95,length((vUv-.5)*vec2(1.05,1.)));
  if(uStark>0.){ float l=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(.03,.04,.07),vec3(.97,.94,.87),smoothstep(.34,.4,l)),uStark); }
  if(uAge<1.){
    vec2 p=vUv*uRes; float L=length(uB-uA), t=clamp(dot(p-uA,dir)/L,-.12,1.12), dd=distance(p,uA+dir*t*L), grow=smoothstep(t,t+.06,uAge*16.);
    float wd=uDpr*5.5*(1.-uAge)*smoothstep(-.12,.35,t)*smoothstep(1.12,.75,t)*grow;
    c=mix(c,vec3(1.,.80,.42),smoothstep(wd*5.,0.,dd)*.55*(1.-uAge)*step(.01,wd)); c=mix(c,vec3(1.,.985,.94),smoothstep(wd+1.,wd*.4,dd)*step(.01,wd)*smoothstep(1.,.7,uAge));
  }
  o=vec4(c,1.);
}`
