import { FULLSCREEN, chosen } from '../core/gl.js';
import { Layer, BAYER, LIT, color } from '../core/batch.js';
import { wrap } from '../core/math.js';

const MARGIN = 8;
const MIRROR = 4;
const CLEAR = 4;
const SWAY = 0.02;
const VEIL_TALL = 112;
const BEATS = 6;
const BEAT = 0.45;
const WEST = 184;
const SPAN = 304;
const OVER = 16;
const HUG = 12;
const PAD = 8;
const GROUND = 184;
const BLOCK = OVER + HUG + GROUND;
const FACE = [64, 48];
const SWEEP = 110;
const CLIMB = 6;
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
uniform int uVeilAt,uSet,uBeat;${chosen('curtain', 'uCurtain', 7)}
vec4 veil(int x,int up){
  int wide=textureSize(uVeil,0).x;
  if(up<0||up+uSet>=${VEIL_TALL}) return vec4(0.);
  int k=int(texelFetch(uVeil,ivec2(((x+uVeilAt)%wide+wide)%wide,(uBeat+1)*${VEIL_TALL}-1-up-uSet),0).a*8.+.5)-1;
  return k<0?vec4(0.):vec4(curtain(k),1.);
}`;

const FRAGMENT =
  VEIL +
  `
uniform sampler2D uEarth,uWeather,uLimb,uLight;
uniform int uHour,uReach,uSunward,uApex;
uniform ivec2 uEarthAt,uWeatherAt,uSun;
uniform vec3 uGlobe,uCity[3],uAmbient;
uniform float uThin;
uniform bool uMirror;
out vec4 oColor;${chosen('city', 'uCity', 3)}
vec4 tile(sampler2D t,ivec2 p){ ivec2 n=textureSize(t,0); return texelFetch(t,(p%n+n)%n,0); }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  if(uMirror){
    p*=${MIRROR};
    int h=int(mod(abs(mod(float(p.x),160.)-80.)*.5-float(p.y)+2000.,104.));
    oColor=vec4(min(veil(p.x,h+${CLEAR}).rgb+veil(p.x+190,h-30).rgb*.6,1.),1.);
    return;
  }
  vec2 from=vec2(p)+.5-uGlobe.xy;
  float away=length(from)-uGlobe.z;
  int along=int(floor(from.x)),over=int(floor(-from.y-sqrt(uGlobe.z*uGlobe.z-from.x*from.x)));
  int column=along+${WEST},row=${OVER - 1}-over,lay=p.y-uApex+${PAD},hour=(uHour+(abs(along-uSunward)<uReach?1:0))*${BLOCK};
  vec4 drawn=vec4(0.);
  if(column>=0&&column<${SPAN}){
    if(row>=0&&row<${OVER + HUG}) drawn=texelFetch(uLimb,ivec2(column,hour+row),0);
    if(away<0.&&drawn.a<.9&&lay>=0&&lay<${GROUND}){
      vec4 low=texelFetch(uLimb,ivec2(column,hour+${OVER + HUG}+lay),0);
      if(low.a>.5) drawn=low;
    }
  }
  ivec2 face=p-uSun+ivec2(${FACE[0] / 2},${FACE[1] / 2 + 4});
  if(away>=0.&&drawn.a<.9&&face.x>=0&&face.y>=0&&face.x<${FACE[0]}&&face.y<${FACE[1]}){
    vec4 sun=texelFetch(uLimb,ivec2(${SPAN}+face.x,(uHour+min(uReach,1))*${BLOCK}+face.y),0);
    if(sun.a>.5) drawn=sun;
  }
  if(drawn.a>.5){
    oColor=vec4(drawn.rgb,1.);
    return;
  }
  if(away>=0.){
    oColor=veil(along,over-${CLEAR});
    return;
  }
  float below=from.y+uGlobe.z,sag=uGlobe.z-sqrt(uGlobe.z*uGlobe.z-from.x*from.x),deep=below-sag,turn=0.;
  for(int i=0;i<4;i++){ turn=clamp(1.-deep/${TURN}.,0.,1.); deep=max(0.,below-sag*turn*turn); }
  ivec2 at=ivec2(floor(vec2(from.x*(1.+turn*turn*.4),deep-${FAR}.*turn*turn*turn)));
  vec4 land=tile(uEarth,at+uEarthAt),sky=tile(uWeather,at+uWeatherAt);
  vec3 col=land.rgb;
  float lamp=1.-land.a;
  bool cloudy=sky.a>uThin;
  if(cloudy) col=sky.rgb;
  else if(tile(uWeather,at+uWeatherAt-ivec2(2,3)).a>uThin||tile(uWeather,at+uWeatherAt-ivec2(9,12)).a>max(uThin,.82)) col*=.5;
  if(lamp>.12){
    int k=lamp>.8?2:lamp>.45?1:0;
    float blink=fract(sin(float(at.x*7+at.y*13+uEarthAt.y*13))*917.)+floor(uTime*3.)*.37;
    if(cloudy) col+=uCity[0]*.16*float(k);
    else col=city(deep<90.&&fract(blink)<.3?k-1:k);
  }
  vec3 blast=texelFetch(uLight,p>>1,0).rgb;
  col=col*uAmbient+col*floor(blast*4.+bayer(p)*.4)/4.*1.2;
  oColor=vec4(min(col,1.),1.);
}`;

export class Orbit {
  constructor(tiles, wreckage, options) {
    this.now = { top: 0, radius: 390, thin: 0, aurora: 1, dawn: 0, litter: 1, light: 0, lift: 0 };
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
    this.lit = this.reach = this.lift = this.seen = 0;
  }

  build(gpu, batch, w, h) {
    this.gpu = gpu;
    this.batch = batch;
    this.program = gpu.program('orbit', FULLSCREEN, FRAGMENT, ['uEarth', 'uWeather', 'uVeil', 'uLimb', 'uLight']);
    this.mirror = gpu.target(Math.ceil(w / MIRROR), Math.ceil(h / MIRROR));
    const o = this.options, flat = list => new Float32Array(list.flatMap(rgb));
    this.colors = { curtain: flat(o.curtain), city: flat(o.city), space: [...rgb(o.space), 1] };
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
    this.dawn(view);
    this.sun = [cx + sunward + MARGIN, Math.floor(cy - Math.sqrt(radius * radius - sunward * sunward)) - Math.floor(this.lift) + MARGIN];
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

  dawn({ scroll, dt }) {
    const { light, lift } = this.now, leapt = Math.abs(scroll - this.seen) > 200;
    this.seen = scroll;
    if (leapt || light < this.lit) Object.assign(this, { lit: light, reach: 0, lift });
    else if (light > this.lit && (this.reach += dt * SWEEP) > SPAN - WEST - this.options.sunward) Object.assign(this, { lit: this.lit + 1, reach: 0 });
    this.lift += Math.max(-dt * CLIMB, Math.min(dt * CLIMB, lift - this.lift));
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
    gl.uniform1i(u.uSet, mirror ? 0 : Math.round((1 - this.now.aurora) * VEIL_TALL));
    gl.uniform1i(u.uBeat, Math.floor(view.time / BEAT) % BEATS);
    if (mirror) return;
    const top = Math.round(this.now.top) - FOOT, west = this.options.middle + this.options.west;
    gl.uniform2i(u.uEarthAt, west, wrap(top - this.at[0], earth.h));
    gl.uniform2i(u.uWeatherAt, west + Math.floor(view.scroll * DRIFT), wrap(top - this.at[1], weather.h));
    gl.uniform3fv(u.uGlobe, this.globe);
    gl.uniform2i(u.uSun, ...this.sun);
    gl.uniform1i(u.uHour, this.lit);
    gl.uniform1i(u.uReach, Math.floor(this.reach));
    gl.uniform1i(u.uSunward, this.options.sunward);
    gl.uniform1i(u.uApex, Math.round(this.now.top) + MARGIN);
    gl.uniform1f(u.uThin, 0.5 + this.now.thin * 0.4);
    gl.uniform3fv(u.uCity, k.city);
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
