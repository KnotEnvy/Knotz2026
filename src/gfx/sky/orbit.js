import { FULLSCREEN } from '../core/gl.js';
import { Layer, BAYER, LIT, color } from '../core/batch.js';

const MARGIN = 8;
const MIRROR = 4;
const FIELD = 640;
const rgb = hex => { const c = color(hex); return [(c & 255) / 255, (c >> 8 & 255) / 255, (c >> 16 & 255) / 255]; };
const wrap = (v, n) => ((v % n) + n) % n;
const hash = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };

const AURORA = BAYER + `
uniform float uTime;
uniform vec3 uCurtain[5];
float roll(float n){ return fract(sin(n*91.345+4.7)*47453.545); }
float wave(float x){ float i=floor(x),f=x-i; f=f*f*(3.-2.*f); return mix(roll(i),roll(i+1.),f); }
vec4 curtain(float a,float h,float n,ivec2 p,float reach){
  float t=uTime,fold=wave(a/46.+t*.11+n*17.)*16.+wave(a/15.-t*.19+n*5.)*7.,up=h-fold-n*9.;
  if(up<0.) return vec4(0.);
  float body=smoothstep(.3,.72,wave(a/74.-t*.07+n*31.)),ray=.45+.55*wave(a/2.6+floor(t*7.)*.06*(n+1.)+n*11.)*(.6+.4*wave(a/9.+t*.5));
  float tall=reach*(.45+.55*wave(a/22.+t*.16+n*3.)),k=up/tall;
  if(k>1.) return vec4(0.);
  float power=body*ray*(up<2.?1.15:pow(1.-k,1.25)),level=floor(power*5.+bayer(p)*.8)/5.;
  float hue=k*3.6+bayer(p.yx)*.7;
  int band=int(min(hue,3.));
  return vec4(uCurtain[band],1.)*level;
}`;

const FRAGMENT = AURORA + `
uniform sampler2D uEarth,uWeather,uLight;
uniform ivec2 uEarthAt,uWeatherAt;
uniform vec3 uGlobe,uAir[5],uCity[3],uSun[3],uAmbient;
uniform float uRibbon;
uniform bool uMirror;
out vec4 oColor;
vec4 tile(sampler2D t,ivec2 p){ ivec2 n=textureSize(t,0); return texelFetch(t,(p%n+n)%n,0); }
void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  if(uMirror){
    p*=${MIRROR};
    float h=mod(float(p.y)*-1.+wave(float(p.x)/60.)*50.+2000.,104.);
    vec4 a=curtain(float(p.x),h,0.,p/${MIRROR},96.)+curtain(float(p.x)*1.3+90.,h-30.,1.,p/${MIRROR},70.);
    oColor=vec4(min(a.rgb*2.7,1.),1.);
    return;
  }
  vec2 from=vec2(p)+.5-uGlobe.xy;
  float away=length(from)-uGlobe.z,sun=clamp(-from.x/150.+.15,0.,1.);
  if(away>=0.){
    vec3 air=vec3(0.);
    float cover=0.;
    float thick=1.+sun*.9;
    if(away<1.5*thick){ air=mix(uAir[1],uAir[0],sun>.3?1.:0.); cover=1.; }
    else if(away<3.5*thick){ air=uAir[1]; cover=1.; }
    else if(away<7.*thick){ air=uAir[2]; cover=1.; }
    else if(away<12.*thick){ air=uAir[3]; cover=(away-7.*thick)/(5.*thick)<bayer(p)*1.2?1.:.0; }
    if(cover<.5&&away<17.*thick&&away>7.){ air=uAir[4]; cover=1.-(away-11.*thick)/(6.*thick)>bayer(p)?1.:cover; }
    vec4 a=curtain(from.x,away-3.,0.,p,104.);
    vec4 b=curtain(from.x*1.15+240.,away-9.,1.,p,76.);
    vec4 c=curtain(from.x*.8-130.,away-2.,2.,p,52.);
    vec4 glow=a+b*.8+c*.6;
    oColor=vec4(min(air*cover+glow.rgb,1.),max(cover,min(.75,glow.a*.6)));
    return;
  }
  float deep=max(0.,from.y+sqrt(uGlobe.z*uGlobe.z-from.x*from.x)),press=exp(-deep/34.);
  ivec2 at=ivec2(floor(vec2(from.x*(1.+press*.7)+400.,deep-press*92.+200.)));
  vec4 land=tile(uEarth,at+uEarthAt),sky=tile(uWeather,at+uWeatherAt);
  vec3 col=land.rgb;
  float lamp=land.a;
  bool cloudy=sky.a>.5;
  if(cloudy) col=sky.rgb;
  else if(tile(uWeather,at+uWeatherAt-ivec2(2,3)).a>.5) col*=.55;
  if(lamp>.12){
    int k=lamp>.8?2:lamp>.45?1:0;
    float blink=fract(sin(float(at.x*7+at.y*13+uEarthAt.y*13))*917.)+floor(uTime*3.)*.37;
    if(cloudy) col+=uCity[0]*.16*float(k);
    else col=uCity[deep<40.&&fract(blink)<.3?max(0,k-1):k];
  }
  float dawn=sun*exp(-deep/26.)*1.5+(cloudy?sky.a-.5:0.)*sun*exp(-deep/60.)*1.1;
  int lit=int(floor(dawn*3.4+bayer(p)*.7));
  if(lit>0) col=mix(col,uSun[min(lit,3)-1],cloudy?.75:.5);
  float haze=floor(exp(-deep/15.)*4.+bayer(p)*.8)/4.;
  col=mix(col,uAir[2],haze*.62);
  float line=float(p.y)-uRibbon+from.x*.22;
  for(int i=0;i<2;i++){
    vec4 a=curtain(from.x*.7+float(i)*300.,-line-float(i)*330.,float(i)+3.,p,34.);
    col+=a.rgb*.42;
  }
  vec3 blast=texelFetch(uLight,p>>1,0).rgb;
  col=col*uAmbient+col*floor(blast*4.+bayer(p)*.4)/4.*1.2;
  oColor=vec4(min(col,1.),1.);
}`;

export class Orbit {
  constructor(tiles, wreckage, options) {
    Object.assign(this, { tiles, wreckage, options });
    this.stars = new Layer(400);
    this.debris = new Layer(64);
    for (const layer of this.layers = [this.stars, this.debris]) layer.shiftX = layer.shiftY = MARGIN;
    this.points = Array.from({ length: 230 }, (_, i) => ({ turn: hash(i) * 1.3 - .65, far: 3 + hash(i + 400) * 330, size: hash(i + 800), tint: options.stars[Math.floor(hash(i + 90) ** 2 * options.stars.length)] }));
    this.points.forEach(p => { p.tint = color(p.tint); });
    this.litter = wreckage.flatMap((set, depth) => Array.from({ length: set.count }, (_, i) => ({
      ...set, depth, x: hash(i * 3 + depth * 40) * 310 - 20, y: (i + hash(i * 5 + depth * 70) * .6) * FIELD / set.count, spin: (hash(i * 7 + depth) - .5) * set.spin, drift: (hash(i * 11 + depth) - .5) * set.pace * 14, turn: hash(i + depth * 9) * 8, tag: 'abc'[i % 3], tint: color(set.tint) })));
    this.lean = 0;
  }

  build(gpu, batch, w, h) {
    this.gpu = gpu;
    this.batch = batch;
    this.program = gpu.program('orbit', FULLSCREEN, FRAGMENT, ['uEarth', 'uWeather', 'uLight']);
    this.textures = this.tiles.map(({ relief }) => gpu.texture(relief.w, relief.h, { data: relief.data }));
    this.mirror = gpu.target(Math.ceil(w / MIRROR), Math.ceil(h / MIRROR));
    const o = this.options, flat = list => new Float32Array(list.flatMap(rgb));
    this.colors = { curtain: flat(o.curtain), air: flat(o.air), city: flat(o.city), sun: flat(o.sun), space: [...rgb(o.space), 1] };
  }

  draw(view) {
    const { radius, middle, top } = this.options, { stars, debris } = this;
    stars.clear();
    debris.clear();
    this.lean += ((view.game.player.x / 2 - 135) / 135 - this.lean) * Math.min(1, view.dt * 1.5);
    const cx = Math.round(middle - this.lean * 5), cy = Math.round(top(view)) + radius, turn = view.scroll * .00011;
    this.globe = [cx + MARGIN, cy + MARGIN, radius];
    for (const [i, p] of this.points.entries()) {
      const a = wrap(p.turn + turn + .65, 1.3) - .65, r = radius + p.far, x = Math.round(cx + Math.sin(a) * r + this.lean * 2), y = Math.round(cy - Math.cos(a) * r);
      if (x < -4 || y < -4 || x > 274 || y > 400) continue;
      const dim = Math.sin(view.time * (1.1 + p.size * 2) + i * 2.4) > .86;
      stars.rect(x, y, 1, 1, p.tint, 255);
      if (p.size > .955 && !dim) { stars.rect(x - 1, y, 3, 1, p.tint, 110); stars.rect(x, y - 1, 1, 3, p.tint, 110); stars.rect(x, y, 1, 1, 0xffffffff); }
      else if (p.size > .8 && !dim) stars.rect(x, y, 1, 1, 0xffffffff);
    }
    for (const d of this.litter) {
      const y = Math.round(wrap(d.y + Math.floor(view.scroll * d.pace), FIELD) - 80), x = Math.round(wrap(d.x + view.time * d.drift - this.lean * d.pace * 9 + 60, 390) - 60);
      const [from, to] = d.sprite.tag(d.tag), n = to - from + 1;
      debris.sprite(d.sprite, from + Math.floor(wrap(d.turn + view.time * d.spin, n)), x, y, LIT, d.tint);
    }
  }

  uniforms(view, mirror) {
    const { gpu, colors: k, tiles: [earth, weather] } = this, gl = gpu.gl, { pace } = this.options;
    const u = gpu.use(this.program, ...this.textures, this.light);
    gl.uniform1f(u.uTime, view.time);
    gl.uniform3fv(u.uCurtain, k.curtain);
    gl.uniform1i(u.uMirror, mirror ? 1 : 0);
    if (mirror) return;
    gl.uniform2i(u.uEarthAt, 0, wrap(-Math.floor(view.scroll * pace[0]), earth.h));
    gl.uniform2i(u.uWeatherAt, Math.floor(view.time * 1.5) % weather.w, wrap(-Math.floor(view.scroll * pace[1]), weather.h));
    gl.uniform3fv(u.uGlobe, this.globe);
    gl.uniform3fv(u.uAir, k.air);
    gl.uniform3fv(u.uCity, k.city);
    gl.uniform3fv(u.uSun, k.sun);
    gl.uniform3fv(u.uAmbient, this.options.ambient);
    gl.uniform1f(u.uRibbon, wrap(Math.floor(view.scroll * pace[0]), 660) + 40);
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
    batch.draw(this.debris, scene, { light, ambient: this.options.ambient, hard: .7 });
  }
}
