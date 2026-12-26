import { BAYER } from '../core/batch.js';

export const SIM_W = 296;
export const SIM_H = 512;
export const SWELLS = 4;

export const SPLAT_VERTEX = `
layout(location=0) in vec4 aBox;
layout(location=1) in float aRing;
layout(location=2) in vec4 aAdd;
out vec2 vAt;
flat out vec2 vRadius;
flat out float vRing;
flat out vec4 vAdd;
void main(){
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vRadius=aBox.zw; vRing=aRing; vAdd=aAdd; vAt=corner*(aBox.zw+1.);
  vec2 p=(aBox.xy+vAt)/vec2(${SIM_W}.,${SIM_H}.)*2.-1.;
  gl_Position=vec4(p,0.,1.);
}`;
export const SPLAT_FRAGMENT = `
in vec2 vAt;
flat in vec2 vRadius;
flat in float vRing;
flat in vec4 vAdd;
out vec4 oColor;
void main(){
  float d=length(vAt/vRadius),k;
  if(vRing>0.) k=clamp(1.-abs(d-1.+vRing/vRadius.x)*vRadius.x/vRing,0.,1.);
  else k=smoothstep(1.05,.45,d);
  oColor=vAdd*k;
}`;

const TORUS = `
uniform int uTop;
uniform int uLeft;
ivec2 torus(ivec2 p){ return ivec2(p.x<0?p.x+${SIM_W}:p.x>=${SIM_W}?p.x-${SIM_W}:p.x,p.y&${SIM_H - 1}); }
bool gutter(ivec2 p,out ivec2 cell){ cell=torus(p-ivec2(uLeft,uTop)); return cell.y>${SIM_H - 8}||cell.x>${SIM_W - 5}; }`;

const MOUNT = `
uniform vec4 uMount;
uniform vec2 uMountDir;
vec3 mount(vec2 p){
  float v=dot(p,uMountDir),u=dot(p,vec2(-uMountDir.y,uMountDir.x));
  float s=v*uMount.x-uMount.z+.15*sin(u*.0148+v*.0021)+.06*sin(u*.037-v*.006+2.);
  float k=floor(s+.68);
  float own=sin(k*1.9);
  float tall=clamp(.63+.2*sin(k*3.3+.5)+.42*sin(u*(.0150+.0062*own)+k*2.4)+(.2+.12*sin(k*2.7))*sin(u*(.041-.012*own)+k*4.7),0.,1.15);
  return vec3(s-k-(tall-.5)*.1-.035*sin(u*.021+k*3.1),tall,u+k*37.);
}
uniform vec4 uRoll;
vec2 train(vec2 p,float depth){
  float v=dot(p,uMountDir),u=dot(p,vec2(-uMountDir.y,uMountDir.x));
  float s=v*uRoll.x-uRoll.y+.17*sin(u*.0131+v*.0030)+.07*sin(u*.031-v*.007+2.)+uRoll.w*(1.-depth),k=floor(s+.5);
  return vec2(s-k,clamp(.62+.34*sin(u*.0170+k*2.1)+.24*sin(u*.039+k*4.3),.08,1.)*(.8+.2*sin(k*1.7)));
}
int marks(float b){ return 255-int(b*255.+.5); }
float ridge(vec3 m){ return m.y*(m.x>0.?1.-smoothstep(0.,.2,m.x):pow(1.-smoothstep(0.,.66,-m.x),1.6)); }`;

const FIELD = `
uniform float uTime;
uniform vec4 uSwell[${SWELLS}];
uniform vec4 uSwellMove[${SWELLS}];
const float TAU=6.2831853;
vec3 swell(vec2 p){
  vec3 total=vec3(0.);
  for(int i=0;i<${SWELLS};i++){
    vec4 s=uSwell[i],m=uSwellMove[i];
    float bend=sin(dot(p,vec2(-s.y,s.x))*m.y+m.z)*m.w;
    float a=dot(p,s.xy)*s.z-m.x+bend;
    total.x+=s.w*(cos(a)+.28*cos(a*2.));
    total.yz-=s.w*(sin(a)+.56*sin(a*2.))*s.xy;
  }
  return total;
}`;

export const RIPPLE_FRAGMENT =
  TORUS +
  `
uniform sampler2D uPrevious;
uniform sampler2D uImpulse;
uniform float uDamp;
uniform float uSpread;
out vec4 oColor;
float value(vec2 b){ return (b.x*255.*256.+b.y*255.)/65535.*2.-1.; }
vec2 pack(float v){ float n=floor(clamp(v*.5+.5,0.,1.)*65535.+.5); return vec2(floor(n/256.),mod(n,256.))/255.; }
float at(ivec2 p){ return value(texelFetch(uPrevious,torus(p),0).xy); }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  ivec2 cell;
  if(gutter(p,cell)){ oColor=vec4(pack(0.),pack(0.)); return; }
  vec4 self=texelFetch(uPrevious,p,0);
  float h=value(self.xy),v=value(self.zw);
  float around=(at(p+ivec2(1,0))+at(p-ivec2(1,0))+at(p+ivec2(0,1))+at(p-ivec2(0,1)))*.25;
  v=(v+(around-h)*uSpread)*uDamp;
  h=(h+v)*.996+texelFetch(uImpulse,p,0).r;
  if(abs(h)<.0006&&abs(v)<.0006){h=0.;v=0.;}
  oColor=vec4(pack(h),pack(v));
}`;

export const FOAM_FRAGMENT =
  TORUS +
  FIELD +
  MOUNT +
  `
uniform sampler2D uPrevious;
uniform sampler2D uImpulse;
uniform sampler2DArray uWaves;
uniform sampler2D uLace;
uniform ivec2 uDrift;
uniform ivec2 uMid;
uniform float uCap;
uniform float uCapGain;
uniform vec4 uDecay;
uniform float uGrain;
uniform float uTear;
uniform vec2 uBase;
uniform sampler2D uTerrain;
out vec4 oColor;
vec4 at(ivec2 p){ return texelFetch(uPrevious,torus(p),0); }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  ivec2 cell;
  if(gutter(p,cell)){ oColor=vec4(0.); return; }
  vec2 world=uBase+vec2(cell);
  float pick=fract(uGrain*.618);
  vec2 pull=vec2(sin(world.y*.071+uTime*.23)+.8*sin(world.x*.113+world.y*.041-uTime*.31+1.),sin(world.x*.083-uTime*.27+2.)+.8*sin(world.y*.127-world.x*.037+uTime*.19))*uTear;
  ivec2 from=p-uDrift-ivec2(sign(pull)*step(vec2(pick,fract(pick*7.3)),abs(pull)));
  vec4 self=at(from);
  float grain=fract(sin(dot(vec2(p),vec2(12.989,78.233))+uGrain)*43758.5453);
  ivec2 side=grain<.25?ivec2(1,0):grain<.5?ivec2(-1,0):grain<.75?ivec2(0,1):ivec2(0,-1);
  vec4 near=at(from+side);
  vec4 next=mix(self,near,vec4(.16,.22,.12,.2));
  float packed=smoothstep(.55,.95,next.r);
  next-=uDecay*(.6+.8*grain)*vec4(.4+next.r*1.1+packed*2.6,1.+smoothstep(.5,.9,next.g)*2.,1.,1.);
  next+=texelFetch(uImpulse,p,0).bagb*vec4(1.-.88*packed,1.-.8*smoothstep(.45,.85,next.g),1.,0.);
  if(uCap<4.){
    vec3 s=swell(world);
    vec4 m=texelFetch(uWaves,ivec3((ivec2(world)+uMid)&255,0),0);
    float crest=s.x*.7+(m.r-.5)*3.2;
    next.r+=max(0.,crest-uCap)*uCapGain;
    if(uMount.y>0.){
      vec3 w=mount(world);
      float over=max(0.,w.y+(m.r-.5)*.9-uMount.w),torn=texelFetch(uLace,ivec2(floor(vec2(w.z*.11,world.y*.04)))&127,0).g;
      if(abs(w.x-.004)<.016) next.r+=over*(.35+torn);
      else if(w.x<0.&&w.x>-.07) next.r+=over*.3*smoothstep(.4,.7,torn);
      next.g+=over*smoothstep(.05,.0,abs(w.x))*.1;
    }
  }
  if(uRoll.z>.9&&uCap<4.){
    vec2 w=train(world,1.);
    vec4 torn=texelFetch(uLace,ivec2(floor(world*vec2(.7,.9)))&127,0);
    float over=max(0.,w.y*uRoll.z-.86-torn.r*.3);
    if(w.x<.022&&w.x>-.018) next.r+=over*(torn.g>.42?1.3:.2);
    else if(w.x<0.&&w.x>-.11&&torn.g>.66) next.r+=over*.5;
  }
  if(uRoll.z>0.){
    vec4 floor_=texelFetch(uTerrain,min(cell,textureSize(uTerrain,0)-1),0);
    float breaks=float(marks(floor_.b)>>3&7)/7.;
    if(breaks>0.){
      vec2 w=train(world,floor_.r);
      float torn=texelFetch(uLace,ivec2(floor(world*vec2(.8,.6)))&127,0).b;
      if(abs(w.x)<.036) next.rg+=breaks*(.45+.6*w.y)*uRoll.z*(torn>.3?vec2(.36,.12):vec2(.06,.05));
    }
  }
  oColor=clamp(next,0.,1.);
}`;

export const GRID = 8;
export const SEA_VERTEX =
  FIELD +
  `
uniform vec2 uBase;
uniform ivec3 uGrid;
uniform vec4 uCloud;
uniform vec4 uRain;
out vec3 vBig;
out vec4 vWide;
void main(){
  int span=uGrid.x*2+4,row=gl_VertexID/span,at=clamp(gl_VertexID%span-1,0,span-3);
  vec2 p=vec2(ivec2(at/2,row+(at&1))*${GRID})-mod(uBase,${GRID}.),world=uBase+p-.5;
  gl_Position=vec4(p/vec2(uGrid.yz)*2.-1.,0.,1.);
  vBig=swell(world);
  vWide=vec4(
    sin(world.x*.013+world.y*.009+uTime*.11)+sin(world.x*-.021+world.y*.017-uTime*.07+1.7)+sin(world.y*.031+world.x*.006+uTime*.05+4.),
    sin(world.x*.017+world.y*.0061)+sin(world.y*.0123-world.x*.0052+2.1)+.6*sin(world.x*.031-world.y*.022+.7)+.35*sin(world.x*.06+world.y*.043),
    sin(world.x*.0078+world.y*.0052+uCloud.x)+sin(world.y*.0111-world.x*.0043+uCloud.x*.7+2.)+.55*sin(world.x*.021+world.y*.016+uCloud.x*1.3)+.3*sin(world.x*.045-world.y*.038),
    uRain.x>0.?sin(world.x*.031+world.y*.022-uTime*1.9)+sin(world.y*.047-world.x*.019-uTime*1.3+2.)+.7*sin(world.x*.083+world.y*.061-uTime*2.7):0.);
}`;

export const SEA_FRAGMENT =
  BAYER +
  TORUS +
  MOUNT +
  `
uniform float uTime;
in vec3 vBig;
in vec4 vWide;
uniform sampler2D uTerrain;
uniform sampler2D uUnder;
uniform sampler2D uSurface;
uniform sampler2D uMask;
uniform sampler2D uLight;
uniform sampler2D uRipple;
uniform sampler2D uFoam;
uniform sampler2D uLace;
uniform sampler2DArray uWaves;
uniform vec2 uBase;
uniform sampler2D uBed;
uniform ivec2 uMid[6];
uniform vec2 uWind;
uniform vec4 uStroke;
uniform vec4 uStrength;
uniform vec2 uSun;
uniform vec3 uRamp[12];
uniform float uSteps;
uniform vec2 uLevel;
uniform vec3 uFoamColor[3];
uniform vec4 uShore;
uniform vec4 uCloud;
uniform vec3 uAmbient;
uniform vec3 uHull;
uniform vec3 uShade;
uniform float uLustre;
uniform vec2 uCaustic;
uniform vec4 uBloom;
uniform vec3 uBloomColor[2];
uniform vec4 uEye;
uniform float uDepthNoise;
uniform float uWash;
uniform float uStreak;
uniform vec4 uRain;
uniform vec4 uDawn;
uniform vec3 uCool;
uniform vec4 uPath;
uniform vec3 uGild[2];
out vec4 oColor;

float shoreAt(ivec2 p){ return texelFetch(uTerrain,clamp(p,ivec2(0),textureSize(uTerrain,0)-1),0).g*48.; }
int stroke(vec4 s,float cover){ return s.a>.5&&s.b<(cover-s.g)*3.?int(s.r*3.+.5)-1:0; }
float height(ivec2 p){ vec4 t=texelFetch(uRipple,torus(p+ivec2(uLeft,uTop)),0); return (t.x*65280.+t.y*255.)/65535.*2.-1.; }
vec3 ramp(float level){ return uRamp[int(clamp(floor(level),0.,uSteps-1.))]; }

float midWave(vec4 a,vec4 b){ return (a.r+b.r)*2.; }
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
bool drop(vec2 p,float size,float salt,float wet){
  vec2 grid=floor(p/size);
  float own=hash(grid+salt),clock=uTime*uRain.y*(.6+own*.9)+own*17.,beat=fract(clock);
  vec2 turn=grid+floor(clock)*vec2(3.7,9.1)+salt;
  if(hash(turn)>wet||beat>.6) return false;
  float reach=1.+hash(turn+5.)*3.2;
  vec2 d=(p-grid*size-reach-1.-vec2(hash(turn+1.),hash(turn+2.))*max(0.,size-reach*2.-2.))*vec2(1.,1.3);
  float ring=length(d)-reach*beat/.6;
  return beat<.12?length(d)<.8:abs(ring)<.42&&hash(floor(p)+turn)>beat*.7;
}
void main(){
  ivec2 here=ivec2(gl_FragCoord.xy);
  vec2 world=uBase+vec2(here);
  ivec2 cell=ivec2(world);
  vec4 surface=texelFetch(uSurface,here,0);
  vec4 mask=texelFetch(uMask,here,0);
  vec3 light=texelFetch(uLight,here>>1,0).rgb;
  float dither=bayer(here);

  vec3 big=vBig;
  vec3 wave=vec3(1.,0.,0.);
  float peak=0.;
  if(uMount.y>0.){ wave=mount(world); peak=ridge(wave)*uMount.y; big.x+=peak*.8; }
  ivec2 ride=ivec2(round(big.yz*uStrength.w));
  vec4 m1=texelFetch(uWaves,ivec3((cell+uMid[0]+ride)&255,0),0)-.5;
  vec4 m2=texelFetch(uWaves,ivec3((cell+uMid[1]+ride)&255,1),0)-.5;
  vec4 s1=texelFetch(uWaves,ivec3((cell+uMid[2]+ride)&255,2),0)-.5;
  vec4 s2=texelFetch(uWaves,ivec3((cell+uMid[3]+ride)&255,3),0)-.5;
  vec4 lace=texelFetch(uLace,cell&127,0);
  ivec2 wobble=ivec2(round(sin(world.y*.13+uTime)+.4*midWave(m1,m2)),round(sin(world.x*.11+uTime*.8)));

  float left=height(here-ivec2(1,0)),right=height(here+ivec2(1,0)),above=height(here-ivec2(0,1)),below=height(here+ivec2(0,1));
  vec2 push=vec2(right-left,below-above)*3.2;
  float raised=(left+right+above+below)*.25;

  float gust=vWide.x;
  float rough=clamp(.62+gust*.3,.18,1.25);
  float air=0.;
  vec4 froth=texelFetch(uFoam,torus(here+ivec2(uLeft,uTop)),0);
  air=froth.g;
  float slick=froth.b;
  float calm=(1.-air*.55)*(1.-min(1.,slick*1.6)*.8);

  vec2 mid=(m1.gb+m2.gb)*2.*rough*calm;
  vec2 small=(s1.gb+s2.gb)*2.*rough*rough*calm;
  float midUp=(m1.r+m2.r);
  float smallUp=(s1.r+s2.r);
  vec2 slope=big.yz*uStrength.x+mid*uStrength.y+small*uStrength.z+push;
  ivec2 bend=ivec2(round(clamp((mid+small*.6+push*.7)*1.5,-2.,2.)));

  vec4 ground=texelFetch(uTerrain,clamp(here+bend,ivec2(0),textureSize(uTerrain,0)-1),0);
  float shore=texelFetch(uTerrain,here,0).g*48.;
  float depth=ground.r;
  float lumen=0.;
  if(uEye.w>0.){
    vec2 to=(world-uEye.xy)*vec2(1.,1.12); float r=length(to);
    if(r<uEye.z*2.6){
      float reach=r/uEye.z,turn=atan(to.y,to.x),wind=log(r+16.)*2.3-uTime*.55,wander=midUp*.55+smallUp*.3;
      float phase=(turn*2.+wind*2.)/6.2831853+wander*.11,arm=fract(phase),lesser=mod(floor(phase),2.),thread=fract((turn*7.+wind*5.)/6.2831853+wander*.22);
      float ring=smoothstep(2.5,1.4,reach)*smoothstep(.12,.32,reach)*uEye.w,swellUp=.5+.5*sin(turn*3.+wind*.7+r*.03);
      vec4 torn=texelFetch(uLace,ivec2(floor(vec2((turn+wind)*20.3718,reach*52.+lesser*31.)))&127,0);
      float along=reach*9.+lesser*2.4-uTime*.1,thick=.5+.3*sin(along)+.2*sin(along*2.7+1.3),width=(.014+.15*thick*thick+.02/reach)*mix(1.,.6,lesser);
      float edge=(1.-smoothstep(0.,width,abs(arm-.5+(torn.b-.5)*.05)))*smoothstep(.16,.34,thick+(torn.b-.5)*.3)*(.62+torn.r);
      float hair=(1.-smoothstep(0.,.10,abs(thread-.5)))*step(.42,torn.g),wash_=smoothstep(.5,.62,arm)*smoothstep(1.,.62,arm)*smoothstep(.2,.5,thick);
      slope+=vec2(-to.y,to.x)/max(r,8.)*(smoothstep(0.,.5,arm)-smoothstep(.5,.62,arm)*1.2-.3)*ring*1.7;
      lumen=ring*max(edge*(1.1-reach*.24),max(hair*step(.4,swellUp)*(.5-reach*.12),wash_*(.62-reach*.16)*(.4+lace.g*.9)));
      air=max(air,ring*edge*.5);
      depth=mix(depth,1.+.5*smoothstep(1.1,.05,reach),smoothstep(2.4,1.2,reach)*uEye.w);
    }
  }
  depth+=midUp*uDepthNoise*(1.-depth);
  int marked=marks(ground.b);
  float shoal=vWide.y,back=0.,front=0.,gild=0.;
  vec2 crest=vec2(.5,0.);
  if(uRoll.z>0.){
    crest=train(world,texelFetch(uTerrain,here,0).r);
    float d=crest.x+midUp*.07+smallUp*.03;
    back=crest.y*uRoll.z*(d<0.?smoothstep(-.44,-.05,d):1.-smoothstep(0.,.05,d));
    front=crest.y*uRoll.z*smoothstep(-.01,.05,d)*(1.-smoothstep(.09,.36,d));
  }
  if(uPath.w>0.&&(uRoll.z>0.||uMount.y>0.)){
    vec2 to=(vec2(here)-uPath.xy)/uPath.z;
    gild=uPath.w*clamp(1.08-length(vec2(to.x*1.05+to.y*.2,to.y*.72-to.x*.2)),0.,1.)*(.55+(uMount.y>0.?peak*.6:back)*.8);
  }
  float flat_=smoothstep(.12,.42,depth);
  float level=mix(uLevel.x,uLevel.y,clamp(depth,0.,1.)-shoal*uStroke.z*flat_-uStroke.w*flat_)-max(0.,depth-1.)*5.;
  level+=(midUp*.8+smallUp*.4)*(1.-smoothstep(.75,1.,depth)*.5);
  vec4 c1=texelFetch(uWaves,ivec3((cell+uMid[4]+ride)&255,4),0),c2=texelFetch(uWaves,ivec3((cell+uMid[5]+ride/2)&255,5),0);
  float open=smoothstep(.2,.55,depth)*calm,ruffle=.5+gust*.34;
  int mark=stroke(c1,(uStroke.x+ruffle*.55+gild*.7)*mix(.35,1.,open)-slick*2.);
  int roll=stroke(c2,(uStroke.y+ruffle*.5+gild*.6)*open);
  if(roll!=0) mark=roll;
  if(depth<.16) mark=0;
  bool dash=mark>0;
  float surge=dot(push,uSun)*(1.+smallUp*.5);
  if(surge>.3) mark=max(mark,surge>.75?2:1); else if(surge<-.3&&mark<1) mark=-1;
  float lit=dot(slope,uSun);
  level+=lit*mix(.5,1.,flat_)+big.x*uStrength.x*.18+air*.45*step(lace.b,air*1.3)+(back*1.25-front*1.15)*mix(.45,1.,flat_)+gild*1.1;

  float lip=0.;
  if(uMount.y>0.){
    float far=wave.x/uMount.x,fibre=texelFetch(uLace,ivec2(floor(vec2(wave.z*1.3+midUp*3.,far*.22)))&127,0).g,steep=wave.y*uMount.y;
    level+=peak*1.5-.75*uMount.y;
    if(wave.x>0.){
      float reach=30.*wave.y;
      level-=smoothstep(reach*1.5,reach*.35,far)*steep*2.1;
      lip=smoothstep(.34,.8,wave.y)*smoothstep(4.+reach*.42*(.35+fibre),2.,far);
      if(far<reach&&fibre>.8) level+=1.;
    } else level+=(fibre-.45)*steep*smoothstep(90.,8.,-far)*1.1;
  }

  float cover=vWide.z;
  float gloom=step(uCloud.y,cover+midUp*.16+smallUp*.08);
  level-=gloom*uCloud.z;

  float net=texelFetch(uLace,(cell+wobble-ivec2(uTime*2.,0.))&127,0).a;
  bool caust=net>.2&&(uRoll.z<=0.||back>.34+.3*lace.b)&&depth>.035&&depth<uCaustic.x+gust*.03&&mark<=0;
  if(caust) mark=1;

  vec2 fall=vec2(texelFetch(uLight,(here>>1)+ivec2(1,0),0).g-texelFetch(uLight,(here>>1)-ivec2(1,0),0).g,
    texelFetch(uLight,(here>>1)+ivec2(0,1),0).g-texelFetch(uLight,(here>>1)-ivec2(0,1),0).g);
  float bright=max(light.r,max(light.g,light.b));
  float band=floor(min(1.,bright*max(0.,1.+midUp*1.5+smallUp*1.3+(dither-.5)*.45))*4.+.35)/4.;

  ivec2 wob=ivec2(round(clamp((mid+small+big.yz*.4)*1.7,-2.,2.)));
  float shadow=texelFetch(uMask,clamp(here+wob,ivec2(0),textureSize(uMask,0)-1),0).r;
  float dark=max(step(.5,shadow),float(marked>>7));
  float darkness=dark*1.35*(1.-band*.7);

  level=floor(level-darkness+band*2.2)+float(mark);
  vec3 color=ramp(level);
  if(lip>.3) color=ramp(max(level,lip>.8?uSteps-2.:lip>.55?uSteps-3.:uSteps-4.));
  vec4 bed=texelFetch(uBed,clamp(here+wobble,ivec2(0),textureSize(uBed,0)-1),0);
  if(bed.a>.5&&mark<=0) color=bed.rgb*mix(vec3(1.),uShade,max(dark*.9,gloom*.6))*(1.+band*.5)*mix(uCool,vec3(1.),smoothstep(.1,.6,bed.g))*(1.+floor((back-front)*3.+.5)*.09);
  if(uDawn.a>0.&&dark<.5) color=mix(color,uDawn.rgb,floor((back*.8+gild)*4.+midUp*.5)*.25*uDawn.a);
  vec4 drowned=texelFetch(uUnder,clamp(here+bend,ivec2(0),textureSize(uUnder,0)-1),0);
  if(drowned.a>0.){
    float see=floor(drowned.a*4.+dither*.6)/4.;
    color=mix(color,mix(drowned.rgb/drowned.a,uRamp[int(clamp(uLevel.y+1.,0.,uSteps-1.))],.42)*(1.-dark*.3),see*.86);
  }
  if(band>0.){
    vec3 hue=light/max(bright,.001);
    color=mix(color,hue,band*.1);
    if(band>.3&&dot(mid*1.1+small*2.2,normalize(fall+vec2(1e-5)))>1.12-band*.55) color=mix(color,ramp(level+(band>.7?2.:1.))*mix(vec3(1.),hue,.45),.45+.4*uLustre);
  }

  float surf=0.,bare=0.;
  if(uRoll.w>0.&&shore>0.&&shore<14.){
    float clock=fract(crest.x+.5+midUp*.03),up=clock<.5?smoothstep(.36,.5,clock):1.-smoothstep(.5,1.,clock);
    if((marks(texelFetch(uTerrain,here,0).b)&64)>0){
      float edge=mix(6.6,.4,up*(.55+.45*crest.y))+midUp*1.1+smallUp*.8;
      if(shore<edge&&texelFetch(uBed,here,0).a>.5) bare=1.;
      else if(shore<edge+1.2) surf=.5+.6*up;
      else surf=(.2+.75*up)*smoothstep(5.5,0.,shore-edge);
    } else {
      vec2 away=vec2(shoreAt(here+ivec2(3,0))-shoreAt(here-ivec2(3,0)),shoreAt(here+ivec2(0,3))-shoreAt(here-ivec2(0,3)))/6.;
      float bare_=clamp(.2-dot(away,uWind),0.,1.),reach=bare_*(.5+uShore.z*up)*(.35+lace.b)+smallUp*.6;
      if(shore<reach+.5) surf=1.-shore*.05;
      else if(shore<reach*2.+1.) surf=bare_*(.2+.4*up);
    }
  } else if(uRoll.w<=0.&&shore<uShore.y&&shore>0.){
    vec2 away=vec2(shoreAt(here+ivec2(3,0))-shoreAt(here-ivec2(3,0)),shoreAt(here+ivec2(0,3))-shoreAt(here-ivec2(0,3)))/6.;
    float exposed=clamp(.52-dot(away,uWind)*.55,.1,1.)*uShore.x;
    float breath=.5+.5*sin(uTime*.9+world.x*.05+world.y*.03+midUp*.9);
    if(uRoll.z>0.) breath=mix(breath,clamp(back*1.3,0.,1.),.7*min(1.,uRoll.z));
    float reach=.6+uShore.z*exposed*(.35+.65*breath)+smallUp*1.2;
    float second=reach+(uShore.w*exposed)*(1.35-breath*.7)+midUp*1.5;
    if(shore<reach+.6) surf=1.05-shore*.05;
    else if(shore<second) surf=.16+.42*exposed*(1.-(shore-reach)/(second-reach));
    if(abs(shore-second)<.5+.5*exposed) surf=max(surf,.3+.38*exposed);
    if(shore<reach+2.) level+=1.;
  }

  float touch=mask.g;
  float lapHull=0.;
  if(touch>.1&&surface.a<.5){
    float swing=smallUp*1.1+midUp*.9+big.x*.25;
    lapHull=clamp((touch-.62+swing*.9)*2.6,0.,1.)*uWash;
  }
  float density=clamp(max(froth.r,surf)+lapHull*(.55+froth.r),0.,1.15);
  density*=1.+smallUp*.5+midUp*.95*(1.-lapHull)*step(surf,froth.r);
  vec2 along=vec2(dot(world,vec2(-uWind.y,uWind.x)),dot(world,uWind)*uStreak);
  float fine=texelFetch(uLace,(cell*ivec2(4,3)/4+uMid[2]/3)&127,0).g,streak=texelFetch(uLace,ivec2(floor(along))&127,0).g;
  float churn=froth.r>surf?mix(fine*.75+lace.r*.25,streak*.8+lace.r*.2,uStreak<1.?1.-smoothstep(.6,1.1,froth.r)*.6:0.):uStreak<1.?streak*.5+lace.b*.35+fine*.15:lace.r*.6+fine*.4;
  float foam=0.;
  if(density>churn*.9+.1) foam=1.;
  if(density>churn*1.05+.32) foam=2.;
  float keep=surface.a;
  if(surface.a>.5&&mask.b>.4){
    float flood=midUp*.9+big.x*.55+smallUp*.8+(mask.b-.75)*.8+(mask.a-.5)*1.4;
    float torn=mask.b<.5?fine*.34:0.;
    if(flood>.52+torn){ keep=0.; foam=max(foam,flood>.62+torn*1.7?2.:1.); }
  }
  vec3 result=color;
  if(bare>0.){ foam=0.; result=texelFetch(uBed,here,0).rgb*mix(vec3(1.),uShade,dark)*(shore>3.5?.86:1.); if(crest.x<-.02&&shore>2.) result=mix(result,uDawn.rgb,uDawn.a*.5+.06); }
  else if(foam>0.){
    float fresh=density-churn;
    float mass=smoothstep(.62,.95,froth.r);
    int step_=foam>1.?(fresh>.42+mass*(.16+.3*lace.b)&&lit>-.5?2:mass>.4&&fresh<.34+.2*lace.r?0:1):(fresh>.2?1:0);
    vec3 tone=uFoamColor[max(0,step_-int(gloom))];
    tone=mix(tone,tone*uShade,dark*(1.-band*.6));
    if(gloom>.5&&step_==0) tone=mix(tone,color,.45);
    result=mix(tone,min(tone+light*.3,1.),band);
  } else if(gild>.16&&dash&&depth>.16&&dark<.5&&(roll!=0?c2.g:c1.g)<gild*1.5){
    result=mark==2&&gild>.3?uGild[1]:mix(color,uGild[0],gild>.42?.9:.6);
  }
  if(slick>.12&&foam<1.){
    float film=floor((slick+midUp*.35)*4.);
    result=mix(result,uRamp[0]*.75,min(.75,film*.26));
    if(fract(slick*5.+midUp*1.2+lace.b*.4)>.86&&slick<.7) result=mix(result,vec3(.55,.42,.6),.35);
  }
  if(uBloom.x>0.){
    float live=froth.r*.9+(air*.6+min(.5,abs(raised)*1.4))*(.25+lace.b*1.1)+max(0.,surf)*.5;
    live+=smoothstep(uBloom.y,uBloom.y+.35,midUp+smallUp*.6+gust*.12)*.55*uBloom.z;
    live*=uBloom.x;
    live=max(live,lumen*(.75+lace.b*.55));
    if(live>churn*.85+.12) result=mix(result,uBloomColor[live>churn*.7+.52?1:0],foam>1.?.35:.85);
  }
  float sheet=1.;
  if(uRain.z>0.) sheet=.12+.88*smoothstep(-.1,.75,sin(world.x*.0034+world.y*.0088-uTime*uRain.z+.9*sin(world.x*.011+world.y*.002)));
  if(uRain.x>0.){
    float squall=vWide.w;
    float wet=clamp(.34+squall*.3,.04,1.)*uRain.x*sheet;
    if(drop(world,9.,3.1,wet)||drop(world*mat2(.8,.6,-.6,.8),15.,7.7,wet*1.3)) result=ramp(level+2.);
  }

  if(keep>.5){
    vec3 lamp=floor(light*6.+dither*.45+.2)/6.;
    float under_=texelFetch(uMask,here,0).r;
    bool hull=mask.g>.99;
    vec3 day=(hull?uHull:uAmbient*(1.-gloom*uCloud.z*.13)*mix(uCool,vec3(1.),smoothstep(.12,.62,dot(surface.rgb/surface.a,vec3(.3,.6,.1)))))*mix(vec3(1.),uShade,step(.5,under_)*(hull?.45:.8));
    vec3 paint=surface.rgb/surface.a,near=min(lamp,.4),over=lamp-near;
    vec3 lit=paint*(day+near*1.1)+near*surface.rgb*surface.rgb*.3,more=1.+over*(1.1+paint*.3)/(day+near*1.1);
    result=min(lit*more/(1.+lit*(more-1.)),1.);
  }
  if(uRain.w>0.){
    float lane=float(here.x)-floor(float(here.y)*.22),own=hash(vec2(lane,3.)),long_=70.+own*90.;
    float at=mod(float(here.y)-floor(uTime*(430.+own*190.))+own*700.,long_);
    if(at<6.+own*9.&&hash(vec2(lane,floor((float(here.y)-uTime*(430.+own*190.)+own*700.)/long_)))<sheet*uRain.w)
      result+=(uRamp[int(uSteps)-2]*.16+light*.42)*(at>4.?1.:.55);
  }
  oColor=vec4(min(result,1.),1.);
}`;

export const DRAWN_FRAGMENT = BAYER + TORUS + `
uniform float uTime;
uniform sampler2D uTerrain;
uniform sampler2D uUnder;
uniform sampler2D uSurface;
uniform sampler2D uMask;
uniform sampler2D uLight;
uniform sampler2D uRipple;
uniform sampler2D uFoam;
uniform sampler2D uLace;
uniform sampler2D uBed;
uniform sampler2D uMarks;
uniform sampler2D uFroth;
uniform sampler2D uLeaf;
uniform vec2 uBase;
uniform vec2 uSun;
uniform vec3 uRamp[24];
uniform float uSteps;
uniform vec3 uFoamColor[3];
uniform vec3 uAmbient;
uniform vec3 uHull;
uniform vec3 uShade;
uniform float uWash;
uniform vec3 uCool;
uniform vec4 uPath;
uniform vec4 uLane;
uniform vec3 uWarm[3];
uniform float uSurf[12];
uniform vec4 uWater;
uniform vec3 uSheen[3];
uniform vec3 uLamp[3];
uniform vec3 uLump[4];
uniform vec4 uMount;
uniform vec2 uMountDir;
const float REACH[12]=float[12](1.2,1.4,1.8,3.2,4.6,5.4,5.6,5.4,5.,4.4,3.4,2.2);
const float THICK[12]=float[12](.28,.34,.42,.7,.8,.74,.6,.5,.42,.34,.26,.2);
const float DRAIN[12]=float[12](.16,0.,0.,0.,0.,0.,0.,.56,.5,.42,.34,.24);
const float BREAK[12]=float[12](1.,2.2,3.2,4.,4.8,5.4,5.9,6.6,7.6,8.8,10.,11.);
const float DRY[12]=float[12](0.,0.,0.,0.,0.,0.,0.,.45,.45,.62,.62,.62);
out vec4 oColor;

float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec4 roller(vec2 p){
  float v=dot(p,uMountDir),u=dot(p,vec2(-uMountDir.y,uMountDir.x));
  float s=v*uMount.x-uMount.z+.15*sin(u*.0148+v*.0021)+.06*sin(u*.037-v*.006+2.);
  float k=floor(s+.68);
  float own=sin(k*1.9);
  float tall=clamp(.63+.2*sin(k*3.3+.5)+.42*sin(u*(.0150+.0062*own)+k*2.4)+(.2+.12*sin(k*2.7))*sin(u*(.041-.012*own)+k*4.7),0.,1.15);
  return vec4(s-k-(tall-.5)*.1-.035*sin(u*.021+k*3.1),tall,u,k);
}
float height(ivec2 p){ vec4 t=texelFetch(uRipple,torus(p+ivec2(uLeft,uTop)),0); return (t.x*65280.+t.y*255.)/65535.*2.-1.; }
vec3 ramp(int level){ return uRamp[clamp(level,0,int(uSteps)-1)]; }
void main(){
  ivec2 here=ivec2(gl_FragCoord.xy),last=textureSize(uTerrain,0)-1;
  vec2 world=uBase+vec2(here);
  ivec2 cell=ivec2(floor(world));
  vec4 surface=texelFetch(uSurface,here,0);
  vec4 mask=texelFetch(uMask,here,0);
  vec3 lamp=texelFetch(uLight,here>>1,0).rgb;
  float dither=bayer(here),beat=floor(uTime*8.);
  vec4 lace=texelFetch(uLace,cell&127,0);

  float left=height(here-ivec2(1,0)),right=height(here+ivec2(1,0)),above=height(here-ivec2(0,1)),below=height(here+ivec2(0,1));
  vec2 push=vec2(right-left,below-above)*3.2;
  ivec2 bend=ivec2(round(clamp(push*1.05,-2.,2.)));
  vec4 froth=texelFetch(uFoam,torus(here+ivec2(uLeft,uTop)),0);
  float slick=froth.b;

  vec4 ground=texelFetch(uTerrain,clamp(here+bend,ivec2(0),last),0),own=texelFetch(uTerrain,here,0);
  bool port=uWater.x>0.;
  int chart=255-int(ground.r*255.+.5),rung=port?int(uWater.x)+min(chart>>4,4):chart>>3,marked=port?0:255-int(own.b*255.+.5);
  float shore=own.g*48.;
  bool land=chart==255,rolling=uMount.y>0.;
  vec4 wave=vec4(1.,0.,0.,0.);
  ivec2 seen=here;
  if(rolling){
    wave=roller(world);
    float high=wave.y*(wave.x>0.?1.-smoothstep(0.,.2,wave.x):pow(1.-smoothstep(0.,.66,-wave.x),1.6))*uMount.y;
    seen=clamp(here+ivec2(0,int(floor(high*3.4+.5))),ivec2(0),last);
  }
  vec4 blade=texelFetch(uLeaf,seen,0);
  int word=int(blade.r*255.+.5),part=word>>6,rank=word>>3&7;
  ivec2 heart=ivec2(int(blade.g*255.+.5)>>3,int(blade.b*255.+.5)>>4)-ivec2(16,8);
  bool deep=!land&&(port||rung<9);
  ivec2 lean=ivec2(round(vec2(heart)*(.4+float(rank)*.1)));
  vec3 light=texelFetch(uLight,clamp(here+lean,ivec2(0),last)>>1,0).rgb;
  if(deep){
    int far=255-int(texelFetch(uTerrain,clamp(here+bend+lean,ivec2(0),last),0).r*255.+.5);
    if(port){ if(far!=255) rung=int(uWater.x)+min(far>>4,4); } else if(far>>3<9) rung=far>>3;
  }
  if(rolling&&!land){
    vec4 w=roller(world+vec2(lean));
    float a=min(w.y*uMount.y,1.3),far=w.x/uMount.x,face=9.+40.*a,tone;
    if(w.x>0.){
      float u=far/face;
      tone=max(.2+1.7*smoothstep(0.,1.,(far-.9*face)/50.),u<1.?(1.3+4.6*a)*pow(clamp(1.-u*2.1,0.,1.),.8)+.45*sin(u*3.1416):0.);
    } else tone=mix(.2,1.3+(1.+1.9*a)*exp(far/(12.+26.*a)),smoothstep(0.,1.,((1.+w.x)/uMount.x-.9*face)/(34.+26.*a)));
    tone+=.42*sin(w.z*.031+w.x*4.+w.w*2.)+.33*sin(w.z*.013-w.x*7.+w.w*4.1);
    rung=clamp(int(floor(tone*2.+.5))+1,0,13);
  }
  float film=port?texelFetch(uFoam,torus(here+lean+ivec2(uLeft,uTop)),0).b+float(rank%3-1)*.06:0.;
  bool oiled=film>.1;
  vec4 drawn=texelFetch(uMarks,seen,0),whole=part!=1?texelFetch(uMarks,clamp(seen+heart,ivec2(0),last),0):drawn;
  int code=int(drawn.r*10.2+.5),column=port?int(whole.b*3.19+.5):0;
  if(part!=1&&(code<4||code>6)&&code!=9){
    int told=int(whole.r*10.2+.5);
    if((told<4||told>6)&&told!=9) code=told;
  }
  bool pressed=code==8,squall=false;
  if(port&&uWater.w>0.){
    vec2 q=world+vec2(lean);
    float wet=max(sin(dot(q,vec2(.0116,.0069))-uTime*.46+1.2*sin(dot(q,vec2(-.0041,.0093))+uTime*.07)),.92*sin(dot(q,vec2(-.0087,.0102))-uTime*.33+2.1+1.1*sin(dot(q,vec2(.0052,.0031)))))-1.25+uWater.w;
    squall=wet>0.;
  }
  int lift=code==1||pressed?-2:code==7?-1:code==9?-2:code==2?3:code==3?5:code==10?-4:0;
  bool net=!port&&code==0&&drawn.g>.25&&(chart>>2&1)==1&&!land;
  int ring=squall?int(drawn.g*4.+.5)*3/2:0,second=0;
  if(code==9&&part==1){
    int twin=int(texelFetch(uLeaf,clamp(here+ivec2(8,0),ivec2(0),last),0).r*255.+.5)>>6;
    second=twin==0?-1:twin>1?1:0;
  }
  if(squall) lift+=1;
  float surge=dot(push,uSun);
  if(pressed) surge=0.; else if(surge>.3) lift=max(lift,surge>.75?4:2); else if(surge<-.3&&lift<1) lift=-2;
  bool knot=drawn.g>.75;
  if(net&&lift<=0) lift=knot?2:1;

  ivec2 sway=ivec2(round(sin(world.y*.13+beat*.125)),round(sin(world.x*.11+beat*.1)));
  vec4 bed=texelFetch(uBed,clamp(here+sway,ivec2(0),last),0);
  int ruffle=(bed.a>.5||land||net||pressed||oiled||!(deep||rank%3==0)?0:part==0?-1:part>1?(squall?0:1):second)*int(uWater.y);
  float bright=max(light.r,max(light.g,light.b));
  float band=floor(min(1.,bright)*4.+.35)/4.;
  float dark=max(step(.5,mask.r),float(marked>>7));
  float heavy=mask.r>.5?clamp((.9-mask.r)/.3,0.,1.):0.;
  float glow=port&&band<.5?0.:band;
  int level=rung+lift+ruffle+ring+2*int(floor(glow*2.2-dark*1.35*(1.-glow*.7*(1.-heavy))+.5))-int(floor(heavy*3.+.5));
  vec3 color=ramp(level);
  if(code>3&&code<7) color=mix(uFoamColor[code-4],uFoamColor[code-4]*uShade,dark*(.5+.4*heavy)*(1.-band*.6*(1.-heavy)));

  vec2 to=(vec2(here)-uPath.xy)/uPath.z;
  float gild=uPath.w*clamp(1.08-(uLane.w>0.?abs(float(here.x)-uLane.x-(float(here.y)-uLane.y)*uLane.z)/uLane.w:length(vec2(to.x*1.05+to.y*.2,to.y*.72-to.x*.2))),0.,1.);
  bool road=false;
  if(dark<.5&&gild>.3&&code==3) color=uWarm[gild>.55?2:1];
  else if(dark<.5&&code==0&&part==3&&!land&&(rolling?rung>9:deep||(rank&1)==1)&&gild>.1+float(rank)*.075){ color=uWarm[gild<.3?0:gild<.5?1:2]; road=true; }
  else if(dark<.5&&net&&knot&&gild>.5) color=uWarm[2];
  if(port&&!land){
    if(oiled) color=film>.42?ramp(level-2):uSheen[film>.3?0:film>.19?1:2];
    else if(dark<.5&&column>0&&(part==3||(part==2&&column>1))) color=uLamp[part==3?column-1:column-2];
  }

  if(bed.a>.5&&lift<=0&&!road&&code<4) color=bed.rgb*mix(vec3(1.),uShade,dark*.9)*(1.+band*.5)*mix(uCool,vec3(1.),smoothstep(.1,.6,bed.g));
  else if(bed.a>.5&&net) color=ramp(15);
  vec4 drowned=texelFetch(uUnder,clamp(here+bend,ivec2(0),last),0);
  if(drowned.a>0.){
    float see=floor(drowned.a*4.+dither*.6)/4.;
    color=mix(color,mix(drowned.rgb/drowned.a,uRamp[7],.42)*(1.-dark*.3)*mix(vec3(1.),uShade,heavy*.85),see*.86);
  }
  if(glow>0.) color=mix(color,light/max(bright,.001),glow*.1);

  float need=texelFetch(uFroth,seen,0).r,along=(world.x*.6-world.y)/9.;
  int surf=0,strike=marked>>3&7;
  bool bare=false;
  if((marked&64)>0&&shore>0.&&shore<12.){
    int at=int(mod(floor(uTime*6.+along),12.));
    float front=uSurf[at];
    bool coming=at<8,holes=need<.4;
    if(abs(shore-front)<.9) surf=coming?3:holes?2:0;
    else if(coming&&shore>front&&shore<front+2.6&&holes) surf=1;
    else if(coming&&at>4&&shore<front&&shore>.5&&need<.2) surf=1;
    bare=!coming&&shore<front&&texelFetch(uBed,here,0).a>.5;
  }
  float collar=0.;
  if(strike>0&&shore>0.&&shore<8.){
    int at=int(mod(floor(uTime*5.+along*.6),12.));
    float hard=float(strike)/7.;
    float ring=3.2+hard*2.6+float((at+5)%12)*.34;
    collar=max(THICK[at]*(.6+hard*.5)*clamp((REACH[at]*(.45+hard*.75)-shore)*.5+.5,0.,1.),shore<1.9?.44+hard*.34:abs(shore-ring)<1.3?DRAIN[at]*(.5+hard*.6):0.);
  }

  int reef=marked&7,line=0;
  if(reef>0&&shore>0.){
    int at=int(mod(floor(uTime*5.+(world.x*.6-world.y)/22.),12.));
    float full=float(reef)/7.,hard=.7+full*.5,front=BREAK[at]*hard,rough=(need-.5)*1.6;
    if(at<2){ if(abs(shore-front+rough*.5)<.8&&need<.26+full*.4) line=-1; }
    else if(at<7){ if(lace.b>.56-full*.36&&shore>front-(at>2&&at<6?2.8:1.)*full-lace.g*(.8+full*3.)+rough&&shore<front+rough*.6) line=at==4&&abs(shore-front+1.4)<1.1&&need<.66?3:(at==2||at==6)&&need>.6?1:2; }
    else if(shore>BREAK[at-3]*hard-1.+rough&&shore<front&&need>DRY[at]+.3-full*.3&&lace.g>float(at-7)*.17) line=1;
  }
  if(uWater.z>0.&&!land&&shore>0.&&shore<1.6&&need<.4+uWater.z*.2) line=-2;

  float lapHull=0.,wash=texelFetch(uLace,(cell+ivec2(beat*3.,beat*2.))&127,0).b-.5;
  if(mask.g>.1&&surface.a<.5) lapHull=clamp((mask.g-.62+wash*.5)*2.6,0.,1.)*uWash;
  float density=max(clamp(froth.r-(rolling?.08:0.)+lapHull*(.55+froth.r),0.,1.15),collar);
  float fine=texelFetch(uLace,(cell*ivec2(4,3)/4+ivec2(beat*.5,beat*.25))&127,0).g;
  if(port) need=clamp(need+(texelFetch(uLace,ivec2(floor(vec2(world.x*.3+world.y*.04,world.y*.09)))&127,0).g-.45)*.9*smoothstep(.3,.6,froth.r),.04,1.2);
  float foam=density>need?density-need>.3?2.:1.:0.;
  float keep=surface.a;
  if(surface.a>.5&&mask.b>.4){
    float flood=wash*2.2+(mask.b-.75)*.8+(mask.a-.5)*1.4;
    float torn=mask.b<.5?fine*.34:0.;
    if(flood>.52+torn){ keep=0.; foam=max(foam,flood>.62+torn*1.7?2.:1.); }
  }
  int lump=-1,fleck=-1;
  if(rolling&&!land){
    float a=min(wave.y*uMount.y,1.3),over=a+.16*sin(wave.z*.043+wave.w*2.+uTime*.55)+.1*sin(wave.z*.0113-uTime*.31)-uMount.w;
    int row=int(floor(wave.x/uMount.x/uMountDir.y+.5));
    if(row<=0&&row>-int(a*2.6)&&a>.36&&(a>=.56||mod(wave.z+wave.w*3.,13.)<8.)) color=ramp(a>.6&&row>-2?15:a>.45?13:11);
    if(over>0.){
      float spill=.2+.9*texelFetch(uLace,ivec2(int(floor(wave.z/13.))&127,int(wave.w)*7&127),0).g,stretch=clamp(.2+1.2*sin(wave.z*.021+wave.w*5.1+uTime*.17),0.,1.),fall=(9.+40.*a)*min(over,.6)*1.7*spill*stretch,reach=float(row+2)/(fall+2.);
      if(row>=-7&&reach<1.&&fall>1.5){
        vec4 heap=texelFetch(uFroth,ivec2((here.x+int(wave.w)*23+6400)%64+64,(here.y+int(wave.w)*37-int(mod(uMount.z/(uMount.x*uMountDir.y)+uTime*7.,64.))+6400)%64+64),0);
        int lit=int(heap.g*4.2+.5);
        float under=reach+(heap.b-.5)*.36;
        if(lit>0&&heap.b>max((reach-.5)*2.,float(-row-1)/6.)) lump=min(max(0,lit-1-int(under>.3)-int(under>.68)),here.y+int(heap.b*24.)>270?2:3);
      }
      if(row>0&&lump<0){
        float lane=float(here.x)-floor(float(here.y)*.46),own=hash(vec2(lane,7.)),tall=22.+own*30.,flight=float(here.y)-floor(uTime*(120.+own*80.))+own*300.;
        if(mod(flight,tall)<1.+own*3.&&hash(vec2(lane,floor(flight/tall)))<exp(-float(row)/(26.*a))*.55) fleck=row<14?3:row<30?2:1;
      }
    }
  }
  vec3 result=color;
  if(lump>=0) result=mix(uLump[lump],uLump[lump]*uShade,dark*.4);
  else if(fleck>=0&&foam<2.) result=uLump[fleck];
  else if(line>0) result=mix(uFoamColor[line-1],uFoamColor[line-1]*uShade,dark*.5);
  else if(line<0&&foam<1.) result=ramp(level+(line==-1?3:-2));
  else if(foam>0.){
    int at=port?density>.86&&need<.2?2:density-need>.3?1:0:rolling?density-need>.6?2:density-need>.25?1:0:density-need>.5?2:density-need>.16?1:0;
    vec3 shade=mix(uFoamColor[at],uFoamColor[at]*uShade,dark*(.5+.4*heavy)*(1.-band*.6*(1.-heavy)));
    result=mix(shade,min(shade+light*.3,1.),band);
  } else if(surf>0) result=mix(uFoamColor[surf-1],uFoamColor[surf-1]*uShade,dark);
  else if(bare) result=texelFetch(uBed,here,0).rgb*mix(vec3(1.),uShade,dark)*.86;
  if(!port&&slick>.12&&foam<1.){
    float film=floor(slick*4.);
    result=mix(result,uRamp[1]*.75,min(.75,film*.26));
    if(fract(slick*5.+lace.b*.4)>.86&&slick<.7) result=mix(result,vec3(.55,.42,.6),.35);
  }

  if(keep>.5){
    lamp=floor(lamp*6.+dither*.45+.2)/6.;
    bool hull=mask.g>.99;
    vec3 day=(hull?uHull:uAmbient*mix(uCool,vec3(1.),smoothstep(.12,.62,dot(surface.rgb/surface.a,vec3(.3,.6,.1)))))*mix(vec3(1.),uShade,step(.5,mask.r)*(hull?.45:.8));
    vec3 paint=surface.rgb/surface.a,near=min(lamp,.4),over=lamp-near;
    vec3 lit=paint*(day+near*1.1)+near*surface.rgb*surface.rgb*.3,more=1.+over*(1.1+paint*.3)/(day+near*1.1);
    result=min(lit*more/(1.+lit*(more-1.)),1.);
  }
  if(uWater.w>0.){
    float lane=float(here.x)-floor(float(here.y)*.22),own=hash(vec2(lane,3.)),tall=70.+own*90.;
    float fall=float(here.y)-floor(uTime*(430.+own*190.))+own*700.,at=mod(fall,tall);
    if(at<6.+own*9.&&hash(vec2(lane,floor(fall/tall)))<(squall?.9:port?.1:.5)*uWater.w) result+=(uRamp[int(uSteps)-2]*.16+light*.42)*(at>4.?1.:.55);
  }
  oColor=vec4(min(result,1.),1.);
}`;
