import { FULLSCREEN } from '../core/gl.js';
import { BREATH, SWELL } from '../../timeline.js';
import { crawl } from './dread.js';

const FRAGMENT = `
uniform vec4 uPool;
uniform vec3 uTint;
uniform vec4 uFlare;
uniform vec2 uDrift;
out vec4 oColor;
float chance(ivec2 p){
  uint n=uint(p.x*73856093)^uint(p.y*19349663);
  n=(n^(n>>13))*1274126177u;
  return float((n^(n>>16))&1023u)/1023.;
}
float swell(vec2 p){
  ivec2 c=ivec2(floor(p)); vec2 f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(chance(c),chance(c+ivec2(1,0)),f.x),mix(chance(c+ivec2(0,1)),chance(c+ivec2(1,1)),f.x),f.y);
}
void main(){
  vec2 p=floor(gl_FragCoord.xy);
  float heap=swell((p+uDrift)/46.)*.6+swell((p+uDrift*1.7)/19.)*.28+swell((p-uDrift)/8.)*.12;
  float away=length((p-uPool.xy)*vec2(1.,.82))+(heap-.5)*uPool.w;
  float lit=max(0.,1.-length(p-uFlare.xy)/uFlare.z+(heap-.5)*.7)*uFlare.w;
  float deep=clamp((away-uPool.z)/84.-lit,0.,1.);
  oColor=vec4(mix(vec3(1.),uTint,ceil(deep*4.)/4.),1.);
}`;

const NIGHT = [0.2, 0.22, 0.4], FAR = 330, CLOSE = 64, OPEN = 128, DUEL = 176;
const ease = k => k * k * (3 - 2 * k), clamp = v => Math.max(0, Math.min(1, v));
export const breath = age => {
  const at = age % BREATH;
  return age > BREATH && at < SWELL ? Math.sin((at / SWELL) * Math.PI) ** 2 : 0;
};

export class Gloom {
  constructor() {
    this.reset();
  }

  reset() {
    this.depth = 0;
    this.age = 0;
    this.pool = FAR;
    this.close = 0;
    this.flare = { x: 0, y: 0, reach: 1, power: 0 };
  }

  build(gpu) {
    this.gpu = gpu;
    this.program = gpu.program('gloom', FULLSCREEN, FRAGMENT);
  }

  warm(target) {
    Object.assign(this, { x: 0, y: 0, depth: 1 });
    this.render(target, 0);
    this.reset();
  }

  update(dt, view) {
    const { dread, player } = view.game, { flare } = this;
    this.x = view.px(player.x);
    this.y = view.px(player.y);
    flare.power = Math.max(0, flare.power - dt * 3.2);
    crawl(view, dread?.struck && player.hp > 0 ? 1 + breath(this.age) * 3 : 0);
    if (!dread) {
      this.age = 0;
      this.depth = Math.max(0, this.depth - dt * 0.9);
      this.pool += (FAR - this.pool) * (1 - Math.exp(-dt * 2));
      this.close = 0;
      return;
    }
    if (dread.age >= 60 && !this.age) this.age = BREATH;
    this.age += dt;
    const rising = dread.first && this.age < 2.6, k = rising ? this.age : 9, pulse = view.reduced ? 0 : breath(this.age);
    this.close = rising ? (k < 0.5 ? ease(k / 0.5) : 1 - ease(clamp((k - 0.75) / 1.6))) : 0;
    const hunted = view.game.enemies.some(e => e.type === 'hunter') ? 1 : 0, duel = !!view.game.boss, open = duel ? DUEL : OPEN, want = open + (CLOSE - open) * this.close - pulse * 34 - hunted * 26;
    this.pool += (want - this.pool) * (1 - Math.exp(-dt * (this.close ? 14 : 3)));
    this.depth += (Math.max(this.close, (duel ? 0.5 : 0.74) + pulse * 0.14 + hunted * 0.12) - this.depth) * (1 - Math.exp(-dt * (this.close ? 12 : 2.2)));
    if (pulse > 0.6 && flare.power <= 0 && this.lit !== Math.floor(this.age / BREATH)) {
      this.lit = Math.floor(this.age / BREATH);
      Object.assign(flare, { x: this.lit % 2 ? 22 : 248, y: 40 + ((this.lit * 137) % 260), reach: 120, power: 1.4 });
      view.light.flash(flare.x, flare.y, 150, '#a9c4ff', 0.5, 1.1);
    }
  }

  render(target, margin, air = false) {
    const depth = air ? this.close * 0.8 : this.depth;
    if (depth < 0.02) return;
    const { gpu, flare } = this, { gl } = gpu, drift = this.age * 7;
    gpu.into(target);
    gpu.blend('times');
    const u = gpu.use(this.program);
    gl.uniform4f(u.uPool, this.x + margin, this.y + margin, this.pool, 150);
    gl.uniform3f(u.uTint, ...NIGHT.map(v => 1 + (v - 1) * depth));
    gl.uniform4f(u.uFlare, flare.x + margin, flare.y + margin, flare.reach, flare.power);
    gl.uniform2f(u.uDrift, Math.floor(drift * 0.4), Math.floor(-drift));
    gpu.fill();
  }
}
