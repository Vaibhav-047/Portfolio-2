const head = `#version 300 es\nprecision highp float;\n`
const noise = /* glsl */ `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+17.; a*=.5; } return s; }
float ridged(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*(1.-abs(ns(p)*2.-1.)); p=p*2.1+9.; a*=.5; } return s; }`
// Each token is a ridge as tall as it was surprising. tPeaks holds x, height, rise (0..1) per token.
export const height = /* glsl */ `
uniform sampler2D tPeaks; uniform int uN; uniform float uK;
float land(vec2 p){ float h=-1.2+fbm(p*.08)*1.4;
  for(int i=0;i<16;i++){ if(i>=uN) break; vec4 k=texelFetch(tPeaks,ivec2(i,0),0); float dx=p.x-k.x, w=1.05+k.y*.06;
    float r=exp(-dx*dx/(w*w)-p.y*p.y/(8.+k.y*.6)); h=max(h, k.y*uK*k.z*r*(.66+.6*ridged(p*.42+float(i)*3.1))-.4+fbm(p*.5)*.6); }
  return h; }`
export const landVert = head + /* glsl */ `
in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec3 vW,vN; ${noise}${height}
void main(){ vec2 p=position.xz; float e=.12, h=land(p); vN=normalize(vec3(land(p-vec2(e,0.))-land(p+vec2(e,0.)),2.*e,land(p-vec2(0.,e))-land(p+vec2(0.,e))));
  vW=vec3(p.x,h,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`
const sky = /* glsl */ `
uniform vec3 cameraPosition,uSun; const vec3 SUN=vec3(1.9,1.05,.55), AMB=vec3(.16,.2,.33);
vec3 haze(vec3 c,vec3 w){ vec3 v=w-cameraPosition; float d=length(v); v/=d; float s=pow(max(dot(v,uSun),0.),6.);
  return mix(c,mix(vec3(.28,.25,.36),vec3(1.,.62,.36),s),1.-exp(-d*.0085)); }`
export const landFrag = head + /* glsl */ `
in vec3 vW,vN; out vec4 o; uniform float uWater; ${noise}${sky}
void main(){ vec3 N=normalize(vN+vec3(fbm(vW.xz*3.)-.5,0.,fbm(vW.zx*3.)-.5)*.35); float slope=N.y, alt=vW.y;
  vec3 rock=mix(vec3(.16,.13,.12),vec3(.36,.31,.27),fbm(vW.xz*1.7+vW.y))*(.7+.5*ridged(vec2(vW.x*.8,vW.y*3.)));
  vec3 c=mix(rock,vec3(.07,.11,.06)*(.7+.6*fbm(vW.xz*4.)),smoothstep(.72,.86,slope)*smoothstep(3.5,.5,alt-uWater));
  c=mix(c,vec3(.86,.88,.92),smoothstep(.62,.8,slope+fbm(vW.xz*2.)*.3)*smoothstep(3.8,5.2,alt+fbm(vW.xz)*1.5));
  c=mix(c,vec3(.10,.09,.08),smoothstep(.25,0.,alt-uWater)); // wet near the waterline
  float d=max(dot(N,uSun),0.), ao=smoothstep(-1.5,3.,alt);
  vec3 L=c*(SUN*d*1.6+AMB*(.5+.5*N.y)*ao)+c*vec3(.35,.25,.3)*max(dot(N,-uSun),0.)*.25;
  o=vec4(haze(L,vW),distance(vW,cameraPosition)); }`
export const waterVert = head + `in vec3 position; uniform mat4 viewMatrix,projectionMatrix; uniform float uWater; out vec3 vW; void main(){ vW=vec3(position.x,uWater,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`
export const waterFrag = head + /* glsl */ `
in vec3 vW; out vec4 o; uniform float uTime,uWater; ${noise}${height}${sky}
void main(){ vec2 p=vW.xz; float depth=uWater-land(p); if(depth<0.) discard;
  vec2 g=vec2(fbm(p*1.4+uTime*.18)-fbm(p*1.4+vec2(5.)-uTime*.15),fbm(p*2.6+vec2(3.)+uTime*.12)-.5)*.35; vec3 N=normalize(vec3(g.x,1.,g.y));
  vec3 V=normalize(cameraPosition-vW), R=reflect(-V,N); float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);
  vec3 skyc=mix(vec3(.32,.28,.42),vec3(1.,.6,.32),pow(max(dot(R,uSun),0.),4.)*.8)*(.7+.5*R.y);
  vec3 c=mix(vec3(.02,.07,.08),skyc,f)+SUN*pow(max(dot(R,uSun),0.),260.)*4.;
  c=mix(c,vec3(.75,.78,.8),smoothstep(.12,.0,depth)*(.6+.4*ns(p*9.+uTime))); // foam at the shore
  o=vec4(haze(c,vW),distance(vW,cameraPosition)); }`
export const quadVert = head + `in vec2 uv,position; out vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,0.,1.); }`
export const finishFrag = head + /* glsl */ `
in vec2 vUv; out vec4 o; uniform sampler2D tS; uniform vec2 uRes,uSunAt; uniform float uTime; ${noise}
vec3 sky(vec2 uv){ float a=uRes.x/uRes.y; vec2 q=uv*vec2(a,1.), s=uSunAt*vec2(a,1.); float d=distance(q,s);
  vec3 c=mix(vec3(1.,.58,.32),vec3(.14,.15,.3),smoothstep(.25,1.,uv.y)); c=mix(c,vec3(.55,.36,.42),smoothstep(.55,.25,uv.y)*.4);
  c+=vec3(1.6,.9,.45)*exp(-d*d*14.)*.7+vec3(3.,2.4,1.6)*smoothstep(.035,.03,d);
  float cl=smoothstep(.55,.8,fbm(vec2(q.x*2.-uTime*.01,uv.y*9.)))*smoothstep(.45,.7,uv.y); c=mix(c,vec3(.9,.55,.45)*(.6+.8*exp(-d*3.)),cl*.55);
  return c; }
vec3 at(vec2 uv){ vec4 s=texture(tS,uv); return s.a>199.?sky(uv):s.rgb; }
void main(){ vec3 c=at(vUv); vec3 b=vec3(0.); for(int i=0;i<10;i++){ float k=float(i)*.628; b+=max(at(vUv+vec2(cos(k),sin(k))*.018*vec2(uRes.y/uRes.x,1.))-1.,0.); } c+=b*.08;
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c*=1.-.4*smoothstep(.45,1.,length((vUv-.5)*vec2(1.1,1.))); c+=(h21(gl_FragCoord.xy+fract(uTime)*71.)-.5)*.025; o=vec4(c,1.); }`
