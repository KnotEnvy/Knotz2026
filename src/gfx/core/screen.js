import { FULLSCREEN } from './gl.js';

const PRESENT = `
uniform sampler2D uImage;
uniform vec4 uField;
uniform vec4 uSource;
uniform vec2 uWindow;
uniform vec4 uFlash;
uniform float uDusk;
out vec4 oColor;
void main(){
  vec2 at=vec2(gl_FragCoord.x,uWindow.y-gl_FragCoord.y);
  vec2 k=(at-uField.xy)/uField.zw;
  if(k.x<0.||k.y<0.||k.x>=1.||k.y>=1.) discard;
  vec2 p=uSource.xy+k*uSource.zw,scale=uField.zw/uSource.zw;
  vec2 cell=floor(p),f=p-cell;
  vec2 soft=clamp(f*scale,0.,.5)+clamp((f-1.)*scale+.5,0.,.5);
  vec3 c=scale==floor(scale)?texelFetch(uImage,ivec2(cell),0).rgb:textureLod(uImage,(cell+soft)/vec2(textureSize(uImage,0)),0.).rgb;
  if(uDusk>0.){
    float k=dot(c,vec3(.3,.55,.15))*4.6;
    vec3 night=vec3(.039,.047,.102),low=vec3(.067,.086,.173),mid=vec3(.102,.133,.243),high=vec3(.149,.196,.329),top=vec3(.188,.282,.478);
    c=k<.5?night:k<1.2?low:k<2.?mid:k<3.1?high:top;
  }
  oColor=vec4(mix(c,uFlash.rgb,uFlash.a),1.);
}`;

const ZERO_FLASH = [0, 0, 0, 0];

export class Screen {
  constructor(canvas) {
    this.canvas = canvas;
    this.field = { x: 0, y: 0, w: 1, h: 1 };
    this.scale = 1;
    this._beside = [];
    this._single = [[0, 0, 0, 0]];
  }

  build(gpu) {
    this.gpu = gpu;
    this.program = gpu.program('present', FULLSCREEN, PRESENT, ['uImage']);
  }

  fit(box, w, h) {
    const ratio = Math.min(globalThis.devicePixelRatio || 1, 4), canvas = this.canvas;
    const wide = Math.max(1, Math.round(canvas.clientWidth * ratio)), tall = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide;
      canvas.height = tall;
    }
    this.scale = box.scale;
    this.around = { x: box.x, y: box.y, w: box.w, h: box.h };
    Object.assign(this.field, {
      x: Math.round(box.x * box.scale),
      y: Math.round(box.y * box.scale),
      w: Math.round(w * box.scale),
      h: Math.round(h * box.scale),
    });
    const { x, y, w: fw, h: fh } = this.field, { width, height } = canvas, left = Math.max(0, x), right = Math.min(width, x + fw),
      top = Math.max(0, y), bottom = Math.min(height, y + fh);
    this._beside = [
      [0, 0, left, height], [right, 0, width - right, height], [left, 0, right - left, top], [left, bottom, right - left, height - bottom],
    ].filter(r => r[2] > 0 && r[3] > 0);
  }

  beside() {
    return this._beside;
  }

  show(image, field, source, flash = ZERO_FLASH, dusk = 0, parts = null) {
    const { gpu, canvas } = this, gl = gpu.gl;
    gpu.into(null);
    gpu.blend('none');
    const u = gpu.use(this.program, image);
    gl.uniform4f(u.uField, field.x, field.y, field.w, field.h);
    gl.uniform4f(u.uSource, source.x, source.y, source.w, source.h);
    gl.uniform2f(u.uWindow, canvas.width, canvas.height);
    gl.uniform4fv(u.uFlash, flash);
    gl.uniform1f(u.uDusk, dusk);
    gl.enable(gl.SCISSOR_TEST);
    let rects = parts;
    if (!rects) {
      const r = this._single[0];
      r[0] = field.x; r[1] = field.y; r[2] = field.w; r[3] = field.h;
      rects = this._single;
    }
    for (let i = 0; i < rects.length; i++) {
      const [x, y, w, h] = rects[i];
      const left = Math.max(0, Math.floor(x)), top = Math.max(0, Math.floor(y)), right = Math.min(canvas.width, Math.ceil(x + w)),
        bottom = Math.min(canvas.height, Math.ceil(y + h));
      if (right <= left || bottom <= top) continue;
      gl.scissor(left, canvas.height - bottom, right - left, bottom - top);
      gpu.fill();
    }
    gl.disable(gl.SCISSOR_TEST);
  }
}
