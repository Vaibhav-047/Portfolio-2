const head = `#version 300 es\nprecision highp float;\n`
const noise = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }`
// Every lit lantern lights the wood near it; distance fades into river mist.
const light = /* glsl */ `
uniform sampler2D tLamps; uniform int uN; uniform vec3 cameraPosition;
vec3 lamps(vec3 w,vec3 N,vec3 alb){ vec3 c=vec3(0.); for(int i=0;i<128;i++){ if(i>=uN) break; vec4 L=texelFetch(tLamps,ivec2(i,0),0); if(L.w<.01) continue; vec3 d=L.xyz-w; float k=dot(d,d); c+=alb*max(dot(N,d*inversesqrt(k)),0.)*L.w/(1.+k*2.2)*vec3(1.,.5,.16)*3.; } return c; }
vec3 mist(vec3 c,vec3 w){ float d=distance(w,cameraPosition); return mix(c,vec3(.018,.03,.055),1.-exp(-d*.045)); }`
export const solidVert = head + `in vec3 position,normal; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vW,vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`
export const woodFrag = head + /* glsl */ `
in vec3 vW,vN; out vec4 o; ${noise}${light}
void main(){ vec3 N=normalize(vN); float g=fbm(vec2(vW.x*2.,vW.z*.35)*vec2(1.,6.)), plank=smoothstep(.0,.06,abs(fract(vW.z*2.2)-.5)*2.);
  vec3 alb=mix(vec3(.10,.065,.04),vec3(.25,.16,.09),g)*mix(.35,1.,plank);
  vec3 c=alb*vec3(.03,.045,.08)*(N.y*.5+.6)+lamps(vW,N,alb); o=vec4(mist(c,vW),distance(vW,cameraPosition)); }`
export const ropeFrag = head + `in vec3 vW,vN; out vec4 o; ${noise}${light} void main(){ vec3 c=vec3(.02,.018,.015)+lamps(vW,normalize(vN),vec3(.3,.22,.12)); o=vec4(mist(c,vW),distance(vW,cameraPosition)); }`
export const lampVert = head + /* glsl */ `
in vec3 pos; in float id; uniform mat4 viewMatrix,projectionMatrix; uniform float uPx,uTime; uniform sampler2D tLamps; out float vLit,vId;
void main(){ vec4 L=texelFetch(tLamps,ivec2(int(id),0),0); vLit=L.w; vId=id; vec3 p=pos+vec3(sin(uTime*1.3+id)*.02,0.,0.); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=.62*uPx/-m.z; }`
export const lampFrag = head + /* glsl */ `
in float vLit,vId; out vec4 o; uniform float uTime;
void main(){ vec2 p=gl_PointCoord-.5; p.y*=-1.; vec2 q=p*vec2(1.,.82); float r=length(q);
  float body=step(r,.24)*step(abs(p.y),.2); float cap=step(abs(p.x),.11)*step(abs(p.y+.235),.035)+step(abs(p.x),.11)*step(abs(p.y-.235),.035);
  float glow=exp(-r*r*18.)*vLit, flick=.9+.1*sin(uTime*13.+vId*3.)*sin(uTime*7.+vId);
  if(body+cap<.5&&glow<.02) discard;
  float rib=.75+.25*smoothstep(.0,.05,abs(fract(p.y*16.)-.5));
  vec3 paper=mix(vec3(.05,.03,.02),vec3(4.2,1.9,.6)*flick*(1.1-r*2.)*rib,vLit), c=body>.5?paper:cap>.5?vec3(.02):vec3(1.,.55,.22)*glow*1.1*flick;
  o=vec4(c,body+cap>.5?1.:glow); }`
export const quadVert = head + `in vec2 uv,position; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`
// Sky, mountains and the moon behind; the river mirrors everything with ripples; a film finish.
export const finishFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tS; uniform vec2 uRes; uniform float uTime,uHor,uExpo; ${noise}
vec3 sky(vec2 uv){ float a=uRes.x/uRes.y; vec2 q=vec2(uv.x*a,uv.y); vec2 m=vec2(.66*a,uHor+.3); float d=distance(q,m);
  vec3 c=mix(vec3(.012,.02,.04),vec3(.05,.075,.13),smoothstep(.0,.5,1.-abs(uv.y-uHor)*1.6));
  c+=vec3(.55,.62,.75)*exp(-d*d*90.)*.5+vec3(1.4,1.4,1.3)*smoothstep(.052,.048,d)*(.85+.15*fbm(q*40.));
  float ridge=uHor+.03+.09*fbm(vec2(q.x*2.1,1.))+.03*fbm(vec2(q.x*9.,4.)), far=uHor+.015+.05*fbm(vec2(q.x*3.4+7.,2.));
  c=mix(c,vec3(.03,.04,.065),step(uv.y,ridge)); c=mix(c,vec3(.02,.028,.048),step(uv.y,far));
  return c; }
vec3 at(vec2 uv){ vec4 s=texture(tS,uv); return s.a>99.?sky(uv):s.rgb; }
void main(){
  vec2 uv=vUv; vec3 c;
  if(uv.y>uHor) c=at(uv);
  else { float k=uHor-uv.y; vec2 r=vec2(uv.x+(fbm(vec2(uv.x*30.,k*140.-uTime*.6))-.5)*.02*k*4.,uHor+k*(1.+.25*ns(vec2(uv.x*8.,uTime*.2))));
    vec4 s=texture(tS,uv); c=s.a<99.?s.rgb:at(clamp(r,0.,1.))*mix(.55,.2,smoothstep(0.,.5,k))+vec3(.006,.01,.018); }
  vec3 b=vec3(0.); for(int i=0;i<12;i++){ float a=float(i)*.5236; b+=max(at(uv+vec2(cos(a),sin(a))*(.012+.01*float(i%3))*vec2(uRes.y/uRes.x,1.))-.9,0.); } c+=b/12.*.9;
  c*=uExpo; c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c*=1.-.45*smoothstep(.4,1.,length((vUv-.5)*vec2(1.1,1.))); c+=(h21(gl_FragCoord.xy+fract(uTime)*71.)-.5)*.03;
  o=vec4(c,1.);
}`
