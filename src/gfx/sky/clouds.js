import { FULLSCREEN } from '../core/gl.js';
import { Layer, BAYER, FLIP, SILHOUETTE, rgba, color } from '../core/batch.js';
import { wrap } from '../core/math.js';
import { Lights } from '../core/lights.js';
import { lightningAt } from '../../timeline.js';

const MARGIN = 8;
const FOOT = 32, LEFT = 9, STRIP = [304, 960], TOP = 7679;
const PART = '#ff0000', HEAT = '#00ff00', BOLT = '#0000ff';
const rgb = hex => {
  const c = color(hex);
  return [(c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255];
};
const hash = n => {
  const x = Math.sin(n * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};
const ease = v => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};

const FRAGMENT =
  BAYER +
  `
uniform sampler2D uDeck,uBank,uLow,uSea,uMask,uStir,uLight,uDeep;
uniform ivec2 uBankAt,uLowAt,uSeaAt,uDeckOn;
uniform ivec3 uTop;
uniform vec3 uWall[3],uShade,uRim,uFire[4],uBolt,uAmbient;
uniform bool uVeil;
out vec4 oColor;
vec4 tile(sampler2D t,ivec2 p){ ivec2 n=textureSize(t,0); return texelFetch(t,(p+n)%n,0); }
vec4 deck(ivec2 p){
  int y=uTop.x-p.y;
  if(y>=uTop.z) y=uTop.y+(y-uTop.y)%(uTop.z-uTop.y);
  y=clamp(y+${FOOT},0,${TOP});
  return texelFetch(uDeck,ivec2(clamp(p.x+${LEFT},0,${STRIP[0] - 1})+y/${STRIP[1]}*${STRIP[0]},${STRIP[1] - 1}-y%${STRIP[1]}),0);
}
float cell(ivec2 p){ uint h=uint(p.x)*374761393u+uint(p.y)*668265263u; h=(h^(h>>13))*1274126177u; return float((h^(h>>16))&1023u)/1023.; }
float drift(ivec2 p,float size){
  vec2 f=vec2(p)/size; ivec2 i=ivec2(floor(f)); f=fract(f); f=f*f*(3.-2.*f);
  return mix(mix(cell(i),cell(i+ivec2(1,0)),f.x),mix(cell(i+ivec2(0,1)),cell(i+1),f.x),f.y);
}
vec3 stir(ivec2 p){ return texelFetch(uStir,clamp(p,ivec2(0),ivec2(${270 + MARGIN * 2 - 1},${450 + MARGIN * 2 - 1}))>>1,0).rgb; }
vec2 mask(ivec2 p){ return texelFetch(uMask,clamp(p,ivec2(0),textureSize(uMask,0)-1),0).rg; }
vec3 lit(ivec2 p){ return texelFetch(uLight,clamp(p>>1,ivec2(0),textureSize(uLight,0)-1),0).rgb; }
float shine(ivec2 p){ return dot(lit(p),vec3(1.)); }
float facing(vec2 slope,vec2 way){ return clamp(dot(slope,way/(length(way)+.02))*9.-.3,0.,1.); }
float gap(ivec2 p,vec3 s){ return .02+max(0.,s.r-.3)*(.5+1.4*drift(p+uDeckOn,19.)); }
float crest(ivec2 p){ return deck(p).a; }

vec3 below(ivec2 p,vec3 s){
  vec4 c=tile(uBank,p+uBankAt);
  vec3 col=c.rgb;
  float bolt=s.b;
  if(c.a<.02){
    c=tile(uLow,p+uLowAt);
    col=c.rgb;
    bolt*=.7;
    if(c.a<.02){
      col=tile(uSea,p+uSeaAt).rgb;
      if(tile(uLow,p+uLowAt-ivec2(3,5)).a>.02) col*=uShade;
      vec4 deep=texelFetch(uDeep,p,0);
      if(deep.a>.5) col=deep.rgb;
      bolt*=.57;
    }
    if(tile(uBank,p+uBankAt-ivec2(8,13)).a>.02) col*=uShade;
  }
  float fold=dot(col,vec3(.3,.6,.1)),level=floor(bolt*clamp(fold*7.-.75,0.,1.3)*3.+.2)/3.;
  col=mix(col,uBolt*min(1.,fold*2.6+.1),min(level,1.));
  vec2 far=mask(p-ivec2(13,21));
  if(far.x>.5) col*=mix(vec3(1.),uShade,.5);
  return col;
}

void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  float sunk=0.;
  if(uVeil){ sunk=mask(p).y; if(sunk<=0.) discard; }
  vec3 s=stir(p);
  float cut=gap(p,s);
  vec4 c=deck(p);
  bool solid=c.a>cut,torn=cut>.03;
  if(uVeil&&(!solid||c.a<1.-sunk)) discard;
  vec3 col;
  float glow=0.;
  if(solid){
    col=c.rgb;
    if(torn){
      if(crest(p-ivec2(1,1))<=cut) col=mix(col,uRim,.4);
      else if(crest(p+ivec2(1,1))<=cut) col*=.8;
    }
    if(uVeil&&c.a<1.05-sunk) col=mix(col,uRim,.4);
    if(!uVeil){
      vec2 shadow=mask(p+ivec2(vec2(5.,8.)*c.a));
      if(shadow.x>.5) col*=uShade;
    }
    glow=.4+(1.-min(1.,(c.a-cut)*1.6))*.7;
    float under=floor(s.b*max(0.,1.1-c.a*2.8)*4.+.25)/4.;
    col=mix(col,uBolt,under*.6);
  } else {
    int wall=0;
    if(torn) for(int k=1;k<8;k++) if(crest(p-ivec2(0,k))>cut){ if(float(k)<cut*18.) wall=k; break; }
    if(wall>0){ col=uWall[wall<2?0:wall<5?1:2]; glow=.8; col=mix(col,uBolt,floor(s.b*4.)/4.*.35); }
    else {
      col=below(p,s);
      for(int k=2;k<5;k++) if(crest(p-ivec2(7,11)*k/2)>cut){ col*=uShade; break; }
    }
  }
  vec3 lamp=lit(p);
  if(dot(lamp,vec3(1.))>.03||s.g>.02){
    vec2 slope=vec2(crest(p-ivec2(2,0))-crest(p+ivec2(2,0)),crest(p-ivec2(0,2))-crest(p+ivec2(0,2)));
    vec2 way=vec2(shine(p+ivec2(5,0))-shine(p-ivec2(5,0)),shine(p+ivec2(0,5))-shine(p-ivec2(0,5)));
    vec2 from=vec2(stir(p+ivec2(6,0)).g-stir(p-ivec2(6,0)).g,stir(p+ivec2(0,6)).g-stir(p-ivec2(0,6)).g);
    lamp=floor(lamp*(.3+facing(slope,way)*8.)+.2)/4.;
    if(solid) s.g*=.22+facing(slope,from)*1.7;
  }
  col=col*uAmbient+lamp*(glow*.42+.06)+lamp*col*.6;
  float heat=s.g*(glow+.25)+(c.a-.5)*.25*step(.02,s.g);
  int fire=int(floor(heat*4.6+.2));
  if(fire>0) col=mix(col,uFire[min(fire,4)-1],fire==1?.4:.72);
  oColor=vec4(min(col,1.),1.);
}`;

export class Clouds {
  constructor(tiles, options) {
    Object.assign(this, { tiles, options });
    this.mask = new Layer(256);
    this.mask.shiftX = this.mask.shiftY = MARGIN;
    this.stirs = new Lights(MARGIN, 150, 220);
    this.deep = new Layer(64);
    this.deep.shiftX = this.deep.shiftY = MARGIN;
    this.layers = [this.mask, this.stirs.layer, this.deep];
    this.trails = new Map();
    this.offsets = new Int32Array(8);
  }

  build(gpu, batch, w, h) {
    this.gpu = gpu;
    this.batch = batch;
    this.program = gpu.program('clouds', FULLSCREEN, FRAGMENT, ['uDeck', 'uBank', 'uLow', 'uSea', 'uMask', 'uStir', 'uLight', 'uDeep']);
    this.maskTarget = gpu.target(w, h);
    this.deepTarget = gpu.target(w, h);
    this.stirTarget = gpu.target(w >> 1, h >> 1);
    const o = this.options, flat = list => new Float32Array(list.flatMap(rgb));
    this.colors = {
      wall: flat(o.wall),
      fire: flat(o.fire),
      shade: rgb(o.shade),
      rim: rgb(o.rim),
      bolt: rgb(o.bolt),
    };
  }

  begin(view) {
    this.view = view;
    this.mask.clear();
    this.deep.clear();
    this.stirs.clear();
    this.stirs.step(view.dt, view.slide, view.drift);
    this.box = null;
    if (this.trails.size > 60) this.trails.clear();
    this.weather(view);
  }

  weather({ time, reduced, scroll }) {
    const { stirs } = this, power = reduced ? 0.3 : 1, strike = lightningAt(time, 5);
    if (strike) this.bolt(strike.id, 20 + strike.x * 230, 60 + hash(strike.id) * 300, strike.flash * power, 1.25);
    for (let k = 0; k < 2; k++) {
      const period = 2.6 + k * 1.3, slot = Math.floor(time / period + k * 0.4),
        age = (time / period + k * 0.4 - slot) * period - hash(slot + k * 50) * (period - 0.6);
      if (age < 0 || age > 0.5) continue;
      const flick = age < 0.06 ? 1 : age < 0.11 ? 0.2 : age < 0.18 ? 0.85 : 1 - age / 0.5,
        y = wrap(hash(slot * 3 + k) * 520 + scroll * 0.5, 520) - 30;
      this.bolt(slot + k * 1000, hash(slot * 7 + k) * 270, y, flick * 0.75 * power, 0.7);
    }
    return stirs;
  }

  bolt(id, x, y, power, size) {
    for (let i = 0; i < 4; i++)
      this.stirs.add(
        x + (hash(id + i) - 0.5) * 90 * size,
        y + (hash(id + i + 9) - 0.5) * 60 * size,
        (46 + hash(id + i + 20) * 40) * size,
        BOLT,
        power * (i ? 0.6 : 1),
      );
  }

  shadow(sprite, frame, x, y, lift, flags = 0) {
    this.mask.frame(sprite, sprite.frames[frame], x + Math.round(lift * 0.62), y + lift, (flags & FLIP) | SILHOUETTE, rgba(255, 0, 0, 0));
  }

  sink(sprite, frame, x, y, depth, flags = 0) {
    if (depth <= 0.02) return;
    this.mask.frame(sprite, sprite.frames[frame], x, y, (flags & FLIP) | SILHOUETTE, rgba(0, Math.min(255, depth * 255), 0, 0));
    const b = (this.box ||= [1e4, 1e4, -1e4, -1e4]), w = sprite.w, h = sprite.h;
    this.box = [Math.min(b[0], x - w), Math.min(b[1], y - h), Math.max(b[2], x + w), Math.max(b[3], y + h)];
  }

  wash(id, x, y, size, power) {
    const now = this.view.time, last = this.trails.get(id) ?? -1;
    if (now >= last && now - last < 0.09) return;
    this.trails.set(id, now);
    this.stirs.flash(x, y, size, PART, 1.25, power, true);
  }

  pass(sprite, frame, e, x, y, lift, flags) {
    this.shadow(sprite, frame, x, y, lift, flags);
    const depth = this.options.depth?.(e, this.view) || 0;
    this.sink(sprite, frame, x, y, depth, flags);
    const wide = Math.min(56, Math.max(sprite.w, sprite.h));
    if (depth > 0.02) this.wash(e.id ?? e.name ?? 'craft', x + Math.round(lift * 0.4), y + Math.round(lift * 0.5), wide * 0.8 + 12, 0.14);
  }

  burst(x, y, size, heat = true) {
    const r = [40, 74, 140][size];
    this.stirs.flash(x + 5, y + 8, r, PART, [0.9, 1.5, 2.4][size], [0.3, 0.42, 0.6][size], true);
    if (heat) this.stirs.flash(x + 5, y + 8, r * 1.25, HEAT, [0.4, 0.75, 1.3][size], [0.55, 0.7, 0.9][size], true);
  }

  place({ scroll, across }) {
    const o = this.offsets, { pace } = this.options;
    this.tiles.slice(1).forEach((tile, i) => {
      o[i * 2] = wrap(Math.floor(across * pace[i]), tile.w);
      o[i * 2 + 1] = wrap(-Math.floor(scroll * pace[i]), tile.h);
    });
    o[6] = 4096 + across;
    o[7] = (1 << 20) - Math.floor(scroll);
  }

  paint(scene, light, ambient, veil) {
    const { gpu, colors: k, offsets: o, maskTarget, stirTarget } = this, gl = gpu.gl;
    gpu.into(scene);
    gpu.blend('none');
    const u = gpu.use(this.program, ...this.tiles.map(tile => tile.relief), maskTarget, stirTarget, light, this.deepTarget);
    ['uBankAt', 'uLowAt', 'uSeaAt', 'uDeckOn'].forEach((name, i) => gl.uniform2i(u[name], o[i * 2], o[i * 2 + 1]));
    gl.uniform3i(u.uTop, Math.floor(this.view.scroll) + 450 + MARGIN, ...this.options.plan.loop);
    gl.uniform3fv(u.uWall, k.wall);
    gl.uniform3fv(u.uFire, k.fire);
    gl.uniform3fv(u.uShade, k.shade);
    gl.uniform3fv(u.uRim, k.rim);
    gl.uniform3fv(u.uBolt, k.bolt);
    gl.uniform3fv(u.uAmbient, ambient);
    gl.uniform1i(u.uVeil, veil ? 1 : 0);
    gpu.fill();
  }

  render(scene, light, view, ambient, reuse = false) {
    const { gpu, batch } = this;
    this.place(view);
    gpu.into(this.maskTarget, [0, 0, 0, 0]);
    batch.draw(this.mask, this.maskTarget, { light, blend: 'max' });
    gpu.into(this.deepTarget, [0, 0, 0, 0]);
    batch.draw(this.deep, this.deepTarget, { light });
    gpu.into(this.stirTarget, [0, 0, 0, 0]);
    batch.draw(this.stirs.layer, this.stirTarget, { light, blend: 'add' });
    if (!reuse) this.paint(scene, light, ambient, false);
  }

  veil(scene, light, ambient) {
    if (!this.box) return;
    const gl = this.gpu.gl,
      [x0, y0, x1, y1] = this.box.map((v, i) => Math.max(0, Math.min(i % 2 ? scene.h : scene.w, Math.round(v) + MARGIN)));
    if (x1 <= x0 || y1 <= y0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(x0, y0, x1 - x0, y1 - y0);
    this.paint(scene, light, ambient, true);
    gl.disable(gl.SCISSOR_TEST);
  }

  reset() {
    this.stirs.reset();
    this.trails.clear();
  }
}

export const rising = (age, seconds, from, to) => from + (to - from) * ease(age / seconds);
