import { FULLSCREEN } from '../core/gl.js';
import { Layer, BAYER, LIT, color } from '../core/batch.js';
import { wrap } from '../core/math.js';

const MARGIN = 8;
const MIRROR = 4;
const CLEAR = 4;
const SWAY = 0.02;
const WEST = 184;
const OVER = 96;
const DISC = 16;
const MORNING = 0.6;
const FIELD = 640;
const FOOT = 450;
const DRIFT = 0.006;
const rgb = hex => {
  const c = color(hex);
  return [(c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255];
};
const travelled = ([from, to, over], y) => (y < over ? from * y - ((from - to) * y * y) / (2 * over) : ((from + to) * over) / 2 + to * (y - over));
const TURN = 220;
const FAR = 260;
const far = deep => FAR * Math.max(0, 1 - deep / TURN) ** 3;
const hash = n => {
  const x = Math.sin(n * 127.1 + 31.7) * 43758.5453;
  return x - Math.floor(x);
};

const VEIL =
  BAYER +
  `
uniform float uTime;
uniform sampler2D uVeil;
uniform vec3 uCurtain[7];
uniform int uVeilAt,uFade;
vec4 veil(int x,int up){
  ivec2 n=textureSize(uVeil,0);
  if(up<0||up>=n.y) return vec4(0.);
  int k=int(texelFetch(uVeil,ivec2(((x+uVeilAt)%n.x+n.x)%n.x,n.y-1-up),0).a*8.+.5)-1;
  return k<uFade?vec4(0.):vec4(uCurtain[k-uFade/2],1.);
}`;

const FRAGMENT =
  VEIL +
  `
uniform sampler2D uEarth,uWeather,uMorning,uLight;
uniform int uStage,uSunward;
uniform ivec2 uEarthAt,uWeatherAt;
uniform vec3 uGlobe,uAir[5],uCity[3],uSun[3],uAmbient;
uniform float uAurora,uDawn,uThin,uSkin;
uniform vec3 uDisc;
uniform bool uMirror;
out vec4 oColor;
vec4 tile(sampler2D t,ivec2 p){ ivec2 n=textureSize(t,0); return texelFetch(t,(p%n+n)%n,0); }
vec4 morning(int x,int row){
  ivec2 n=textureSize(uMorning,0)-ivec2(${DISC},0),at=ivec2(x+${WEST},row);
  return uStage<1||at.x<0||at.y<0||at.x>=n.x||at.y>=n.y?vec4(0.):texelFetch(uMorning,at,0);
}
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  if(uMirror){
    p*=${MIRROR};
    int h=int(mod(abs(mod(float(p.x),160.)-80.)*.5-float(p.y)+2000.,104.));
    oColor=vec4(min(veil(p.x,h+${CLEAR}).rgb+veil(p.x+190,h-30).rgb*.6,1.),1.);
    return;
  }
  vec2 from=vec2(p)+.5-uGlobe.xy;
  float away=length(from)-uGlobe.z,sun=clamp(1.-abs(float(p.x)-uDisc.x)/(30.+uDawn*250.),0.,1.)*min(1.,uDawn*2.6);
  vec2 ray=vec2(p)+.5-uDisc.xy;
  float far=length(ray),shine=uDisc.z;
  int along=int(floor(from.x)),over=int(floor(-from.y-sqrt(uGlobe.z*uGlobe.z-from.x*from.x)));
  vec4 drawn=morning(along,${OVER}-1-over);
  ivec2 disc=ivec2(along-uSunward+${DISC / 2},${DISC + 1}-int(floor(-from.y-sqrt(uGlobe.z*uGlobe.z-float(uSunward*uSunward)))));
  if(uStage>0&&away>=0.&&drawn.a<.9&&disc.x>=0&&disc.y>=0&&disc.x<${DISC}&&disc.y<${DISC}){
    vec4 face=texelFetch(uMorning,ivec2(textureSize(uMorning,0).x-${DISC}+disc.x,disc.y),0);
    if(face.a>.5) drawn=face;
  }
  if(drawn.a>.5){
    oColor=vec4(drawn.rgb,1.);
    return;
  }
  if(away>=0.){
    if(uStage>0){
      oColor=veil(along,over-${CLEAR});
      return;
    }
    vec3 air=vec3(0.);
    float cover=0.;
    float thick=uSkin*(1.+sun*.9);
    if(away<1.5*thick){ air=mix(uAir[1],uAir[0],sun>.3?1.:0.); cover=1.; }
    else if(away<3.5*thick){ air=uAir[1]; cover=1.; }
    else if(away<7.*thick){ air=uAir[2]; cover=1.; }
    else if(away<12.*thick){ air=uAir[3]; cover=(away-7.*thick)/(5.*thick)<bayer(p)*1.2?1.:.0; }
    float red=sun*1.5+(bayer(p)-.5)*.35-away/(26.*thick);
    if(cover>.5&&away>=3.5*thick&&red>.3) air=uSun[red>.95?2:red>.62?1:0];
    if(cover<.5&&away<17.*thick&&away>7.){ air=uAir[4]; cover=1.-(away-11.*thick)/(6.*thick)>bayer(p)?1.:cover; }
    vec4 space=cover>.5?vec4(air,1.):veil(along,over-${CLEAR});
    if(shine>0.){
      float halo=max(0.,1.-far/(24.+shine*44.))*shine;
      halo+=max(0.,1.-abs(ray.y)*.7-abs(ray.x)/(30.+shine*120.))*shine*.8+max(0.,1.-abs(ray.x)*.8-abs(ray.y)/(12.+shine*44.))*shine*.5;
      int warm=int(floor(halo*3.7+bayer(p)*.8));
      if(warm>0) space=vec4(mix(space.rgb,uSun[min(warm,3)-1],warm>2?.9:warm>1?.55:.4),max(space.a,warm>2?1.:warm>1?.7:.45));
      if(far<4.5+shine*5.) space=vec4(1.,.98,.9,1.);
    }
    oColor=space;
    return;
  }
  float below=from.y+uGlobe.z,sag=uGlobe.z-sqrt(uGlobe.z*uGlobe.z-from.x*from.x),deep=below-sag,turn=0.;
  for(int i=0;i<4;i++){ turn=clamp(1.-deep/${TURN}.,0.,1.); deep=max(0.,below-sag*turn*turn); }
  ivec2 at=ivec2(floor(vec2(from.x*(1.+turn*turn*.4),deep-${FAR}.*turn*turn*turn)));
  vec4 land=tile(uEarth,at+uEarthAt),sky=tile(uWeather,at+uWeatherAt);
  vec3 col=land.rgb;
  float lamp=land.a;
  bool cloudy=sky.a>uThin;
  if(cloudy) col=sky.rgb;
  else if(tile(uWeather,at+uWeatherAt-ivec2(2,3)).a>uThin||tile(uWeather,at+uWeatherAt-ivec2(9,12)).a>max(uThin,.82)) col*=.5;
  if(lamp>.12){
    int k=lamp>.8?2:lamp>.45?1:0;
    float blink=fract(sin(float(at.x*7+at.y*13+uEarthAt.y*13))*917.)+floor(uTime*3.)*.37;
    if(cloudy) col+=uCity[0]*.16*float(k);
    else col=uCity[deep<90.&&fract(blink)<.3?max(0,k-1):k];
  }
  float dawn=sun*exp(-deep/(12.+uDawn*30.))*1.5+(cloudy?sky.a-.4:0.)*sun*exp(-deep/(24.+uDawn*110.))*1.5;
  int lit=uStage>0?0:int(floor(dawn*3.4+bayer(p)*.7));
  if(lit>0) col=mix(col,uSun[min(lit,3)-1],cloudy?.75:.5);
  float green=floor(exp(-deep/62.)*uAurora*3.4-.3+bayer(p)*.9)/3.;
  col=mix(col,(col+vec3(.0,.02,.01))*vec3(.62,1.42,1.12),green*.8*(1.-sun*.6));
  float haze=uStage>0?0.:floor(exp(-deep/24.)*4.+bayer(p)*.8)/4.;
  col=mix(col,uAir[2],haze*.62);
  vec3 blast=texelFetch(uLight,p>>1,0).rgb;
  col=col*uAmbient+col*floor(blast*4.+bayer(p)*.4)/4.*1.2;
  oColor=vec4(min(col,1.),1.);
}`;

export class Orbit {
  constructor(tiles, wreckage, options) {
    this.now = { top: 0, radius: 390, air: 1, thin: 0, aurora: 1, dawn: 0, litter: 1 };
    Object.assign(this, { tiles, wreckage, options });
    this.stars = new Layer(400);
    this.debris = new Layer(64);
    for (const layer of (this.layers = [this.stars, this.debris])) layer.shiftX = layer.shiftY = MARGIN;
    this.points = Array.from({ length: 230 }, (_, i) => ({
      turn: hash(i) * 1.3 - 0.65,
      far: 3 + hash(i + 400) * 330,
      size: hash(i + 800),
      tint: options.stars[Math.floor(hash(i + 90) ** 2 * options.stars.length)],
    }));
    this.points.forEach(p => {
      p.tint = color(p.tint);
    });
    this.litter = wreckage.flatMap((set, depth) =>
      Array.from({ length: set.count }, (_, i) => ({
        ...set,
        depth,
        rank: i / set.count,
        x: hash(i * 3 + depth * 40) * 310 - 20,
        y: ((i + hash(i * 5 + depth * 70) * 0.6) * FIELD) / set.count,
        spin: (hash(i * 7 + depth) - 0.5) * set.spin,
        drift: (hash(i * 11 + depth) - 0.5) * set.pace * 14,
        turn: hash(i + depth * 9) * 8,
        tag: 'abc'[i % 3],
        tint: color(set.tint),
      })),
    );
    this.lean = 0;
  }

  build(gpu, batch, w, h) {
    this.gpu = gpu;
    this.batch = batch;
    this.program = gpu.program('orbit', FULLSCREEN, FRAGMENT, ['uEarth', 'uWeather', 'uVeil', 'uMorning', 'uLight']);
    this.mirror = gpu.target(Math.ceil(w / MIRROR), Math.ceil(h / MIRROR));
    const o = this.options, flat = list => new Float32Array(list.flatMap(rgb));
    this.colors = { curtain: flat(o.curtain), air: flat(o.air), city: flat(o.city), sun: flat(o.sun), space: [...rgb(o.space), 1] };
  }

  draw(view) {
    const { middle, sunward, plan, pace } = this.options, { stars, debris, now } = this;
    this.options.hour(view, now);
    this.at = pace.map(p => Math.floor(travelled(p, view.scroll)));
    const { radius } = now;
    stars.clear();
    debris.clear();
    this.lean += ((view.game.player.x / 2 - 135) / 135 - this.lean) * Math.min(1, view.dt * 1.5);
    const cx = Math.round(middle - this.lean * 5), cy = Math.round(now.top) + radius, turn = view.scroll * 0.00011;
    this.globe = [cx + MARGIN, cy + MARGIN, radius];
    const rise = Math.max(0, Math.min(1, (now.dawn - 0.25) / 0.75)), lift = radius - 7 + rise * 15;
    this.disc = [cx + sunward + MARGIN, cy - Math.sqrt(lift * lift - sunward * sunward) + MARGIN, rise > 0 ? 0.25 + rise * 0.75 : 0];
    this.thunder(view, plan.storms, cx, cy);
    for (const [i, p] of this.points.entries()) {
      const a = wrap(p.turn + turn + 0.65, 1.3) - 0.65, r = radius + p.far, x = Math.round(cx + Math.sin(a) * r + this.lean * 2),
        y = Math.round(cy - Math.cos(a) * r);
      if (x < -4 || y < -4 || x > 274 || y > 400) continue;
      const dim = Math.sin(view.time * (1.1 + p.size * 2) + i * 2.4) > 0.86;
      stars.rect(x, y, 1, 1, p.tint, 255);
      if (p.size > 0.955 && !dim) {
        stars.rect(x - 1, y, 3, 1, p.tint, 110);
        stars.rect(x, y - 1, 1, 3, p.tint, 110);
        stars.rect(x, y, 1, 1, 0xffffffff);
      } else if (p.size > 0.8 && !dim) stars.rect(x, y, 1, 1, 0xffffffff);
    }
    for (const d of this.litter) {
      if (d.rank >= now.litter) continue;
      const y = Math.round(wrap(d.y + Math.floor(view.scroll * d.pace), FIELD) - 80),
        x = Math.round(wrap(d.x + view.time * d.drift - this.lean * d.pace * 9 + 60, 390) - 60);
      const [from, to] = d.sprite.tag(d.tag), n = to - from + 1;
      debris.sprite(d.sprite, from + Math.floor(wrap(d.turn + view.time * d.spin, n)), x, y, LIT, d.tint);
    }
  }

  thunder({ time, scroll, light, reduced }, storms = [], cx, cy) {
    if (!light) return;
    const { radius } = this.now, drift = Math.floor(scroll * DRIFT), power = reduced ? 0.35 : 1;
    storms.forEach(([sx, sy, size], i) => {
      const period = 1.9 + i * 0.37, slot = Math.floor(time / period + i * 0.3),
        age = (time / period + i * 0.3 - slot) * period - hash(slot + i * 70) * (period - 0.5);
      if (age < 0 || age > 0.42) return;
      const flick = age < 0.05 ? 1 : age < 0.1 ? 0.25 : age < 0.17 ? 0.9 : 1 - age / 0.42, id = slot * 3 + i * 40;
      const x = sx - this.options.middle + (hash(id) - 0.5) * size * 1.5 - drift,
        row = FOOT + this.at[1] - sy + (hash(id + 1) - 0.5) * size, top = cy - radius;
      let deep = Math.max(0, row - top);
      for (let n = 0; n < 9; n++) deep += (row - top + far(deep) - deep) * 0.4;
      const y = top + deep;
      if (deep < 40 || y > 500 || y < -60) return;
      light.add(cx + x, y, size * (1.1 + hash(id + 2) * 0.5), '#e8dcff', flick * power * 0.85);
      light.add(cx + x, y, size * 0.42, '#fff4e4', flick * power * 0.9);
    });
  }

  uniforms(view, mirror) {
    const {
        gpu,
        colors: k,
        tiles: [earth, weather],
      } = this,
      gl = gpu.gl;
    const u = gpu.use(this.program, ...this.tiles.map(tile => tile.relief), this.light);
    gl.uniform1f(u.uTime, view.time);
    gl.uniform3fv(u.uCurtain, k.curtain);
    gl.uniform1i(u.uMirror, mirror ? 1 : 0);
    gl.uniform1i(u.uVeilAt, this.options.veil - Math.floor(view.scroll * SWAY));
    gl.uniform1i(u.uFade, mirror ? 0 : Math.round((1 - this.now.aurora) * 7));
    if (mirror) return;
    const top = Math.round(this.now.top) - FOOT, west = this.options.middle + this.options.west;
    gl.uniform2i(u.uEarthAt, west, wrap(top - this.at[0], earth.h));
    gl.uniform2i(u.uWeatherAt, west + Math.floor(view.scroll * DRIFT), wrap(top - this.at[1], weather.h));
    gl.uniform3fv(u.uGlobe, this.globe);
    gl.uniform3fv(u.uDisc, this.disc);
    gl.uniform1i(u.uStage, this.now.dawn >= MORNING ? 1 : 0);
    gl.uniform1i(u.uSunward, this.options.sunward);
    gl.uniform1f(u.uAurora, this.now.aurora);
    gl.uniform1f(u.uDawn, this.now.dawn);
    gl.uniform1f(u.uThin, 0.5 + this.now.thin * 0.4);
    gl.uniform1f(u.uSkin, this.now.air);
    gl.uniform3fv(u.uAir, k.air);
    gl.uniform3fv(u.uCity, k.city);
    gl.uniform3fv(u.uSun, k.sun);
    gl.uniform3fv(u.uAmbient, this.options.ambient);
  }

  render(scene, light, view, reuse = false) {
    if (reuse) return;
    const { gpu, batch } = this;
    this.light = light;
    gpu.into(this.mirror);
    gpu.blend('none');
    this.uniforms(view, true);
    gpu.fill();
    gpu.into(scene, this.colors.space);
    batch.draw(this.stars, scene, { light });
    this.uniforms(view, false);
    gpu.blend('over');
    gpu.fill();
    batch.draw(this.debris, scene, { light, ambient: this.options.ambient, hard: 0.7 });
  }
}
