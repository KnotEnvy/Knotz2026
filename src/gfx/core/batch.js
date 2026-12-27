const STRIDE = 24;

export const FLIP = 1;
const SOLID = 2;
export const SILHOUETTE = 4;
export const LIT = 8;
export const LAMP = 32;
export const GRID = 128;

export const WHITE = 0xffffffff;
export function rgba(r, g, b, a = 255) {
  return (r | (g << 8) | (b << 16) | (a << 24)) >>> 0;
}
export const struck = (power = 1) => (Math.round(Math.min(1, power) * 255) << 24) >>> 0;
const SPOTS = 8;
const PLAIN = [1, 1, 1];
export const strikes = {
  spots: new Float32Array(SPOTS * 4),
  next: 0,
  add(x, y, radius, life = 0.07) {
    const { spots } = this, i = (this.next++ % SPOTS) * 4;
    spots[i] = x;
    spots[i + 1] = y;
    spots[i + 2] = radius;
    spots[i + 3] = life;
  },
  step(dt) {
    for (let i = 3; i < SPOTS * 4; i += 4) if (this.spots[i] > 0 && (this.spots[i] -= dt) <= 0) this.spots[i - 1] = 0;
  },
};
export function color(hex) {
  const n = parseInt(hex.slice(1), 16);
  return rgba(n >> 16, (n >> 8) & 255, n & 255);
}
export function crop(frame, left, top, w, h) {
  if (!frame) return null;
  const x = Math.max(left, frame.ox), y = Math.max(top, frame.oy);
  const wide = Math.min(left + w, frame.ox + frame.w) - x, high = Math.min(top + h, frame.oy + frame.h) - y;
  return wide > 0 && high > 0 ? { page: frame.page, u: frame.u + x - frame.ox, v: frame.v + y - frame.oy, w: wide, h: high, ox: x, oy: y } : null;
}
const SHEETS = Array.from({ length: 7 }, (_, i) => 'uSheet' + i);

const VERTEX = `
layout(location=0) in ivec4 aBox;
layout(location=1) in uvec2 aSource;
layout(location=2) in uvec4 aInfo;
layout(location=3) in vec4 aTint;
layout(location=4) in vec4 aFlash;
uniform vec2 uSize;
uniform vec2 uOrigin;
flat out ivec2 vSource;
flat out ivec2 vBox;
flat out uvec4 vInfo;
flat out vec4 vTint;
flat out vec4 vFlash;
out vec2 vAt;
out vec2 vWhere;
void main(){
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1);
  vAt=corner*vec2(aBox.zw);
  vWhere=vec2(aBox.xy)+vAt;
  vSource=ivec2(aSource); vBox=aBox.zw; vInfo=aInfo; vTint=aTint; vFlash=aFlash;
  vec2 p=(vec2(aBox.xy)+uOrigin+vAt)/uSize*2.-1.;
  gl_Position=vec4(p,0.,1.);
}`;
export const BAYER = `
float bayer(ivec2 p){
  int x=p.x&3,y=p.y&3,v=((x^y)&1)<<3|(y&1)<<2|((x^y)&2)|(y&2)>>1;
  return (float(v)+.5)/16.;
}`;
const FRAGMENT =
  BAYER +
  `
${SHEETS.map(name => `uniform sampler2DArray ${name};`).join('\n')}
uniform sampler2D uLight;
uniform sampler2D uMirror;
uniform vec3 uAmbient;
uniform float uHard;
uniform float uGloss;
uniform vec4 uStrike[${SPOTS}];
in vec2 vWhere;
flat in ivec2 vSource;
flat in ivec2 vBox;
flat in uvec4 vInfo;
flat in vec4 vTint;
flat in vec4 vFlash;
in vec2 vAt;
out vec4 oColor;
vec4 sheet(int page,ivec2 at){
  ivec3 spot=ivec3(at,page&15);
  page>>=4;
${SHEETS.map((name, i) => `  if(page==${i}) return texelFetch(${name},spot,0);`).join('\n')}
  return vec4(0.);
}
float struck(vec3 spot){
  vec2 d=floor(vWhere)-spot.xy;
  float q=dot(d,d)/max(1.,spot.z*spot.z);
  return spot.z>0.?q<.3?1.:q<1.?.5:0.:0.;
}
void main(){
  uint flags=vInfo.y;
  ivec2 at=ivec2(vAt);
  float alpha=float(vInfo.z)/255.;
  vec4 c;
  if((flags&${LAMP}u)!=0u){
    vec2 d=(vAt-vec2(vBox)*.5)/(vec2(vBox)*.5);
    float k=max(0.,1.-dot(d,d));
    oColor=vec4(vTint.rgb*k*k*alpha*(1.+vFlash.a*3.),1.);
    return;
  }
  if((flags&${SOLID}u)!=0u) c=vec4(1.);
  else {
    ivec2 from=at;
    if((flags&${FLIP}u)!=0u) from.x=vBox.x-1-at.x;
    c=sheet(int(vInfo.x),vSource+from);
  }
  if(c.a<.004) discard;
  if((flags&${SILHOUETTE}u)!=0u){ oColor=vTint; return; }
  if(alpha<1.&&alpha<=bayer((flags&${GRID}u)!=0u?ivec2(gl_FragCoord.xy):at)) discard;
  c.rgb*=vTint.rgb;
  c.a*=vTint.a;
  if((flags&${LIT}u)!=0u){
    ivec2 here=ivec2(gl_FragCoord.xy);
    if(uHard>0.) c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),uHard);
    if(uGloss>0.){
      float top=max(c.r,max(c.g,c.b)),grey=1.-min(1.,(top-min(c.r,min(c.g,c.b)))*2.2),facet=smoothstep(.22,.6,top)*grey*uGloss;
      ivec2 size=textureSize(uMirror,0);
      vec3 seen=texelFetch(uMirror,((here+ivec2(top*70.,top*130.))>>2)%size,0).rgb;
      c.rgb=mix(c.rgb,c.rgb*.45+seen*(.4+top*.55),facet);
    }
    vec3 light=texelFetch(uLight,here>>1,0).rgb;
    light=floor(light*5.+bayer(here)*.35+.2)/5.;
    vec3 near=min(light,.4),over=light-near;
    vec3 lit=c.rgb*(uAmbient+near*1.15)+near*c.rgb*c.rgb*.35,more=1.+over*(1.15+c.rgb*.35)/(uAmbient+near*1.15);
    c.rgb=min(lit*more/(1.+lit*(more-1.)),1.);
  }
  if(vFlash.a>0.){
    if(vFlash.rgb==vec3(0.)){
      float lift=0.;
${Array.from({ length: SPOTS }, (_, i) => `      lift=max(lift,struck(uStrike[${i}].xyz));`).join('\n')}
      c.rgb=min(c.rgb*(1.+lift*vFlash.a*.6)+c.rgb*c.rgb*lift*vFlash.a*.25,1.);
    } else c.rgb=mix(c.rgb,vFlash.rgb,vFlash.a);
  }
  oColor=vec4(c.rgb*c.a,c.a);
}`;

export class Layer {
  constructor(capacity = 256) {
    this.count = 0;
    this.shiftX = 0;
    this.shiftY = 0;
    this.alloc(capacity);
  }

  alloc(capacity) {
    const buffer = new ArrayBuffer(capacity * STRIDE), old = this.bytes;
    this.capacity = capacity;
    this.bytes = new Uint8Array(buffer);
    this.shorts = new Int16Array(buffer);
    this.words = new Uint32Array(buffer);
    if (old) this.bytes.set(old);
  }

  clear() {
    this.count = 0;
  }

  put(x, y, w, h, page, u, v, flags, alpha, tint, flash) {
    if (this.count === this.capacity) this.alloc(this.capacity * 2);
    const i = this.count++, s = i * 12, b = i * STRIDE, k = i * 6;
    this.shorts[s] = x + this.shiftX;
    this.shorts[s + 1] = y + this.shiftY;
    this.shorts[s + 2] = w;
    this.shorts[s + 3] = h;
    this.shorts[s + 4] = u;
    this.shorts[s + 5] = v;
    this.bytes[b + 12] = page;
    this.bytes[b + 13] = flags;
    this.bytes[b + 14] = alpha;
    this.bytes[b + 15] = 0;
    this.words[k + 4] = tint;
    this.words[k + 5] = flash;
  }

  frame(sprite, frame, x, y, flags = 0, tint = WHITE, flash = 0, alpha = 255) {
    if (!frame || frame.page < 0) return;
    const left = flags & FLIP ? x + sprite.px - frame.ox - frame.w : x - sprite.px + frame.ox, top = y - sprite.py + frame.oy;
    this.put(left, top, frame.w, frame.h, frame.page, frame.u, frame.v, flags, alpha, tint, flash);
  }

  sprite(sprite, index, x, y, flags = 0, tint = WHITE, flash = 0) {
    this.frame(sprite, sprite.frames[index], x, y, flags, tint, flash);
  }

  whole(sprite, index, x, y, flags = 0, alpha = 255) {
    this.frame(sprite, sprite.frames[index], x, y, flags, WHITE, 0, alpha);
    if (sprite.glow) this.frame(sprite, sprite.glow[index], x, y, flags & FLIP, WHITE, 0, alpha);
  }

  rect(x, y, w, h, tint, alpha = 255, flags = 0) {
    if (w > 0 && h > 0) this.put(x, y, w, h, 0, 0, 0, SOLID | flags, alpha, tint, 0);
  }

  outline(x, y, w, h, tint) {
    this.rect(x, y, w, 1, tint);
    this.rect(x, y + h - 1, w, 1, tint);
    this.rect(x, y + 1, 1, h - 2, tint);
    this.rect(x + w - 1, y + 1, 1, h - 2, tint);
  }

  line(x0, y0, x1, y1, tint, thick = 1, flags = 0, alpha = 255) {
    const dx = x1 - x0, dy = y1 - y0, half = thick >> 1;
    if (Math.abs(dy) >= Math.abs(dx)) {
      if (dy < 0) {
        this.line(x1, y1, x0, y0, tint, thick, flags, alpha);
        return;
      }
      const wide = Math.max(1, Math.round((thick * Math.hypot(dx, dy)) / (Math.abs(dy) || 1)));
      let y = Math.round(y0), run = null, start = y;
      for (; y <= Math.round(y1); y++) {
        const x = Math.round(x0 + (dy ? (y - y0) / dy : 0) * dx) - (wide >> 1);
        if (run === null) {
          run = x;
          start = y;
        } else if (x !== run) {
          this.rect(run, start, wide, y - start, tint, alpha, flags);
          run = x;
          start = y;
        }
      }
      this.rect(run, start, wide, y - start, tint, alpha, flags);
    } else {
      if (dx < 0) {
        this.line(x1, y1, x0, y0, tint, thick, flags, alpha);
        return;
      }
      let x = Math.round(x0), run = null, start = x;
      for (; x <= Math.round(x1); x++) {
        const y = Math.round(y0 + ((x - x0) / dx) * dy) - half;
        if (run === null) {
          run = y;
          start = x;
        } else if (y !== run) {
          this.rect(start, run, x - start, thick, tint, alpha, flags);
          run = y;
          start = x;
        }
      }
      this.rect(start, run, x - start, thick, tint, alpha, flags);
    }
  }
}

export class Batch {
  constructor(gpu, atlas) {
    const gl = gpu.gl;
    this.gpu = gpu;
    this.atlas = atlas;
    this.program = gpu.program('sprite', VERTEX, FRAGMENT, [...SHEETS, 'uLight', 'uMirror']);
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    this.size = 0;
    this.calls = 0;
    this.staging = new Uint8Array(1 << 16);
    this.set = { hard: NaN, gloss: NaN, w: 0, h: 0, x: 0, y: 0, red: NaN, green: NaN, blue: NaN };
    gpu.attributes(this.vao);
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
  }

  reserve(bytes) {
    const gl = this.gpu.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    if (bytes > this.size) {
      this.size = Math.max(bytes, 1 << 17) * 2;
      gl.bufferData(gl.ARRAY_BUFFER, this.size, gl.DYNAMIC_DRAW);
    }
  }

  upload(layers) {
    const gl = this.gpu.gl;
    let total = 0;
    for (const layer of layers) {
      layer.offset = total;
      total += layer.count * STRIDE;
    }
    if (total > this.staging.length) this.staging = new Uint8Array(total * 2);
    for (const layer of layers) if (layer.count) this.staging.set(layer.bytes.subarray(0, layer.count * STRIDE), layer.offset);
    this.reserve(total);
    if (total) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.staging, 0, total);
    this.struck = false;
  }

  dress(u, target, x, y, ambient, hard, gloss) {
    const { gl } = this.gpu, { set } = this, [red, green, blue] = ambient;
    if (hard !== set.hard) gl.uniform1f(u.uHard, (set.hard = hard));
    if (gloss !== set.gloss) gl.uniform1f(u.uGloss, (set.gloss = gloss));
    if (target.w !== set.w || target.h !== set.h) gl.uniform2f(u.uSize, (set.w = target.w), (set.h = target.h));
    if (x !== set.x || y !== set.y) gl.uniform2f(u.uOrigin, (set.x = x), (set.y = y));
    if (red !== set.red || green !== set.green || blue !== set.blue)
      gl.uniform3f(u.uAmbient, (set.red = red), (set.green = green), (set.blue = blue));
    if (!this.struck) gl.uniform4fv(u.uStrike, strikes.spots);
    this.struck = true;
  }

  draw(layers, target, { origin = 0, originY = origin, light, ambient = PLAIN, blend = 'over', hard = 0, gloss = 0, mirror = light }) {
    const first = Array.isArray(layers) ? layers[0] : layers, count = first === layers ? first.count : layers.reduce((n, layer) => n + layer.count, 0);
    if (!count) return;
    const { gpu } = this, { gl } = gpu, { units } = this.atlas, at = first.offset;
    this.dress(gpu.use(this.program), target, origin, originY, ambient, hard, gloss);
    for (let i = 0; i < units.length; i++) gpu.bind(i, units[i]);
    gpu.bind(units.length, light);
    gpu.bind(units.length + 1, mirror);
    gpu.blend(blend);
    gpu.attributes(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.vertexAttribIPointer(0, 4, gl.SHORT, STRIDE, at);
    gl.vertexAttribIPointer(1, 2, gl.UNSIGNED_SHORT, STRIDE, at + 8);
    gl.vertexAttribIPointer(2, 4, gl.UNSIGNED_BYTE, STRIDE, at + 12);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, STRIDE, at + 16);
    gl.vertexAttribPointer(4, 4, gl.UNSIGNED_BYTE, true, STRIDE, at + 20);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    this.calls++;
  }
}
