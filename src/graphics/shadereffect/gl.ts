// Runs Qt-style (Vulkan GLSL 440) ShaderEffect shaders in WebGL 2, after a mechanical
// translation, so the preview uses the very shader text shown in the code tabs.

/** Qt's GLSL 440 → GLSL ES 3.00: drop layout qualifiers and flatten the uniform block. */
export function toWebGL(src: string): string {
  let s = src.replace(/#version\s+440/, '#version 300 es\nprecision highp float;');
  s = s.replace(/uniform\s+\w+\s*\{([^}]*)\}\s*;/, (_, body: string) =>
    body
      .split('\n')
      .map((l) => l.replace(/\/\/.*$/, '').trim())
      .join(' ')
      .split(';')
      .map((m) => m.trim())
      .filter(Boolean)
      .map((m) => `uniform ${m};`)
      .join('\n'),
  );
  s = s.replace(/layout\s*\([^)]*\)\s*/g, '');
  return s;
}

const DEFAULT_VERT = `#version 300 es
in vec4 qt_Vertex;
in vec2 qt_MultiTexCoord0;
out vec2 qt_TexCoord0;
uniform mat4 qt_Matrix;
void main() {
    qt_TexCoord0 = qt_MultiTexCoord0;
    gl_Position = qt_Matrix * qt_Vertex;
}`;

export type Uniform = number | number[];

export interface Effect {
  /** Item rectangle on the 640 × 400 stage. */
  x: number; y: number; w: number; h: number;
  vert?: string;
  frag: string;
  mesh?: [number, number];
}

export class Renderer {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram | null = null;
  vbo: WebGLBuffer;
  ibo: WebGLBuffer;
  count = 0;
  textures = new Map<string, WebGLTexture>();
  error = '';
  private dpr: number;

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, antialias: true });
    if (!gl) throw new Error('WebGL 2 is not available in this browser.');
    this.gl = gl;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = 640 * this.dpr;
    canvas.height = 400 * this.dpr;
    this.vbo = gl.createBuffer()!;
    this.ibo = gl.createBuffer()!;
  }

  setEffect(e: Effect) {
    const gl = this.gl;
    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'compile error');
      return sh;
    };
    try {
      const p = gl.createProgram()!;
      gl.attachShader(p, compile(gl.VERTEX_SHADER, e.vert ? toWebGL(e.vert) : DEFAULT_VERT));
      gl.attachShader(p, compile(gl.FRAGMENT_SHADER, toWebGL(e.frag)));
      gl.bindAttribLocation(p, 0, 'qt_Vertex');
      gl.bindAttribLocation(p, 1, 'qt_MultiTexCoord0');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link error');
      this.prog = p;
      this.error = '';
    } catch (err) {
      this.error = String(err);
      this.prog = null;
    }
    this.setMesh(e, e.mesh ?? [1, 1]);
  }

  /** A GridMesh: (cols + 1) × (rows + 1) vertices in item pixels, with texture coords. */
  setMesh(e: Effect, [cols, rows]: [number, number]) {
    const gl = this.gl;
    const v: number[] = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) v.push((i / cols) * e.w, (j / rows) * e.h, i / cols, j / rows);
    const idx: number[] = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    this.count = idx.length;
  }

  texture(name: string, source: HTMLCanvasElement) {
    const gl = this.gl;
    let t = this.textures.get(name);
    if (!t) {
      t = gl.createTexture()!;
      this.textures.set(name, t);
    }
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  draw(e: Effect, uniforms: Record<string, Uniform>, samplers: string[], wireframe = false) {
    const gl = this.gl;
    gl.viewport(0, 0, 640 * this.dpr, 400 * this.dpr);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.prog) return;
    gl.useProgram(this.prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    // qt_Matrix: item pixels → clip space, y down, like Qt's.
    const m = [2 / 640, 0, 0, 0, 0, -2 / 400, 0, 0, 0, 0, 1, 0, -1 + (2 * e.x) / 640, 1 - (2 * e.y) / 400, 0, 1];
    const all: Record<string, Uniform> = { qt_Matrix: m, qt_Opacity: 1, ...uniforms };
    const n = gl.getProgramParameter(this.prog, gl.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(this.prog, i)!;
      const loc = gl.getUniformLocation(this.prog, info.name);
      if (info.type === gl.SAMPLER_2D) continue;
      const val = all[info.name];
      if (val === undefined) continue;
      const a = Array.isArray(val) ? val : [val];
      switch (info.type) {
        case gl.FLOAT: gl.uniform1f(loc, a[0]); break;
        case gl.FLOAT_VEC2: gl.uniform2f(loc, a[0], a[1]); break;
        case gl.FLOAT_VEC4: gl.uniform4f(loc, a[0], a[1], a[2], a[3]); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(loc, false, a); break;
      }
    }
    samplers.forEach((name, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures.get(name) ?? null);
      gl.uniform1i(gl.getUniformLocation(this.prog!, name), unit);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    void wireframe;
  }
}
