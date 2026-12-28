const NO_WEBGL = 'Storm Atlas needs WebGL 2 to draw. Please update your browser, or turn on hardware acceleration in its settings.';

export class Gpu {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error(NO_WEBGL);
    this.gl = gl;
    this.canvas = canvas;
    this.programs = [];
    this.reset();
  }

  reset() {
    const gl = this.gl;
    this.programs.length = 0;
    this.bound = [];
    this.current = this.vao = this.mixed = null;
    this.fbo = undefined;
    this.vw = this.vh = -1;
    this.unit = -1;
    this.empty = gl.createVertexArray();
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DITHER);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  }

  program(name, vertex, fragment, samplers = []) {
    const gl = this.gl, id = gl.createProgram();
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(
        shader,
        '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp sampler2DArray;\n' + source,
      );
      gl.compileShader(shader);
      gl.attachShader(id, shader);
      return shader;
    });
    gl.linkProgram(id);
    const program = { name, id, shaders, samplers, u: {} };
    this.programs.push(program);
    return program;
  }

  link(list = this.programs) {
    const gl = this.gl;
    for (const program of list) {
      if (program.ready) continue;
      if (!gl.getProgramParameter(program.id, gl.LINK_STATUS) && !gl.isContextLost()) {
        const log =
          program.shaders
            .map(s => gl.getShaderInfoLog(s))
            .filter(Boolean)
            .join('\n') || gl.getProgramInfoLog(program.id);
        throw new Error('Shader ' + program.name + ': ' + log);
      }
      for (const shader of program.shaders) gl.deleteShader(shader);
      const count = gl.getProgramParameter(program.id, gl.ACTIVE_UNIFORMS) || 0;
      for (let i = 0; i < count; i++) {
        const { name } = gl.getActiveUniform(program.id, i);
        program.u[name.replace('[0]', '')] = gl.getUniformLocation(program.id, name);
      }
      gl.useProgram(program.id);
      this.current = program;
      program.samplers.forEach((sampler, unit) => gl.uniform1i(program.u[sampler] ?? null, unit));
      program.ready = true;
    }
  }

  use(program, ...textures) {
    if (!program.ready) this.link([program]);
    if (this.current !== program) {
      this.gl.useProgram(program.id);
      this.current = program;
    }
    for (let i = 0; i < textures.length; i++) this.bind(i, textures[i]);
    return program.u;
  }

  bind(unit, texture) {
    if (this.bound[unit] === texture.id) return;
    const gl = this.gl;
    if (this.unit !== unit) gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(texture.layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, texture.id);
    this.unit = unit;
    this.bound[unit] = texture.id;
  }

  attributes(vao) {
    if (this.vao === vao) return;
    this.gl.bindVertexArray(vao);
    this.vao = vao;
  }

  texture(w, h, { data = null, layers = 0, linear = false, exact = false } = {}) {
    const gl = this.gl, id = gl.createTexture(), kind = layers ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, texture = { id, w, h, layers };
    this.bind(0, texture);
    if (layers) gl.texStorage3D(kind, 1, gl.RGBA8, w, h, layers);
    else gl.texStorage2D(kind, 1, exact ? gl.RGBA32F : gl.RGBA8, w, h);
    const filter = linear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (data) {
      if (layers) data.forEach((d, i) => gl.texSubImage3D(kind, 0, 0, 0, i, w, h, 1, gl.RGBA, gl.UNSIGNED_BYTE, d));
      else gl.texSubImage2D(kind, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
    }
    return texture;
  }

  list(texture, row, data) {
    const gl = this.gl;
    this.bind(0, texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, data.length / 4, 1, gl.RGBA, gl.FLOAT, data);
  }

  leaf(texture, layer, image) {
    const gl = this.gl;
    this.bind(0, texture);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, texture.w, texture.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, image);
  }

  target(w, h, options) {
    const gl = this.gl, texture = this.texture(w, h, options);
    texture.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, texture.fbo);
    this.fbo = texture.fbo;
    gl.clearColor(0, 0, 0, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture.id, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return texture;
  }

  free(texture) {
    if (!texture) return;
    if (texture.fbo) {
      if (this.fbo === texture.fbo) this.fbo = undefined;
      this.gl.deleteFramebuffer(texture.fbo);
    }
    this.gl.deleteTexture(texture.id);
  }

  into(target, clear) {
    const gl = this.gl, fbo = target ? target.fbo : null;
    if (fbo !== this.fbo) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      this.fbo = fbo;
    }
    const w = target ? target.w : this.canvas.width, h = target ? target.h : this.canvas.height;
    if (w !== this.vw || h !== this.vh) {
      gl.viewport(0, 0, w, h);
      this.vw = w;
      this.vh = h;
    }
    if (clear) {
      gl.clearColor(clear[0], clear[1], clear[2], clear[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }

  answers() {
    const gl = this.gl, pixel = new Uint8Array(4);
    this.into(null, [0.04, 0.05, 0.1, 1]);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    return gl.isContextLost() || pixel[2] > 0;
  }

  copy(from, to, x = 0, y = 0) {
    const gl = this.gl, { w, h } = from;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to.fbo);
    gl.blitFramebuffer(0, 0, w, h, x, y, x + w, y + h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fbo);
    this.fbo = to.fbo;
  }

  blend(mode) {
    if (mode === this.mixed) return;
    const gl = this.gl;
    this.mixed = mode;
    if (mode === 'none') {
      gl.disable(gl.BLEND);
      return;
    }
    gl.enable(gl.BLEND);
    gl.blendEquation(mode === 'min' ? gl.MIN : mode === 'max' ? gl.MAX : gl.FUNC_ADD);
    if (mode === 'over') gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else if (mode === 'times') gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    else gl.blendFunc(gl.ONE, gl.ONE);
  }

  fill() {
    this.attributes(this.empty);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
  }
}

export const FULLSCREEN = `
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
export const chosen = (name, list, count) => `
vec3 ${name}(int i){ return ${Array.from({ length: count - 1 }, (_, i) => `i<${i + 1}?${list}[${i}]:`).join('')}${list}[${count - 1}]; }`;
