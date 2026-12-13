import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../useReducedMotion";

const IMG_W = 1280;
const IMG_H = 720;
const PLINTH_X = 640;
const PLINTH_Y = 472;

const PARTS = [
  { id: 0, num: "All", title: "All Parts", body: "Complete residential forced-air gas furnace" },
  { id: 1, num: "01", title: "Supply Plenum & Flue Vent", body: "Top conditioned-air transition duct and exhaust/intake flue pipes" },
  { id: 2, num: "02", title: "Heat Exchanger & Burner Assembly", body: "Upper combustion chamber, gas manifold valve, igniter, and primary heat exchanger" },
  { id: 3, num: "03", title: "Blower Motor & Squirrel-Cage Wheel", body: "Lower circulation fan assembly and motor housing" },
  { id: 4, num: "04", title: "Return Air Drop & Filter Cabinet", body: "Side cold-air return duct and media filter rack" },
] as const;

const YAW_FOR = [0, 0.28, 0.02, 0.1, 0.52];

const VERT = `#version 300 es
layout(location=0) in vec4 aFurnace;
layout(location=1) in vec4 aCondenser;
layout(location=2) in float aPart;
uniform float uMorph;
uniform float uTime;
uniform vec2 uPlinth;
uniform vec2 uRes;
uniform float uScale;
uniform vec3 uPointerWorld;
uniform vec2 uPointerVel;
uniform float uPointerActive;
uniform vec4 uWake[8];
uniform vec4 uPartW;
uniform float uPartAll;
uniform float uYawBias;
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
  float yaw = sin(uTime * 0.55) * 0.1 + uYawBias;
  float cy = cos(yaw);
  float sy = sin(yaw);
  p.xz = mat2(cy, sy, -sy, cy) * p.xz;

  float id = float(gl_VertexID);
  float grain = fract(sin(id * 12.9898) * 43758.5453);
  if (grain < 0.008) {
    p.y += sin(uTime * 0.85 + id) * 0.02;
  }

  float zone = uPartAll;
  if (aPart > 0.5 && aPart < 1.5) zone = max(zone, uPartW.x);
  else if (aPart < 2.5) zone = max(zone, uPartW.y);
  else if (aPart < 3.5) zone = max(zone, uPartW.z);
  else if (aPart < 4.5) zone = max(zone, uPartW.w);
  float morphFade = 1.0 - smoothstep(0.2, 0.85, m);
  float lit = mix(1.0, mix(0.28, 1.72, zone), morphFade);
  ao *= lit;

  vec3 view = p;
  float glow = 0.0;
  if (uMirror < 0.5) {
    vec2 dxy = view.xy - uPointerWorld.xy;
    float dist2 = dot(dxy, dxy);
    float kHover = 0.42;
    float sigma = 0.42 * kHover;
    float fall = exp(-dist2 / (2.0 * sigma * sigma));
    float speed = length(uPointerVel);
    float motion = smoothstep(0.03, 0.4, speed);
    float inf = fall * uPointerActive * motion;
    vec2 away = dist2 > 1e-6 ? dxy * inversesqrt(dist2) : vec2(0.0);
    vec2 tang = vec2(-uPointerVel.y, uPointerVel.x);
    float tangLen = length(tang);
    vec2 swirl = tangLen > 1e-4 ? tang / tangLen : vec2(0.0);
    vec2 push = (away * 0.58 + swirl * 0.78) * inf * kHover;
    vec3 cn = curl(view * 3.1 + vec3(uTime * 0.22, 0.0, uTime * 0.09));
    push += cn.xy * inf * 0.22 * kHover;
    float ribbon = 0.0;
    float wakeSigma = 0.28 * kHover;
    for (int i = 0; i < 8; i++) {
      vec2 wd = view.xy - uWake[i].xy;
      float wf = exp(-dot(wd, wd) / (2.0 * wakeSigma * wakeSigma)) * uWake[i].w;
      vec2 wdir = dot(wd, wd) > 1e-6 ? normalize(wd) : away;
      vec2 wakeDir = length(uWake[i].xy) > 0.001 ? normalize(vec2(uPointerVel.x, uPointerVel.y) + wdir * 0.15) : swirl;
      push += (wdir * 0.22 + wakeDir * 0.34) * wf * uPointerActive * kHover;
      ribbon += wf;
    }
    float plen = length(push);
    float cap = 0.55 * kHover;
    if (plen > cap) push *= cap / plen;
    view.xy += push;
    view.z += inf * 0.08 * kHover;
    glow = clamp(inf * 4.2 + ribbon * 1.35, 0.0, 2.4);
  }

  float py = view.y;
  if (uMirror > 0.5) py = -p.y * 0.1;
  vec2 sp = uPlinth + vec2(uMirror > 0.5 ? p.x : view.x, -py) * uScale;
  gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);
  float size = (1.05 + ao * 0.72) * uGlow * mix(1.0, mix(0.82, 1.12, zone), morphFade);
  size *= 1.0 + glow * 0.85;
  gl_PointSize = clamp(size * uDpr, 0.7, 6.5);
  vAo = ao;
  vGlow = glow + zone * morphFade * 0.18;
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
  light *= 1.0 + vGlow * 1.65;
  vec3 color = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.98, 0.94), clamp(vAo, 0.0, 1.0));
  color += vec3(0.18, 0.22, 0.28) * vGlow;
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

function buildFurnace(count: number) {
  const data = new Float32Array(count * 4);
  const parts = new Float32Array(count);
  const W = 0.38;
  const ZF = 0.26;
  const ZB = -0.2;
  const H = 1.26;
  const SEAM = 0.6;

  for (let i = 0; i < count; i += 1) {
    const a = rand(i + 4);
    const b = rand(i + 11);
    const c = rand(i + 29);
    const d = rand(i + 53);
    const e = rand(i + 71);
    let x = 0;
    let y = 0;
    let z = 0;
    let ao = 0.72;
    let part = 2;

    if (a < 0.2) {
      const edge = Math.floor(b * 8);
      if (edge < 4) {
        y = c * H;
        const j = (d - 0.5) * 0.04;
        const sx = edge % 2 === 0 ? -1 : 1;
        const sz = edge < 2 ? 1 : -1;
        x = sx * W + sx * j;
        z = (sz > 0 ? ZF : ZB) + sz * j * 0.3;
        ao = 1;
      } else if (edge === 4 || edge === 5) {
        y = edge === 5 ? H : 0.018;
        const side = Math.floor(c * 4);
        if (side === 0) {
          x = (e - 0.5) * W * 2;
          z = ZF;
        } else if (side === 1) {
          x = (e - 0.5) * W * 2;
          z = ZB;
        } else if (side === 2) {
          x = -W;
          z = ZB + e * (ZF - ZB);
        } else {
          x = W;
          z = ZB + e * (ZF - ZB);
        }
        ao = 0.96;
      } else {
        y = SEAM;
        const side = Math.floor(c * 4);
        if (side === 0) {
          x = (e - 0.5) * W * 2;
          z = ZF;
        } else if (side === 1) {
          x = (e - 0.5) * W * 2;
          z = ZB;
        } else if (side === 2) {
          x = -W;
          z = ZB + e * (ZF - ZB);
        } else {
          x = W;
          z = ZB + e * (ZF - ZB);
        }
        ao = 0.88;
      }
      part = y > H - 0.03 ? 1 : y >= SEAM ? 2 : 3;
    } else if (a < 0.38) {
      part = 1;
      if (b < 0.7) {
        const k = e;
        y = H + k * 0.3;
        const halfX = 0.3 - k * 0.035;
        const halfZ = 0.15 - k * 0.02;
        const zc = 0.02;
        const face = Math.floor(c * 5);
        ao = face === 4 ? 0.74 : 0.95;
        if (face === 0) {
          x = (d - 0.5) * halfX * 2;
          z = zc + halfZ;
        } else if (face === 1) {
          x = (d - 0.5) * halfX * 2;
          z = zc - halfZ;
        } else if (face === 2) {
          x = -halfX;
          z = zc + (d - 0.5) * halfZ * 2;
        } else if (face === 3) {
          x = halfX;
          z = zc + (d - 0.5) * halfZ * 2;
        } else {
          x = (d - 0.5) * halfX * 1.5;
          z = zc + (c - 0.5) * halfZ * 0.4;
          y = H + 0.3;
        }
      } else {
        const intake = c > 0.5;
        const ang = e * Math.PI * 2;
        const rad = intake ? 0.022 : 0.036;
        x = (intake ? 0.2 : 0.09) + Math.cos(ang) * rad;
        z = -0.1 + Math.sin(ang) * rad;
        y = H + 0.04 + d * 0.48;
        ao = 0.98;
      }
    } else if (a < 0.62) {
      part = 2;
      if (b < 0.56) {
        const cell = Math.floor(c * 4);
        const t = e;
        const bow = Math.sin(t * Math.PI) * 0.05;
        x = -0.22 + cell * 0.15 + (c * 4 - cell - 0.5) * 0.025;
        z = bow * (cell % 2 === 0 ? 1 : -1);
        y = SEAM + 0.12 + t * (H - SEAM - 0.2);
        ao = 0.84;
      } else if (b < 0.78) {
        const burner = Math.floor(c * 4);
        if (d < 0.7) {
          x = -0.2 + burner * 0.135;
          y = SEAM + 0.055 + (e - 0.5) * 0.028;
          z = -0.02 + d * 0.08;
          ao = 0.96;
        } else {
          x = (e - 0.5) * 0.58;
          y = SEAM + 0.04;
          z = -0.075;
          ao = 0.9;
        }
      } else if (b < 0.91) {
        x = 0.24 + (c - 0.5) * 0.07;
        y = SEAM + 0.015 + e * 0.09;
        z = -0.08 + (d - 0.5) * 0.05;
        ao = 0.93;
      } else {
        x = -0.14;
        y = SEAM + 0.05 + e * 0.11;
        z = 0.045;
        ao = 1;
      }
    } else if (a < 0.82) {
      part = 3;
      if (b < 0.76) {
        const blades = 18;
        const blade = Math.floor(c * blades);
        const ang = (blade / blades) * Math.PI * 2;
        const rad = d < 0.72 ? 0.04 + e * 0.15 : 0.025 + c * 0.03;
        x = Math.cos(ang) * rad;
        y = 0.3 + Math.sin(ang) * rad * 0.9;
        z = ZF - 0.05 + (d - 0.5) * 0.07;
        ao = d < 0.12 ? 0.5 : 0.9;
      } else {
        const ang = c * Math.PI * 2;
        x = 0.2 + Math.cos(ang) * 0.048;
        y = 0.3 + Math.sin(ang) * 0.042;
        z = 0.02 + (e - 0.5) * 0.12;
        ao = 0.86;
        if (d > 0.84) {
          x = 0.255;
          y = 0.3 + (c - 0.5) * 0.07;
          z = 0.02 + (e - 0.5) * 0.05;
          ao = 0.96;
        }
      }
    } else {
      part = 4;
      const xOuter = -W - 0.2;
      const xInner = -W + 0.04;
      const z0 = -0.05;
      const z1 = 0.16;
      if (b < 0.68) {
        const face = Math.floor(c * 4);
        ao = 0.82;
        if (face === 0) {
          x = xOuter;
          y = 0.05 + e * 0.84;
          z = z0 + d * (z1 - z0);
        } else if (face === 1) {
          x = xInner;
          y = 0.05 + e * 0.84;
          z = z0 + d * (z1 - z0);
        } else if (face === 2) {
          x = xInner + d * (xOuter - xInner);
          y = 0.05 + e * 0.84;
          z = z0;
        } else {
          x = xInner + d * (xOuter - xInner);
          y = 0.05 + e * 0.84;
          z = z1;
        }
        if (y > 0.74) ao = 0.96;
      } else {
        const pleat = Math.floor(c * 8);
        x = xOuter + 0.01;
        y = 0.18 + ((pleat + e) / 8) * 0.5;
        z = z0 + 0.025 + d * (z1 - z0 - 0.05);
        ao = pleat % 2 === 0 ? 1 : 0.58;
      }
    }

    const o = i * 4;
    data[o] = x;
    data[o + 1] = y;
    data[o + 2] = z;
    data[o + 3] = ao;
    parts[i] = part;
  }
  return { data, parts, count };
}

function buildCondenser(count: number) {
  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 1) {
    const part = rand(i + 5);
    const u = rand(i + 2);
    const v = rand(i + 3);
    let x = 0;
    let y = 0;
    let z = 0;
    let ao = 0.75;
    if (part < 0.74) {
      const angle = u * Math.PI * 2;
      const oct = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
      const blend = 0.72 + 0.28 * Math.cos((angle - oct) * 4);
      x = Math.cos(angle) * 0.5 * blend;
      z = Math.sin(angle) * 0.5 * blend;
      y = v * 0.96;
      ao = 0.5 + 0.4 * Math.max(0, Math.cos(angle));
      if (Math.sin(y * 70) > 0.35) y += 0.006;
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
    }
    const o = i * 4;
    data[o] = x;
    data[o + 1] = y;
    data[o + 2] = z;
    data[o + 3] = ao;
  }
  return { data, count };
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
  const lockRef = useRef(0);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(0);
  const [part, setPart] = useState(0);
  const [label, setLabel] = useState("FURNACE");
  const modeRef = useRef(0);
  const partRef = useRef(0);
  modeRef.current = mode;
  partRef.current = part;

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
    const packed = new Float32Array(count * 9);
    for (let i = 0; i < count; i += 1) {
      packed.set(furnace.data.subarray(i * 4, i * 4 + 4), i * 9);
      packed.set(condenser.data.subarray(i * 4, i * 4 + 4), i * 9 + 4);
      packed[i * 9 + 8] = furnace.parts[i];
    }
    gl.bufferData(gl.ARRAY_BUFFER, packed, gl.STATIC_DRAW);

    const bindSculpture = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 16);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 36, 32);
    };
    gl.useProgram(program);
    bindSculpture();

    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    let width = 1;
    let height = 1;
    let dpr = 1;
    let plinthX = 0;
    let plinthY = 0;
    let modelScale = 180;
    let morph = 0;
    let yaw = 0;
    let alive = true;
    let visible = false;
    let raf = 0;
    let last = performance.now();
    let logged = false;
    const pointer = {
      hot: false,
      active: 0,
      mx: 0,
      my: 0,
      mz: 0.28,
      vx: 0,
      vy: 0,
      svx: 0,
      svy: 0,
      t: 0,
      seen: false,
    };
    const wake = new Float32Array(32);
    const partW = [0, 0, 0, 0];
    let partAllS = 1;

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
      modelScale = Math.min(width, height) * (width < 700 ? 0.238 : 0.272);
    };

    const track = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const ndcX = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ndcY = -(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1);
      const inside =
        event.clientX >= rect.left &&
        event.clientX <= rect.right &&
        event.clientY >= rect.top &&
        event.clientY <= rect.bottom;
      pointer.hot = inside;
      if (!inside) return;
      const screenX = ((ndcX + 1) * 0.5) * rect.width;
      const screenY = ((1 - ndcY) * 0.5) * rect.height;
      const mx = (screenX - plinthX) / Math.max(modelScale, 1);
      const my = (plinthY - screenY) / Math.max(modelScale, 1);
      const now = performance.now();
      const dt = (now - pointer.t) / 1000;
      if (!pointer.seen || dt > 0.08) {
        pointer.vx = 0;
        pointer.vy = 0;
      } else if (dt > 0) {
        pointer.vx = (mx - pointer.mx) / dt;
        pointer.vy = (my - pointer.my) / dt;
        const speed = Math.hypot(pointer.vx, pointer.vy);
        if (speed > 14) {
          pointer.vx *= 14 / speed;
          pointer.vy *= 14 / speed;
        }
        for (let i = 7; i > 0; i -= 1) {
          wake[i * 4] = wake[(i - 1) * 4];
          wake[i * 4 + 1] = wake[(i - 1) * 4 + 1];
          wake[i * 4 + 2] = wake[(i - 1) * 4 + 2];
          wake[i * 4 + 3] = wake[(i - 1) * 4 + 3] * 0.92;
        }
        wake[0] = mx;
        wake[1] = my;
        wake[2] = 0.28;
        wake[3] = Math.min(1, speed / 0.35);
      }
      pointer.mx = mx;
      pointer.my = my;
      pointer.mz = 0.28;
      pointer.t = now;
      pointer.seen = true;
    };

    const onLeave = () => {
      pointer.hot = false;
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = modeRef.current;
      if (reduced) morph = target;
      else morph += (target - morph) * (1 - Math.exp(-dt * 3.2));
      const yawTarget = target === 1 ? 0 : YAW_FOR[partRef.current] ?? 0;
      yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 2.6));
      const want = partRef.current;
      for (let i = 0; i < 4; i += 1) {
        const goal = want === i + 1 ? 1 : 0;
        partW[i] += (goal - partW[i]) * (1 - Math.exp(-dt * 4.5));
      }
      partAllS += ((want === 0 ? 1 : 0) - partAllS) * (1 - Math.exp(-dt * 4.5));
      pointer.active += ((pointer.hot ? 1 : 0) - pointer.active) * (1 - Math.exp(-dt * 10));
      pointer.svx += (pointer.vx - pointer.svx) * (1 - Math.exp(-dt * 16));
      pointer.svy += (pointer.vy - pointer.svy) * (1 - Math.exp(-dt * 16));
      const decay = Math.exp(-dt * (pointer.hot ? 1.6 : 7));
      pointer.vx *= decay;
      pointer.vy *= decay;
      const wakeDecay = Math.exp(-dt * 1.35);
      for (let i = 0; i < 8; i += 1) wake[i * 4 + 3] *= wakeDecay;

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
      bindSculpture();
      gl.uniform1f(gl.getUniformLocation(program, "uMorph"), morph);
      gl.uniform1f(gl.getUniformLocation(program, "uTime"), reduced ? 0 : now / 1000);
      gl.uniform2f(gl.getUniformLocation(program, "uPlinth"), plinthX, plinthY);
      gl.uniform2f(gl.getUniformLocation(program, "uRes"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "uScale"), modelScale);
      gl.uniform1f(gl.getUniformLocation(program, "uDpr"), dpr);
      gl.uniform3f(gl.getUniformLocation(program, "uPointerWorld"), pointer.mx, pointer.my, pointer.mz);
      gl.uniform2f(gl.getUniformLocation(program, "uPointerVel"), reduced ? 0 : pointer.svx, reduced ? 0 : pointer.svy);
      gl.uniform1f(gl.getUniformLocation(program, "uPointerActive"), reduced ? 0 : pointer.active);
      gl.uniform4fv(gl.getUniformLocation(program, "uWake[0]"), wake);
      gl.uniform4f(gl.getUniformLocation(program, "uPartW"), partW[0], partW[1], partW[2], partW[3]);
      gl.uniform1f(gl.getUniformLocation(program, "uPartAll"), partAllS);
      gl.uniform1f(gl.getUniformLocation(program, "uYawBias"), yaw);

      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform1f(gl.getUniformLocation(program, "uMirror"), 1);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 0.85 : 0.95);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 0.12);
      gl.drawArrays(gl.POINTS, 0, count);

      gl.uniform1f(gl.getUniformLocation(program, "uMirror"), 0);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 1.35 : 1.55);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 0.16);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.uniform1f(gl.getUniformLocation(program, "uGlow"), software ? 0.92 : 0.82);
      gl.uniform1f(gl.getUniformLocation(program, "uAlpha"), 0.72);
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
    section.addEventListener("pointermove", track);
    section.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointermove", track, { passive: true });
    if (reduced) draw(0);

    const onScroll = () => {
      if (reduced || performance.now() - lockRef.current < 1600) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < 80 || rect.top > window.innerHeight - 80) return;
      const passed = (window.innerHeight * 0.46 - rect.top) / Math.max(rect.height, 1);
      let next = 0;
      if (passed > 0.8) next = 4;
      else if (passed > 0.62) next = 3;
      else if (passed > 0.44) next = 2;
      else if (passed > 0.24) next = 1;
      setPart((current) => (current === next ? current : next));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      visibility.disconnect();
      section.removeEventListener("pointermove", track);
      section.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointermove", track);
      window.removeEventListener("scroll", onScroll);
      gl.deleteProgram(program);
      gl.deleteProgram(shadow);
      gl.deleteProgram(dust);
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(quad);
    };
  }, [reduced]);

  const pickPart = (id: number) => {
    lockRef.current = performance.now();
    setPart(id);
    if (mode !== 0) setMode(0);
  };

  const pickMode = (next: number) => {
    lockRef.current = performance.now();
    setMode(next);
  };

  const activePart = PARTS[part] ?? PARTS[0];

  return (
    <section className="archive" id="archive" ref={sectionRef} aria-labelledby="archive-heading" data-testid="archive">
      <img className="archive-photo" src="/assets/gallery.jpg" alt="" />
      <canvas ref={canvasRef} className="archive-canvas" data-testid="archive-canvas" />
      <div className="archive-hud">
        <p className="archive-brand">JET · VISUAL ARCHIVE</p>
        <p className="archive-hint">DRAG ACROSS THE FURNACE</p>
        <h2 id="archive-heading" className="sr-only">
          Jet visual engine, {label === "FURNACE" ? "HVAC furnace" : "AC condenser"}
        </h2>
        <aside className="parts-rail" aria-label="Furnace parts">
          {PARTS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={part === item.id && mode === 0 ? "is-on" : ""}
              aria-pressed={part === item.id && mode === 0}
              onClick={() => pickPart(item.id)}
            >
              <span>{item.num}</span>
              <span>
                <strong>{item.title}</strong>
                <em>{item.body}</em>
              </span>
            </button>
          ))}
        </aside>
        {mode === 0 && part > 0 ? (
          <p className={`part-callout part-callout-${part}`} key={activePart.id}>
            <i />
            <span>
              {activePart.num} {activePart.title}
            </span>
          </p>
        ) : (
          <p className="archive-callout" key={label}>
            <span>{label}</span>
            <i />
          </p>
        )}
        <div className="archive-pills" role="tablist" aria-label="Sculpture">
          <button type="button" role="tab" aria-selected={mode === 0} className={mode === 0 ? "is-on" : ""} onClick={() => pickMode(0)}>
            01 Furnace
          </button>
          <button type="button" role="tab" aria-selected={mode === 1} className={mode === 1 ? "is-on" : ""} onClick={() => pickMode(1)}>
            02 Condenser
          </button>
        </div>
      </div>
    </section>
  );
}
