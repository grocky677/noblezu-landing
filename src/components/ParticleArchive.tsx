import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

const BANDS = 64;
const IMG_W = 1280;
const IMG_H = 720;
const PLINTH_X = 640;
const PLINTH_Y = 528;

const VERT = `#version 300 es
layout(location=0) in vec4 aFurnace;
layout(location=1) in vec4 aCondenser;
uniform float uMorph;
uniform float uTime;
uniform vec2 uPlinth;
uniform vec2 uRes;
uniform float uScale;
uniform vec2 uTrail[16];
uniform float uWeight[16];
uniform float uMirror;
uniform float uGlow;
uniform float uDpr;
out float vAo;
out float vGlow;

vec3 curl(vec3 p) {
  float n = fract(sin(dot(p, vec3(127.1, 311.7, 74.7)) + uTime * 0.7) * 43758.5453);
  float m = fract(n * 13.37);
  return vec3(n - 0.5, m - 0.5, fract(n * 7.13) - 0.5);
}

void main() {
  float m = smoothstep(0.0, 1.0, uMorph);
  vec3 p = mix(aFurnace.xyz, aCondenser.xyz, m);
  float ao = mix(aFurnace.w, aCondenser.w, m);
  float yaw = sin(uTime * 0.55) * 0.16;
  float cy = cos(yaw);
  float sy = sin(yaw);
  p.xz = mat2(cy, sy, -sy, cy) * p.xz;

  float id = float(gl_VertexID);
  float grain = fract(sin(id * 12.9898) * 43758.5453);
  if (grain < 0.01) {
    p.y += sin(uTime * 0.85 + id) * 0.045;
    p.x += cos(uTime * 0.62 + id * 0.17) * 0.03;
  }

  vec2 screen = uPlinth + vec2(p.x, -p.y) * uScale;
  vec2 pull = vec2(0.0);
  for (int i = 0; i < 16; i++) {
    vec2 d = screen - uTrail[i];
    float inf = exp(-dot(d, d) / (2.0 * 96.0 * 96.0)) * uWeight[i];
    pull += (vec2(-d.y, d.x) * 1.35 + d * 0.72) * inf;
  }
  float mag = length(pull);
  vec3 cn = curl(p * 3.1 + vec3(uTime * 0.22, 0.0, uTime * 0.09));
  float kick = mag / max(uScale, 1.0);
  p.x += pull.x * 7.5 / max(uScale, 1.0) + cn.x * kick * 18.0;
  p.z += cn.z * kick * 14.0;
  p.y += -pull.y * 5.5 / max(uScale, 1.0) + cn.y * kick * 10.0;

  float py = p.y;
  if (uMirror > 0.5) py = -p.y * 0.1;
  vec2 sp = uPlinth + vec2(p.x, -py) * uScale;
  gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);
  float size = (2.05 + ao * 1.55) * uGlow;
  gl_PointSize = clamp(size * uDpr, 1.1, 12.0);
  vAo = ao;
  vGlow = mag;
}
`;

const FRAG = `#version 300 es
precision highp float;
in float vAo;
in float vGlow;
uniform float uAlpha;
uniform float uMirror;
out vec4 frag;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = dot(q, q);
  if (r > 1.0) discard;
  float core = exp(-r * 11.0);
  float halo = exp(-r * 2.4);
  float light = (0.35 + 0.65 * vAo) * (core * 0.9 + halo * 0.45);
  light *= 1.0 + vGlow * 0.15;
  vec3 color = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.97, 0.92), vAo);
  if (uMirror > 0.5) {
    frag = vec4(color * light, light * uAlpha * 0.28 * (1.0 - r));
  } else {
    frag = vec4(color * light, light * uAlpha);
  }
}
`;

const SHADOW_VERT = `#version 300 es
layout(location=0) in vec2 aCorner;
uniform vec2 uPlinth;
uniform vec2 uRes;
uniform vec2 uRadius;
out vec2 vCorner;
void main() {
  vCorner = aCorner;
  vec2 p = uPlinth + aCorner * uRadius;
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

const SHADOW_FRAG = `#version 300 es
precision highp float;
in vec2 vCorner;
out vec4 frag;
void main() {
  float r = dot(vCorner, vCorner);
  float pool = exp(-r * 1.15) * 0.28;
  float contact = exp(-r * 5.5) * 0.62;
  vec3 color = mix(vec3(0.02, 0.03, 0.05), vec3(0.85, 0.91, 1.0), pool);
  frag = vec4(color, clamp(contact + pool * 0.35, 0.0, 0.72));
}
`;

const DUST_VERT = `#version 300 es
uniform float uTime;
uniform vec2 uPlinth;
uniform vec2 uRes;
uniform float uScale;
void main() {
  float id = float(gl_VertexID);
  float life = fract(id * 0.013 + uTime * 0.045);
  float y = mix(1.55, 0.02, life);
  float ang = id * 2.399 + uTime * 0.15;
  float rad = (0.05 + fract(id * 0.17) * 0.42) * (0.25 + y * 0.55);
  vec2 sp = uPlinth + vec2(cos(ang) * rad, -y) * uScale;
  gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);
  gl_PointSize = 1.4 + fract(id * 0.31) * 1.6;
}
`;

const DUST_FRAG = `#version 300 es
precision highp float;
out vec4 frag;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r = dot(q, q);
  if (r > 1.0) discard;
  float a = exp(-r * 4.0) * 0.45;
  frag = vec4(vec3(0.9, 0.93, 1.0), a);
}
`;

function rand(i: number) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

type Point = { x: number; y: number; z: number; ao: number };

function resample(raw: Point[], count: number) {
  const bins: Point[][] = Array.from({ length: BANDS }, () => []);
  const y0 = 0;
  const y1 = 1.78;
  for (const point of raw) {
    let band = Math.floor(((point.y - y0) / (y1 - y0)) * BANDS);
    if (band < 0) band = 0;
    if (band >= BANDS) band = BANDS - 1;
    bins[band].push(point);
  }
  for (const bin of bins) bin.sort((a, b) => a.x - b.x || a.z - b.z);
  let nearest = bins.find((bin) => bin.length > 0) ?? [{ x: 0, y: 0.4, z: 0, ao: 0.5 }];
  for (let band = 0; band < BANDS; band += 1) {
    if (bins[band].length) nearest = bins[band];
    else bins[band] = nearest;
  }
  nearest = bins[BANDS - 1];
  for (let band = BANDS - 1; band >= 0; band -= 1) {
    if (bins[band].length) nearest = bins[band];
    else bins[band] = nearest;
  }
  const per = Math.max(8, Math.floor(count / BANDS));
  const data = new Float32Array(BANDS * per * 4);
  let offset = 0;
  for (let band = 0; band < BANDS; band += 1) {
    const bin = bins[band];
    for (let i = 0; i < per; i += 1) {
      const point = bin[Math.min(bin.length - 1, Math.floor((i / per) * bin.length))];
      data[offset++] = point.x;
      data[offset++] = point.y;
      data[offset++] = point.z;
      data[offset++] = point.ao;
    }
  }
  return { data, count: BANDS * per };
}

function buildFurnace(count: number) {
  const raw: Point[] = [];
  const extra = Math.floor(count * 1.6);
  for (let i = 0; i < extra; i += 1) {
    const part = rand(i + 4);
    const u = rand(i + 1);
    const v = rand(i + 2);
    let x = 0;
    let y = 0;
    let z = 0;
    let ao = 0.7;
    if (part < 0.58) {
      const face = Math.floor(rand(i + 8) * 5);
      const width = 0.46;
      const depth = 0.34;
      const height = 1.2;
      if (face === 0) {
        x = (u - 0.5) * width * 2;
        y = v * height;
        z = depth;
      } else if (face === 1) {
        x = (u - 0.5) * width * 2;
        y = v * height;
        z = -depth;
      } else if (face === 2) {
        x = -width;
        y = v * height;
        z = (u - 0.5) * depth * 2;
      } else if (face === 3) {
        x = width;
        y = v * height;
        z = (u - 0.5) * depth * 2;
      } else {
        x = (u - 0.5) * width * 2;
        y = height;
        z = (v - 0.5) * depth * 2;
      }
      if (face === 0 && y < 0.3 && Math.sin(y * 86) > 0.15) continue;
      const dx = x;
      const dy = y - 0.78;
      if (face === 0 && dx * dx + dy * dy < 0.011) continue;
      ao = 0.42 + 0.5 * (y / height) + (face === 0 ? 0.12 : 0);
      if (Math.abs(x) > width * 0.92 || y < 0.08) ao *= 0.72;
    } else if (part < 0.76) {
      const face = Math.floor(rand(i + 12) * 4);
      const width = 0.52;
      const depth = 0.28;
      y = 1.2 + v * 0.28;
      if (face === 0) {
        x = (u - 0.5) * width * 2;
        z = depth;
      } else if (face === 1) {
        x = (u - 0.5) * width * 2;
        z = -depth;
      } else if (face === 2) {
        x = -width;
        z = (u - 0.5) * depth * 2;
      } else {
        x = width;
        z = (u - 0.5) * depth * 2;
      }
      ao = 0.88;
    } else if (part < 0.9) {
      const angle = u * Math.PI * 2;
      x = 0.6 + Math.cos(angle) * 0.07;
      z = Math.sin(angle) * 0.07;
      y = 0.7 + v * 1.02;
      ao = 0.62 + 0.35 * Math.max(0, Math.cos(angle));
    } else {
      const angle = u * Math.PI * 2;
      const radius = 0.1 + v * 0.025;
      x = Math.cos(angle) * radius;
      y = 0.78 + Math.sin(angle) * radius * 0.72;
      z = 0.35;
      ao = 0.96;
    }
    raw.push({ x, y, z, ao });
  }
  return resample(raw, count);
}

function buildCondenser(count: number) {
  const raw: Point[] = [];
  const extra = Math.floor(count * 1.6);
  for (let i = 0; i < extra; i += 1) {
    const part = rand(i + 5);
    const u = rand(i + 2);
    const v = rand(i + 3);
    let x = 0;
    let y = 0;
    let z = 0;
    let ao = 0.75;
    if (part < 0.72) {
      const angle = u * Math.PI * 2;
      const radius = 0.5;
      const oct = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
      const blend = 0.72 + 0.28 * Math.cos((angle - oct) * 4);
      x = Math.cos(angle) * radius * blend;
      z = Math.sin(angle) * radius * blend;
      y = v * 0.96;
      const louver = Math.sin(y * 70);
      if (louver > 0.55) continue;
      ao = 0.5 + 0.4 * Math.max(0, Math.cos(angle)) + (louver < -0.2 ? 0.1 : 0);
    } else if (part < 0.9) {
      const ring = Math.floor(u * 5);
      const angle = v * Math.PI * 2;
      const radius = 0.08 + ring * 0.09;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = 0.98;
      ao = 0.92;
    } else {
      const t = v;
      x = 0.52 + t * 0.28;
      y = 0.42 + Math.sin(t * 6.0) * 0.04;
      z = 0.18;
      ao = 0.8;
      raw.push({ x, y, z, ao });
      raw.push({ x: x * 0.2, y: y + 0.16, z: -0.22, ao: 0.74 });
      continue;
    }
    raw.push({ x, y, z, ao });
  }
  return resample(raw, count);
}

function coverPoint(boxW: number, boxH: number) {
  const scale = Math.max(boxW / IMG_W, boxH / IMG_H);
  const ox = (boxW - IMG_W * scale) / 2;
  const oy = (boxH - IMG_H * scale) / 2;
  return {
    x: ox + PLINTH_X * scale,
    y: oy + PLINTH_Y * scale,
    scale,
  };
}

function particleBudget() {
  const mobile = window.matchMedia("(max-width: 800px)").matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile) return cores >= 8 ? 48000 : 28000;
  return cores >= 8 ? 196608 : 98304;
}

export function ParticleArchive() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(0);
  const [label, setLabel] = useState("FURNACE");
  const modeRef = useRef(0);
  modeRef.current = mode;

  useEffect(() => {
    setLabel(mode === 0 ? "FURNACE" : "CONDENSER");
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      premultipliedAlpha: false,
    });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("shader");
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(shader) || "compile");
      }
      return shader;
    };
    const link = (vs: string, fs: string) => {
      const program = gl.createProgram();
      if (!program) throw new Error("program");
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "link");
      }
      return program;
    };

    let program: WebGLProgram;
    let shadow: WebGLProgram;
    let dust: WebGLProgram;
    try {
      program = link(VERT, FRAG);
      shadow = link(SHADOW_VERT, SHADOW_FRAG);
      dust = link(DUST_VERT, DUST_FRAG);
    } catch (error) {
      console.error("Jet visual engine failed to start", error);
      return;
    }

    const renderer = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = renderer ? String(gl.getParameter(renderer.UNMASKED_RENDERER_WEBGL)) : "";
    const software = /swiftshader|llvmpipe|softpipe|software/i.test(gpu);
    const budget = software ? 40960 : particleBudget();
    const furnace = buildFurnace(budget);
    const condenser = buildCondenser(furnace.count);
    const count = Math.min(furnace.count, condenser.count);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const packed = new Float32Array(count * 8);
    for (let i = 0; i < count; i += 1) {
      packed.set(furnace.data.subarray(i * 4, i * 4 + 4), i * 8);
      packed.set(condenser.data.subarray(i * 4, i * 4 + 4), i * 8 + 4);
    }
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);
    gl.useProgram(program);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const trail = new Float32Array(32);
    const weights = new Float32Array(16);
    let width = 1;
    let height = 1;
    let dpr = 1;
    let plinthX = 0;
    let plinthY = 0;
    let modelScale = 180;
    let morph = 0;
    let alive = true;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    let logged = false;
    const pointer = { x: 0, y: 0, inside: false };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, software ? 1 : 1.5);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const spot = coverPoint(width, height);
      plinthX = spot.x;
      plinthY = spot.y;
      modelScale = Math.min(width, height) * (width < 700 ? 0.28 : 0.32);
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      pointer.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      pointer.x = x;
      pointer.y = y;
      if (!pointer.inside) return;
      let speed = 0;
      const prevX = trail[0];
      const prevY = trail[1];
      if (weights[0] > 0) speed = Math.hypot(x - prevX, y - prevY);
      for (let i = 15; i > 0; i -= 1) {
        trail[i * 2] = trail[(i - 1) * 2];
        trail[i * 2 + 1] = trail[(i - 1) * 2 + 1];
        weights[i] = weights[i - 1] * 0.86;
      }
      trail[0] = x;
      trail[1] = y;
      weights[0] = Math.min(1, speed / 18);
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = modeRef.current;
      if (reduced) morph = target;
      else morph += (target - morph) * (1 - Math.exp(-dt * 3.2));
      for (let i = 0; i < 16; i += 1) weights[i] *= reduced ? 0 : 0.985;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);

      gl.useProgram(shadow);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const corner = gl.getAttribLocation(shadow, "aCorner");
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(gl.getUniformLocation(shadow, "uPlinth"), plinthX, plinthY + modelScale * 0.02);
      gl.uniform2f(gl.getUniformLocation(shadow, "uRes"), width, height);
      gl.uniform2f(gl.getUniformLocation(shadow, "uRadius"), modelScale * 0.62, modelScale * 0.16);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.uniform1f(gl.getUniformLocation(program, "uMorph"), morph);
      gl.uniform1f(gl.getUniformLocation(program, "uTime"), reduced ? 0 : now / 1000);
      gl.uniform2f(gl.getUniformLocation(program, "uPlinth"), plinthX, plinthY);
      gl.uniform2f(gl.getUniformLocation(program, "uRes"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "uScale"), modelScale);
      gl.uniform1f(gl.getUniformLocation(program, "uDpr"), dpr);
      gl.uniform2fv(gl.getUniformLocation(program, "uTrail"), trail);
      gl.uniform1fv(gl.getUniformLocation(program, "uWeight"), weights);

      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(gl.getUniformLocation(program, "uMirror"), 1);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 1.15 : 1.35);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 0.18);
      gl.drawArrays(gl.POINTS, 0, count);

      gl.uniform1f(gl.getUniformLocation(program, "uMirror"), 0);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 2.7 : 3.2);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 0.28);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 1.65 : 1.35);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 1.0);
      gl.drawArrays(gl.POINTS, 0, count);

      if (!logged) {
        const err = gl.getError();
        if (err) console.error("Jet visual engine gl error", err);
        logged = true;
      }
      if (!reduced) {
        gl.useProgram(dust);
        gl.uniform1f(gl.getUniformLocation(dust, "uTime"), now / 1000);
        gl.uniform2f(gl.getUniformLocation(dust, "uPlinth"), plinthX, plinthY);
        gl.uniform2f(gl.getUniformLocation(dust, "uRes"), width, height);
        gl.uniform1f(gl.getUniformLocation(dust, "uScale"), modelScale);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, software ? 180 : 520);
      }
    };

    const tick = (now: number) => {
      if (!alive || !visible) {
        raf = 0;
        return;
      }
      raf = window.requestAnimationFrame(tick);
      draw(now);
    };

    const start = () => {
      if (!raf && !reduced) {
        last = performance.now();
        raf = window.requestAnimationFrame(tick);
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
      },
      { rootMargin: "40px" },
    );
    visibility.observe(section);
    window.addEventListener("pointermove", onMove, { passive: true });
    if (reduced) draw(0);

    let pillLock = 0;
    const onPill = () => {
      pillLock = performance.now();
    };
    section.querySelectorAll(".archive-pills button").forEach((button) => {
      button.addEventListener("click", onPill);
    });
    const onScroll = () => {
      if (reduced || performance.now() - pillLock < 1400) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const passed = (window.innerHeight * 0.5 - rect.top) / Math.max(rect.height, 1);
      const next = passed > 0.58 ? 1 : 0;
      setMode((current) => (current === next ? current : next));
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      section.querySelectorAll(".archive-pills button").forEach((button) => {
        button.removeEventListener("click", onPill);
      });
      gl.deleteProgram(program);
      gl.deleteProgram(shadow);
      gl.deleteProgram(dust);
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(quad);
    };
  }, [reduced]);

  return (
    <section className="archive" id="archive" ref={sectionRef} aria-labelledby="archive-heading" data-testid="archive">
      <img className="archive-photo" src="/assets/gallery.jpg" alt="" />
      <canvas ref={canvasRef} className="archive-canvas" />
      <div className="archive-hud">
        <p className="archive-brand">JET · VISUAL ARCHIVE</p>
        <p className="archive-hint">01 / 02 · DRAG OR MORPH</p>
        <h2 id="archive-heading" className="sr-only">
          Jet visual engine, {label === "FURNACE" ? "HVAC furnace" : "AC condenser"}
        </h2>
        <p className="archive-callout" key={label}>
          <span>{label}</span>
          <i />
        </p>
        <div className="archive-pills" role="tablist" aria-label="Sculpture">
          <button type="button" role="tab" aria-selected={mode === 0} className={mode === 0 ? "is-on" : ""} onClick={() => setMode(0)}>
            01 Furnace
          </button>
          <button type="button" role="tab" aria-selected={mode === 1} className={mode === 1 ? "is-on" : ""} onClick={() => setMode(1)}>
            02 Condenser
          </button>
        </div>
      </div>
    </section>
  );
}
