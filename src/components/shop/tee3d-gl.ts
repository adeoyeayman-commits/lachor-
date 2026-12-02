/**
 * Rendu WebGL de la visionneuse 3D.
 * Le devant et le dos détourés sont deux plans montés dos à dos ; entre eux, la tranche
 * du tissu est un vrai volume extrudé à partir du contour du T-shirt, éclairé selon l'angle.
 * Deux quadrilatères + une bande de triangles : léger, même sur un téléphone modeste.
 */

export type TeePose = {
  /** Rotation horizontale (degrés, comme le rotateY CSS de la version de secours) */
  ry: number;
  /** Inclinaison avant / arrière (degrés, comme le rotateX CSS) */
  rx: number;
  /** Flottement : -1 → 1 */
  bob: number;
  /** Balancement : -1 → 1 */
  sway: number;
};

export type TeeRenderer = {
  render: (pose: TeePose) => void;
  resize: () => void;
  destroy: () => void;
};

type Contour = { front: number[]; back: number[] };

const THICKNESS = 0.02; // épaisseur, en largeur d'image
const DIST = 3; // distance de la caméra
const FILL = 0.84; // largeur de l'image / largeur du canevas (à z = 0)
const LIFT = 0.036; // le T-shirt flotte un peu au-dessus du centre
const LIGHT = (() => {
  const v = [-0.45, 0.6, 0.75];
  const n = Math.hypot(...v);
  return v.map((x) => x / n);
})();

const FACE_VS = `
attribute vec2 aPos;
uniform mat4 uMVP;
uniform float uZ;
uniform float uFlip;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * uFlip + 0.5, 0.5 - aPos.y);
  gl_Position = uMVP * vec4(aPos, uZ, 1.0);
}`;

const FACE_FS = `
precision mediump float;
uniform sampler2D uTex;
uniform float uShade;
uniform float uGloss;
uniform float uGlossPos;
varying vec2 vUv;
void main() {
  vec4 t = texture2D(uTex, vUv);
  if (t.a < 0.004) discard;
  vec3 rgb = t.rgb * (1.0 - uShade);
  float d = (vUv.x + vUv.y * 0.35 - uGlossPos) / 0.13;
  rgb += vec3(exp(-d * d) * uGloss) * t.a;
  gl_FragColor = vec4(rgb, t.a);
}`;

const WALL_VS = `
attribute vec3 aPos;
attribute vec3 aNrm;
uniform mat4 uMVP;
uniform mat4 uRot;
uniform vec3 uLight;
varying float vLight;
void main() {
  vec3 n = normalize((uRot * vec4(aNrm, 0.0)).xyz);
  vLight = 0.5 + 0.6 * max(dot(n, uLight), 0.0) + 0.15 * max(n.z, 0.0);
  gl_Position = uMVP * vec4(aPos, 1.0);
}`;

const WALL_FS = `
precision mediump float;
uniform vec3 uEdge;
varying float vLight;
void main() {
  gl_FragColor = vec4(min(uEdge * vLight, vec3(1.0)), 1.0);
}`;

type Mat = Float32Array;
const mul = (a: Mat, b: Mat): Mat => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  return o;
};
const ident = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
const rotX = (a: number) => {
  const c = Math.cos(a), s = Math.sin(a), m = ident();
  m[5] = c; m[6] = s; m[9] = -s; m[10] = c;
  return m;
};
const rotY = (a: number) => {
  const c = Math.cos(a), s = Math.sin(a), m = ident();
  m[0] = c; m[2] = -s; m[8] = s; m[10] = c;
  return m;
};
const rotZ = (a: number) => {
  const c = Math.cos(a), s = Math.sin(a), m = ident();
  m[0] = c; m[1] = s; m[4] = -s; m[5] = c;
  return m;
};
const trans = (x: number, y: number, z: number) => {
  const m = ident();
  m[12] = x; m[13] = y; m[14] = z;
  return m;
};
const persp = (fovy: number, near: number, far: number) => {
  const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
  m[0] = f; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = (2 * far * near) / (near - far);
  return m;
};

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image introuvable : ${src}`));
    img.src = src;
  });

/** Bande de triangles de la tranche : devant[i] (z = +e/2) relié à dos[i] (z = −e/2) */
function buildWall(c: Contour) {
  const n = c.front.length / 2;
  const half = THICKNESS / 2;
  const data = new Float32Array((n + 1) * 2 * 6);
  let o = 0;
  for (let k = 0; k <= n; k++) {
    const i = k % n;
    const prev = (i - 1 + n) % n;
    const next = (i + 1) % n;
    // Normale sortante (contour dans le sens trigonométrique)
    const tx = c.front[next * 2] - c.front[prev * 2];
    const ty = c.front[next * 2 + 1] - c.front[prev * 2 + 1];
    const len = Math.hypot(tx, ty) || 1;
    const nx = ty / len;
    const ny = -tx / len;
    data.set([c.front[i * 2], c.front[i * 2 + 1], half, nx, ny, 0], o);
    o += 6;
    data.set([c.back[i * 2], c.back[i * 2 + 1], -half, nx, ny, 0], o);
    o += 6;
  }
  return { data, count: (n + 1) * 2 };
}

/**
 * Crée le rendu. Rejette si WebGL n'est pas disponible ou si un fichier ne charge pas :
 * la visionneuse passe alors à sa version CSS.
 */
export async function createTeeRenderer(
  canvas: HTMLCanvasElement,
  opts: { front: string; back: string; contour: string; edge: string; dark: boolean },
): Promise<TeeRenderer> {
  const attrs: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: true, depth: true };
  const gl2 = canvas.getContext("webgl2", attrs);
  const gl = (gl2 ?? canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;
  if (!gl) throw new Error("WebGL indisponible");

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()!;
    gl.attachShader(p, shader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, shader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
    return p;
  };

  const [frontImg, backImg, contour] = await Promise.all([
    loadImage(opts.front),
    loadImage(opts.back),
    fetch(opts.contour).then((r) => {
      if (!r.ok) throw new Error(`Contour introuvable : ${opts.contour}`);
      return r.json() as Promise<Contour>;
    }),
  ]);
  if (gl.isContextLost()) throw new Error("Contexte WebGL perdu");
  if (!contour.front?.length || contour.front.length !== contour.back?.length) throw new Error("Contour invalide");

  // Faces
  const face = program(FACE_VS, FACE_FS);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const fPos = gl.getAttribLocation(face, "aPos");
  const fu = (n: string) => gl.getUniformLocation(face, n);
  const uMVP = fu("uMVP"), uZ = fu("uZ"), uFlip = fu("uFlip");
  const uShade = fu("uShade"), uGloss = fu("uGloss"), uGlossPos = fu("uGlossPos");

  // Tranche
  const wall = program(WALL_VS, WALL_FS);
  const wallGeo = buildWall(contour);
  const wallBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, wallBuf);
  gl.bufferData(gl.ARRAY_BUFFER, wallGeo.data, gl.STATIC_DRAW);
  const wPos = gl.getAttribLocation(wall, "aPos");
  const wNrm = gl.getAttribLocation(wall, "aNrm");
  const wu = (n: string) => gl.getUniformLocation(wall, n);
  const wMVP = wu("uMVP"), wRot = wu("uRot"), wLight = wu("uLight"), wEdge = wu("uEdge");

  const texture = (img: HTMLImageElement) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (gl2) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    return t;
  };
  const texFront = texture(frontImg);
  const texBack = texture(backImg);

  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);
  gl.depthFunc(gl.LESS);

  const edge = hexToRgb(opts.edge);
  const glossStrength = opts.dark ? 0.2 : 0.13;
  const proj = persp(2 * Math.atan(0.5 / FILL / DIST), 0.1, 20);
  const view = trans(0, 0, -DIST);
  const half = THICKNESS / 2;

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();

  const drawFace = (tex: WebGLTexture | null, z: number, flip: number, shade: number, glossPos: number, mvp: Mat) => {
    gl.useProgram(face);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(fPos);
    gl.vertexAttribPointer(fPos, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(uMVP, false, mvp);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1f(uZ, z);
    gl.uniform1f(uFlip, flip);
    gl.uniform1f(uShade, shade);
    gl.uniform1f(uGloss, glossStrength);
    gl.uniform1f(uGlossPos, glossPos);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const render = ({ ry, rx, bob, sway }: TeePose) => {
    const ay = (ry * Math.PI) / 180;
    const ax = (-rx * Math.PI) / 180; // repère WebGL : y vers le haut
    const rot = mul(rotZ((-sway * 1.4 * Math.PI) / 180), mul(rotX(ax), rotY(ay)));
    const model = mul(trans(0, LIFT - bob * 0.022, 0), rot);
    const mvp = mul(mul(proj, view), model);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const c = Math.cos(ay);
    const frontFacing = Math.cos(ax) * c >= 0;
    const sweep = (((ry % 360) + 360) % 360) / 360;
    const shadeFront = Math.min(0.5, Math.max(0, (1 - c) * 0.32));
    const shadeBack = Math.min(0.5, Math.max(0, (1 + c) * 0.32));
    const drawFront = () => drawFace(texFront, half, 1, shadeFront, sweep * 3 - 1, mvp);
    const drawBack = () => drawFace(texBack, -half, -1, shadeBack, 2 - sweep * 3, mvp);

    // 1. Face cachée (fondue), 2. tranche opaque avec profondeur, 3. face visible par-dessus
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    if (frontFacing) drawBack();
    else drawFront();

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(wall);
    gl.bindBuffer(gl.ARRAY_BUFFER, wallBuf);
    gl.enableVertexAttribArray(wPos);
    gl.enableVertexAttribArray(wNrm);
    gl.vertexAttribPointer(wPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(wNrm, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(wMVP, false, mvp);
    gl.uniformMatrix4fv(wRot, false, rot);
    gl.uniform3f(wLight, LIGHT[0], LIGHT[1], LIGHT[2]);
    gl.uniform3f(wEdge, edge[0], edge[1], edge[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, wallGeo.count);
    gl.disableVertexAttribArray(wNrm);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    if (frontFacing) drawFront();
    else drawBack();
  };

  return {
    render,
    resize,
    destroy: () => {
      gl.deleteTexture(texFront);
      gl.deleteTexture(texBack);
      gl.deleteBuffer(quad);
      gl.deleteBuffer(wallBuf);
      gl.deleteProgram(face);
      gl.deleteProgram(wall);
    },
  };
}
