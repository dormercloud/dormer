"use client";
// The fixed scene behind the page, on bone white. 28 cubes, white ceramic and red lacquer, move between six poses as the page scrolls:
// 0 the turning cube · 1 the cube opened up · 2 a tilted ring · 3 a stack of layer plates, one sliding out · 4 a 7×4 spec matrix · 5 a wall of tiles that flips shut.
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { Bloom, ChromaticAberration, EffectComposer, N8AO, Noise, Vignette } from "@react-three/postprocessing";
import { RGBELoader, RoundedBoxGeometry } from "three-stdlib";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { clamp01, smooth, stage, useStage } from "./stage";
import { SPEC, STACK } from "./content";

const N = 28;
const SLABS = STACK.items.length; // 8
const NODES: [number, number, number][] = [[-1.55, 1.1, 0.2], [0.3, 1.75, -0.5], [1.55, 0.55, 0.3], [-0.3, -0.1, 0.7], [1.05, -1.35, -0.2], [-1.35, -1.45, -0.4]];
/** the named nodes (your agent, the Dormer desktop, you) and the route a request takes between them */
const ANCHOR_NODES = [0, 2, 4];
const ROUTE = [0, 3, 2, 4];
const EDGES: [number, number][] = [[0, 1], [1, 2], [0, 3], [3, 2], [3, 4], [4, 5], [5, 0], [1, 3], [2, 4]];
// morph window inside each section, as a fraction of the way to the next section
const WIN: [number, number][] = [[0.3, 0.95], [0.35, 0.95], [0.4, 0.95], [0.62, 0.98], [0.4, 0.95]];
const CAROUSEL_END = 0.6;

const BONE = new THREE.Color("#efebe4"), RED = new THREE.Color("#e2263b"), INK = new THREE.Color("#1a1512");
const WARM = new THREE.Color("#E5A95C"), WARM_HOT = new THREE.Color("#F6D29B"), ICE = new THREE.Color("#DCE6F2"), LILAC = new THREE.Color("#E9E2FF"), SMOKE = new THREE.Color("#7d8796"), SKY_SILVER = new THREE.Color("#6f7f99"), GOLD_LINE = new THREE.Color("#ffab4a");
// where the top of the rendered rock sits in hero.webp (u from left, v from bottom), printed by blender/hero.py
const ANCHOR_U = 0.677, ANCHOR_V = 0.5307;
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
type Move = { axis: number; layer: number; dir: number; t0: number };

/** fine brushed streaks for the gold, as a roughness map */
function brushedTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d")!; g.fillStyle = "#6a6a6a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) { const v = 70 + Math.floor(hash(i + 3000) * 90); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(hash(i + 4000) * 256, hash(i + 5000) * 256, 18 + hash(i + 6000) * 70, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** a cubelet's gold frame: twelve bevelled bars along the edges of a unit cube */
function frameGeometry(th: number) {
  const parts: THREE.BufferGeometry[] = [], e = 0.5 - th / 2;
  for (const a of [-e, e]) for (const b of [-e, e]) {
    parts.push(new RoundedBoxGeometry(1, th, th, 2, th * 0.38).translate(0, a, b));
    parts.push(new RoundedBoxGeometry(th, 1, th, 2, th * 0.38).translate(a, 0, b));
    parts.push(new RoundedBoxGeometry(th, th, 1, 2, th * 0.38).translate(a, b, 0));
  }
  const g = mergeGeometries(parts)!; parts.forEach((x) => x.dispose()); return g;
}

const CA_OFFSET = new THREE.Vector2(0.0007, 0.0005);
const hash = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** about a third of the cube is red, as in the reference; the slabs (first SLABS blocks) stay white */
const isRed = (i: number) => i >= SLABS && hash(i + 101) < 0.42;

type Pose = { p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3 };
const pose = (): Pose => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) });

type Layout = { wide: boolean; z0: number; cx: number; cy: number; k: number; spread: number; waveY: number; rowY: number; gap: number; rowK: number; ex: number; ey: number; ek: number };
function layoutFor(aspect: number): Layout {
  if (aspect >= 1.15) return { wide: true, z0: 9, cx: 2.55, cy: -0.1, k: 1, spread: 6.6, waveY: 1.5, rowY: 0.1, gap: 2.05, rowK: 1, ex: -2.75, ey: -0.15, ek: 1 };
  const z0 = Math.min(20, 9 * (1.15 / aspect) * 0.8);
  const h = 2 * z0 * Math.tan((35 / 2) * (Math.PI / 180));
  return { wide: false, z0, cx: 0, cy: h * 0.22, k: 0.82, spread: 2.5, waveY: h * 0.3, rowY: h * 0.2, gap: 1.55, rowK: 0.74, ex: 0, ey: h * 0.24, ek: 0.78 };
}

/** poses that do not move with time: spire, cube, constellation, warp */
function staticPoses(L: Layout) {
  const A = Array.from({ length: N }, pose), B = Array.from({ length: N }, pose), E = Array.from({ length: N }, pose), F = Array.from({ length: N }, pose);
  // A · spire: nine columns of three stacked pillars, the middle one tallest, a thin crown on top
  // A · a lattice building: nine columns of three storeys, one shard broken off at the foot
  const h = Array.from({ length: 9 }, (_, c) => (0.44 + 0.2 * hash(c + 1)) * (c === 4 ? 1.22 : 1));
  for (let i = 0; i < N; i++) {
    const a = A[i];
    if (i < 27) {
      const c = i % 9, l = Math.floor(i / 9);
      a.p.set(((c % 3) - 1) * 0.5, l * (h[c] + 0.03) + h[c] / 2, (Math.floor(c / 3) - 1) * 0.5);
      a.s.set(0.47, h[c], 0.47);
    } else { a.p.set(0.95, 0.05, 0.7); a.s.set(0.24, 0.3, 0.15); }
  }
  const top = Math.max(...A.map((a) => a.p.y + a.s.y / 2));
  const rotA = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.62, -0.16));
  const kA = L.k * 0.78;
  for (const a of A) { a.p.y -= top * 0.38; a.p.applyQuaternion(rotA).multiplyScalar(kA).add(new THREE.Vector3(L.cx + 0.2 * L.k, L.cy + 0.35 * L.k, 0)); a.q.copy(rotA); a.s.multiplyScalar(kA); }
  // B · cube: seven horizontal slabs of four tiles
  const rotB = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.42, 0.78, 0));
  for (let i = 0; i < N; i++) {
    const l = Math.floor(i / 4), t = i % 4, b = B[i];
    b.p.set(((t % 2) - 0.5) * 0.84, (l - 3) * 0.27, (Math.floor(t / 2) - 0.5) * 0.84).applyQuaternion(rotB).multiplyScalar(L.k * 1.15).add(new THREE.Vector3(L.cx, L.cy, 0));
    b.q.copy(rotB); b.s.set(0.82, 0.22, 0.82).multiplyScalar(L.k * 1.15);
  }
  // A · the hero is the Cycles render; blocks wait at the cube pose at zero size and grow out of it
  for (let i = 0; i < N; i++) { A[i].p.copy(B[i].p); A[i].q.copy(B[i].q); A[i].s.copy(B[i].s).multiplyScalar(0.001); }
  // E · constellation: six nodes, the rest shrink into them
  for (let i = 0; i < N; i++) {
    const n = NODES[i % 6], e = E[i];
    e.p.set(n[0], n[1], n[2]).multiplyScalar(L.ek).add(new THREE.Vector3(L.ex, L.ey, 0));
    e.q.setFromEuler(new THREE.Euler(hash(i) * 2, hash(i + 4) * 3, 0));
    e.s.setScalar(i < 6 ? (ANCHOR_NODES.includes(i) ? 0.2 : 0.11) * L.ek : 0.001); // small dark gems; the three named ones a little larger
  }
  // F · warp: everything scatters past the camera
  for (let i = 0; i < N; i++) {
    const f = F[i];
    f.p.set((hash(i + 11) - 0.5) * 16, (hash(i + 17) - 0.5) * 10, 2 + hash(i + 23) * 5);
    f.q.setFromEuler(new THREE.Euler(hash(i) * 6, hash(i + 1) * 6, hash(i + 2) * 6));
    f.s.setScalar(0.5);
  }
  const foot = Math.min(...A.slice(0, 27).map((a) => a.p.y)) - 0.35 * L.k;
  return { A, B, E, F, foot };
}

function wavePose(L: Layout, i: number, t: number, out: Pose) {
  const ph = i * 0.62 + t * 0.6;
  out.p.set(((i / (N - 1)) * 2 - 1) * L.spread, L.waveY + 0.42 * Math.sin(ph), -0.4 + 0.9 * Math.cos(ph * 0.8));
  out.q.setFromEuler(new THREE.Euler(hash(i) * 6 + t * 0.35, hash(i + 9) * 6 + t * 0.28, hash(i + 3) * 6));
  out.s.setScalar(0.44 * (0.8 + 0.4 * hash(i + 5)) * (L.wide ? 1 : 0.78));
}

function carouselPose(L: Layout, i: number, u: number, out: Pose) {
  if (i < SLABS) {
    const x = (i - u * 6.2 - 1.2) * L.gap + (L.wide ? 0.6 : 0);
    out.p.set(x, L.rowY, -Math.abs(x) * 0.18);
    out.q.setFromEuler(new THREE.Euler(0, -x * 0.08, 0));
    out.s.set(1.3, 1.85, 0.36).multiplyScalar(L.rowK);
  } else {
    out.p.set((hash(i + 31) - 0.5) * 12, L.rowY + (hash(i + 37) - 0.5) * 7, -7);
    out.q.identity(); out.s.setScalar(0.001);
  }
}

/** 2 · ring: the pieces orbit on a tilted ellipse, each one turning on itself */
function ringPose(L: Layout, i: number, t: number, out: Pose) {
  const a = (i / N) * Math.PI * 2 + t * 0.12;
  const rx = L.wide ? 3.3 : 1.9, rz = L.wide ? 1.5 : 1.1;
  out.p.set(Math.cos(a) * rx, 0, Math.sin(a) * rz).applyEuler(new THREE.Euler(0.32, 0, -0.12)).add(new THREE.Vector3(L.wide ? 0.35 : 0, L.waveY * 0.95, -0.6));
  out.q.setFromEuler(new THREE.Euler(hash(i) * 6 + t * 0.25, hash(i + 9) * 6 + t * 0.2, hash(i + 3) * 6));
  out.s.setScalar((L.wide ? 0.4 : 0.3) * (0.8 + 0.35 * hash(i + 5)));
}

const STACK_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.62, -0.72, 0, "YXZ"));
const LIE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const STAND = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, -0.22, 0));
/** 3 · layers: eight plates stacked like the layers of a system; the one the caption names slides out and stands up */
function layerPose(L: Layout, i: number, u: number, out: Pose) {
  const c = new THREE.Vector3(L.wide ? 2.7 : 0, L.wide ? -0.2 : L.rowY + 0.2, -0.4);
  if (i >= SLABS) { out.p.copy(c); out.q.identity(); out.s.setScalar(0.001); return; }
  const f = u * 6.2 + 1.2, fo = 1 - smooth(0, 1, Math.abs(i - f));
  const k = L.rowK * (L.wide ? 1 : 0.8);
  // lying in the stack
  const lie = new THREE.Vector3(0, (i - 3.5) * 0.3 * k, 0).applyQuaternion(STACK_Q).add(c);
  const qLie = STACK_Q.clone().multiply(LIE);
  // out in front, upright, facing the reader
  const stand = new THREE.Vector3(L.wide ? -1.25 : 0, L.wide ? 0.25 : L.rowY + 0.15, 1.2);
  const e = fo * fo * (3 - 2 * fo);
  out.p.copy(lie).lerp(stand, e);
  out.q.copy(qLie).slerp(STAND, e);
  out.s.set(1.3, 1.85, 0.07).multiplyScalar(k * (0.92 + 0.12 * e));
}

/** 4 · matrix: seven columns, one per spec row, four cubes high, on a tilted plane */
const MAT_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.42, 0.52, 0.05));
function matrixPose(L: Layout, i: number, lit: number, out: Pose) {
  const col = i % 7, row = Math.floor(i / 7), g = (L.wide ? 0.56 : 0.4) * L.ek;
  const on = clamp01(lit * 7 - col); // this column's row of the spec has been read
  out.p.set((col - 3) * g, (row - 1.5) * g, 0.32 * g * on).applyQuaternion(MAT_Q).add(new THREE.Vector3(L.ex, L.ey, 0));
  out.q.copy(MAT_Q);
  out.s.setScalar(g * 0.8);
}

/** 5 · kept: the pieces come back as one tidy cube, sorted by colour. The red cubes take the top layer
 *  (two more sit in the core and the bottom centre, out of the camera's view), the white ones the rest. */
function keptSlots(reds: boolean[]) {
  const top: THREE.Vector3[] = [], hidden = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)], rest: THREE.Vector3[] = [];
  for (let y = 1; y >= -1; y--) for (let z = -1; z <= 1; z++) for (let x = -1; x <= 1; x++) {
    const v = new THREE.Vector3(x, y, z);
    if (y === 1) top.push(v); else if (!hidden.some((h) => h.equals(v))) rest.push(v);
  }
  const redSlots = [...top, ...hidden, ...rest], whiteSlots = [...rest].reverse();
  const used = new Set<string>(), key = (v: THREE.Vector3) => `${v.x},${v.y},${v.z}`;
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < 27; i++) {
    const pool = reds[i] ? redSlots : whiteSlots, fall = reds[i] ? whiteSlots : redSlots;
    const v = pool.find((c) => !used.has(key(c))) ?? fall.find((c) => !used.has(key(c)))!;
    used.add(key(v)); out.push(v);
  }
  return out;
}

/** a unit box drawn as window frames: d×d grid lines on every face */
function gridBoxGeometry(d: number) {
  const pts: number[] = [], h = 0.503;
  for (let axis = 0; axis < 3; axis++) for (const sg of [-1, 1]) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3;
    for (let i = 0; i <= d; i++) {
      const u = -h + (2 * h * i) / d;
      const p1 = [0, 0, 0], p2 = [0, 0, 0], q1 = [0, 0, 0], q2 = [0, 0, 0];
      p1[axis] = p2[axis] = q1[axis] = q2[axis] = sg * h;
      p1[a] = p2[a] = u; p1[b] = -h; p2[b] = h;
      q1[b] = q2[b] = u; q1[a] = -h; q2[a] = h;
      pts.push(...p1, ...p2, ...q1, ...q2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); return g;
}

/** the night sky behind everything: drifting aurora bands in fbm noise */
const SKY_VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FRAG = `
uniform float uT; uniform vec3 uA; uniform float uI; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 p = (vUv - 0.5) * vec2(3.2, 1.8);
  // a bone-white studio sweep: lighter where the key light falls, a soft fall-off to the corners
  float key = smoothstep(1.7, 0.0, length((p - vec2(0.55, 0.25)) * vec2(0.55, 0.9)));
  vec3 lo = vec3(0.885, 0.868, 0.842), hi = vec3(0.965, 0.955, 0.937);
  vec3 col = mix(lo, hi, key) + uA * 0.02 * key;
  col += (h(vUv * 900.0 + uT) - 0.5) * 0.012; // paper grain, so the sweep never bands
  gl_FragColor = vec4(col * uI, 1.0);
}`;

/** the dark rock the building stands on, faceted so the rim light catches its edges */
function rockGeometry() {
  const g = new THREE.CylinderGeometry(0.42, 1.25, 7, 9, 14, false);
  const pos = g.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 1 + (hash(Math.round(v.y * 7) * 13 + Math.round(Math.atan2(v.z, v.x) * 3)) - 0.5) * 0.55;
    pos.setXYZ(i, v.x * k, v.y + (v.y > 3.4 ? (hash(i) - 0.5) * 0.5 : 0), v.z * k);
  }
  g.computeVertexNormals(); return g.toNonIndexed();
}

function radialTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.35, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

type StackItem = (typeof STACK.items)[number];
/** a thin ring of light: the gem covers the middle, so only the rim of an eclipse shows */
function coronaTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,255,255,0)"); r.addColorStop(0.3, "rgba(255,255,255,0)"); r.addColorStop(0.37, "rgba(255,255,255,0.95)");
  r.addColorStop(0.46, "rgba(255,255,255,0.28)"); r.addColorStop(0.7, "rgba(255,255,255,0.06)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** the printed face of a stack slab: index, layer, a drawn glyph, name, one real figure, and where it sits in the stack */
function cardTexture(it: StackItem, idx: number, total: number) {
  const W = 600, H = 854, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, F = `-apple-system, "SF Pro Display", "Helvetica Neue", Helvetica, Arial, sans-serif`;
  const ls = (v: string) => { if ("letterSpacing" in g) (g as unknown as { letterSpacing: string }).letterSpacing = v; };
  // a faint inner sheen so the face reads as printed glass
  const sh = g.createLinearGradient(0, 0, W, H); sh.addColorStop(0, "rgba(255,255,255,0.0)"); sh.addColorStop(1, "rgba(255,255,255,0.0)");
  g.fillStyle = sh; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 34); g.fill();
  g.strokeStyle = "rgba(26,21,18,0.10)"; g.lineWidth = 2; g.stroke();
  // header
  g.textBaseline = "alphabetic"; g.font = `600 30px ${F}`; ls("2px");
  g.fillStyle = "#e2263b"; g.fillText(String(idx + 1).padStart(2, "0"), 48, 84);
  g.fillStyle = "rgba(26,21,18,0.5)"; g.textAlign = "right"; g.fillText(it.layer.toUpperCase(), W - 48, 84); g.textAlign = "left";
  g.fillStyle = "rgba(26,21,18,0.1)"; g.fillRect(48, 112, W - 96, 2);
  // glyph
  g.save(); g.translate(W / 2, 330); g.strokeStyle = "#1a1512"; g.fillStyle = "#1a1512"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
  const ring = () => { g.save(); g.strokeStyle = "rgba(226,38,59,0.55)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 150, 0, Math.PI * 2); g.stroke(); g.setLineDash([3, 12]); g.beginPath(); g.arc(0, 0, 178, 0, Math.PI * 2); g.stroke(); g.restore(); };
  ring();
  if (it.icon === "prompt") { g.beginPath(); g.roundRect(-92, -70, 184, 140, 18); g.stroke(); g.beginPath(); g.moveTo(-52, -18); g.lineTo(-18, 8); g.lineTo(-52, 34); g.stroke(); g.beginPath(); g.moveTo(4, 34); g.lineTo(52, 34); g.stroke(); }
  if (it.icon === "box") { g.beginPath(); g.moveTo(0, -84); g.lineTo(84, -40); g.lineTo(84, 52); g.lineTo(0, 96); g.lineTo(-84, 52); g.lineTo(-84, -40); g.closePath(); g.moveTo(-84, -40); g.lineTo(0, 4); g.lineTo(84, -40); g.moveTo(0, 4); g.lineTo(0, 96); g.stroke(); }
  if (it.icon === "shield") { g.beginPath(); g.moveTo(0, -92); g.lineTo(78, -62); g.lineTo(78, 6); g.quadraticCurveTo(70, 70, 0, 100); g.quadraticCurveTo(-70, 70, -78, 6); g.lineTo(-78, -62); g.closePath(); g.stroke(); g.beginPath(); g.roundRect(-30, -22, 60, 60, 10); g.stroke(); }
  if (it.icon === "key") { g.beginPath(); g.arc(-38, 0, 46, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(-38, 0, 12, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(8, 0); g.lineTo(98, 0); g.moveTo(74, 0); g.lineTo(74, 34); g.moveTo(96, 0); g.lineTo(96, 24); g.stroke(); }
  if (it.icon === "globe") { g.beginPath(); g.arc(0, 0, 88, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.ellipse(0, 0, 38, 88, 0, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(-88, 0); g.lineTo(88, 0); g.moveTo(-76, -44); g.lineTo(76, -44); g.moveTo(-76, 44); g.lineTo(76, 44); g.stroke(); }
  if (it.icon === "eye") { g.beginPath(); g.moveTo(-98, 0); g.quadraticCurveTo(0, -96, 98, 0); g.quadraticCurveTo(0, 96, -98, 0); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill(); }
  if (it.icon === "disk") { for (const y of [-56, 0, 56]) { g.beginPath(); g.ellipse(0, y - 18, 84, 22, 0, 0, Math.PI * 2); g.stroke(); } g.beginPath(); g.moveTo(-84, -74); g.lineTo(-84, 56); g.moveTo(84, -74); g.lineTo(84, 56); g.stroke(); g.beginPath(); g.ellipse(0, 56, 84, 22, 0, 0, Math.PI); g.stroke(); }
  if (it.icon === "chain") { for (const dx of [-44, 44]) { g.save(); g.translate(dx, 0); g.rotate(-0.6); g.beginPath(); g.roundRect(-58, -30, 116, 60, 30); g.stroke(); g.restore(); } }
  g.restore();
  // name and figure
  g.textAlign = "center"; g.textBaseline = "alphabetic"; ls("-1px");
  let size = 74; g.font = `600 ${size}px ${F}`; while (g.measureText(it.face).width > W - 100 && size > 40) { size -= 2; g.font = `600 ${size}px ${F}`; }
  g.fillStyle = "#1a1512"; g.fillText(it.face, W / 2, 612);
  ls("0px"); g.font = `500 32px ${F}`; g.fillStyle = "rgba(26,21,18,0.55)"; g.fillText(it.spec, W / 2, 664);
  // position in the stack
  const gap = 26, x0 = W / 2 - ((total - 1) * gap) / 2;
  for (let k = 0; k < total; k++) { g.beginPath(); g.fillStyle = k === idx ? "#e2263b" : "rgba(26,21,18,0.2)"; g.arc(x0 + k * gap, 772, k === idx ? 7 : 4.5, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function Rig() {
  const { size, camera } = useThree();
  const L = useMemo(() => layoutFor(size.width / size.height), [size.width, size.height]);
  const poses = useMemo(() => staticPoses(L), [L]);

  const built = useMemo(() => {
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#ffffff", transmission: 1, ior: 1.5, thickness: 0.4, roughness: 0.05, emissive: new THREE.Color("#E5A95C"), emissiveIntensity: 0.04, metalness: 0,
      dispersion: 0.55, clearcoat: 1, clearcoatRoughness: 0.06, attenuationColor: new THREE.Color("#ffe2bf"), attenuationDistance: 3, envMapIntensity: 2.4, specularIntensity: 1, specularColor: new THREE.Color("#ffffff"),
    });
    // the two finishes of the reference cube: white ceramic and red lacquer, both clear-coated
    const ceramic = new THREE.MeshPhysicalMaterial({ color: "#f3f1ed", roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.9, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.6 });
    const lacquer = new THREE.MeshPhysicalMaterial({ color: "#d81f35", roughness: 0.24, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1, emissive: new THREE.Color("#5a0610"), emissiveIntensity: 0.18 });
    const core = new THREE.MeshBasicMaterial({ color: WARM.clone(), toneMapped: false });
    const edge = new THREE.LineBasicMaterial({ color: WARM_HOT.clone(), transparent: true, opacity: 0.7, toneMapped: false });
    const grid = new THREE.LineBasicMaterial({ color: WARM_HOT.clone(), transparent: true, opacity: 1, toneMapped: false });
    const gridG = gridBoxGeometry(2);
    const frameG = frameGeometry(0.07);
    const brushed = brushedTexture();
    const goldM = new THREE.MeshPhysicalMaterial({ color: "#c98d4c", metalness: 1, roughness: 0.32, roughnessMap: brushed, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 1.25 });
    // obsidian: near-black, polished, so the light behind it shows only as a corona
    const obsidian = lacquer;
    const wire = new THREE.LineBasicMaterial({ color: "#1a1512", transparent: true, opacity: 0, toneMapped: false });
    const boxG = new RoundedBoxGeometry(1, 1, 1, 4, 0.085), coreG = new THREE.IcosahedronGeometry(0.11, 3);
    const edgeG = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004));
    const octaG = new THREE.OctahedronGeometry(1, 0), octaEdgeG = new THREE.EdgesGeometry(octaG);
    const planeG = new THREE.PlaneGeometry(1, 1);
    const badgeTex = STACK.items.map((it, k) => cardTexture(it, k, STACK.items.length));
    const badgeMat = badgeTex.map((map) => new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));

    const root = new THREE.Group();
    const blocks = Array.from({ length: N }, (_, i) => {
      const g = new THREE.Group();
      const red = isRed(i);
      const box = new THREE.Mesh(boxG, red ? lacquer : ceramic), c = new THREE.Mesh(coreG, core), e = new THREE.LineSegments(edgeG, edge);
      const gr = new THREE.LineSegments(gridG, grid); gr.visible = false;
      const fr = new THREE.Mesh(frameG, goldM);
      g.add(box, c, e, gr, fr);
      const octa = i < 6 ? new THREE.Mesh(octaG, obsidian) : null, octaEdge = i < 6 ? new THREE.LineSegments(octaEdgeG, wire) : null;
      if (octa && octaEdge) { octa.add(octaEdge); g.add(octa); }
      const badge = i < SLABS ? new THREE.Mesh(planeG, badgeMat[i]) : null;
      if (badge) { badge.position.z = 0.506; g.add(badge); }
      root.add(g);
      fr.visible = false; c.visible = false; e.visible = false;
      return { g, box, c, e, gr, fr, octa, badge, red, lit: false };
    });

    // constellation lines between node centres
    const linePos = new Float32Array(EDGES.length * 6);
    const lineG = new THREE.BufferGeometry(); lineG.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    const lineM = new THREE.LineBasicMaterial({ color: "#1a1512", transparent: true, opacity: 0, toneMapped: false });
    const lines = new THREE.LineSegments(lineG, lineM); lines.frustumCulled = false; root.add(lines);

    // warm bloom behind the spire, a cold one at the end of the tunnel
    const glowTex = radialTexture();
    const glowM = new THREE.SpriteMaterial({ map: glowTex, color: new THREE.Color("#3a2c26"), transparent: true, depthWrite: false, opacity: 0 });
    const glow = new THREE.Sprite(glowM); root.add(glow);

    // constellation: a corona behind each gem, and a signal with a short tail that walks the route
    const coronaTex = coronaTexture();
    const coronaM = NODES.map(() => new THREE.SpriteMaterial({ map: coronaTex, color: RED.clone(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false }));
    const coronas = coronaM.map((m) => { const sp = new THREE.Sprite(m); root.add(sp); return sp; });
    const signalM = new THREE.SpriteMaterial({ map: glowTex, color: RED.clone(), transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
    const signal = Array.from({ length: 14 }, () => { const sp = new THREE.Sprite(signalM); root.add(sp); return sp; });

    // a warm light behind the slab in focus; drawn in the opaque pass so the glass refracts it
    const haloM = blocks.slice(0, SLABS).map(() => new THREE.MeshBasicMaterial({ map: glowTex, color: new THREE.Color(0, 0, 0), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    const halos = haloM.map((m, k) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); h.position.z = -0.9; h.scale.set(1.6, 1.3, 1); blocks[k].g.add(h); return h; });
    // the request path: one line every layer sits on, with a pulse that crosses the stack
    const pathM = new THREE.MeshBasicMaterial({ color: INK.clone(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const path = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.012), pathM); root.add(path);
    const pulseM = new THREE.MeshBasicMaterial({ map: glowTex, color: RED.clone(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const pulse = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pulseM); pulse.scale.set(1.6, 0.22, 1); root.add(pulse);

    // the tunnel: square frames every few metres plus streaks running along the walls
    const tunnel = new THREE.Group(); tunnel.visible = false;
    const barM = new THREE.MeshBasicMaterial({ color: INK.clone(), toneMapped: false, transparent: true, opacity: 0 });
    const FR = 46, RAD = 2.6, barG = new THREE.BoxGeometry(1, 1, 1);
    const frames = new THREE.InstancedMesh(barG, barM, FR * 4);
    const streaks = new THREE.InstancedMesh(barG, barM, 140);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (let j = 0; j < FR; j++) {
      const z = -4 - j * 2.1;
      [[0, RAD], [0, -RAD], [RAD, 0], [-RAD, 0]].forEach(([x, y], k) => {
        sc.set(k < 2 ? RAD * 2 : 0.018, k < 2 ? 0.018 : RAD * 2, 0.018);
        frames.setMatrixAt(j * 4 + k, m.compose(v.set(x, y, z), q.identity(), sc));
      });
    }
    for (let j = 0; j < 140; j++) {
      const side = j % 4, along = (hash(j + 50) * 2 - 1) * RAD;
      const x = side < 2 ? along : (side === 2 ? RAD : -RAD), y = side < 2 ? (side === 0 ? RAD : -RAD) : along;
      streaks.setMatrixAt(j, m.compose(v.set(x * 0.98, y * 0.98, -6 - hash(j + 70) * 92), q.identity(), sc.set(0.018, 0.018, 1.5 + hash(j + 90) * 4)));
    }
    tunnel.add(frames, streaks);
    const endGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: "#ffffff", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
    endGlow.position.set(0, 0, -96); endGlow.scale.setScalar(30); tunnel.add(endGlow);
    root.add(tunnel);

    // the hero photograph (blender/hero.py), pinned in front of the sky and cropped like object-fit: cover
    const photoTex = new THREE.Texture(); // the light theme has no hero photograph
    photoTex.colorSpace = THREE.SRGBColorSpace;
    const photoM = new THREE.MeshBasicMaterial({ map: photoTex, transparent: true, depthWrite: false, toneMapped: false });
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), photoM); photo.renderOrder = -1; root.add(photo);

    // night sky that follows the camera
    const skyM = new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color("#2a4f9a") }, uI: { value: 1 } } });
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(170, 96), skyM); sky.renderOrder = -1; root.add(sky);

    // rock pedestal and the gold dust around the building
    const rockM = new THREE.MeshStandardMaterial({ color: "#0d0b0a", roughness: 0.78, metalness: 0.15, flatShading: true });
    const rock = new THREE.Mesh(rockGeometry(), rockM); root.add(rock);
    const dustPos = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i++) { dustPos[i * 3] = (hash(i + 900) - 0.5) * 4.2; dustPos[i * 3 + 1] = (hash(i + 1300) - 0.5) * 5.5; dustPos[i * 3 + 2] = (hash(i + 1700) - 0.5) * 3; }
    const dustG = new THREE.BufferGeometry(); dustG.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustM = new THREE.PointsMaterial({ color: new THREE.Color("#ffd9a0").multiplyScalar(2), size: 0.018, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const dust = new THREE.Points(dustG, dustM); root.add(dust);

    // far stars
    const starPos = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) { starPos[i * 3] = (hash(i + 200) - 0.5) * 70; starPos[i * 3 + 1] = (hash(i + 400) - 0.5) * 40; starPos[i * 3 + 2] = -6 - hash(i + 600) * 60; }
    const starG = new THREE.BufferGeometry(); starG.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starG, new THREE.PointsMaterial({ color: "#1a1512", size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false })); stars.visible = false;
    root.add(stars);

    const dispose = () => {
      [ceramic, signalM, ...coronaM, glass, core, edge, grid, wire, lineM, glowM, pathM, pulseM, ...haloM, path.geometry, pulse.geometry, ...halos.map((h) => h.geometry), barM, endGlow.material, stars.material, skyM, rockM, dustM, ...badgeMat].forEach((x) => x.dispose());
      [gridG, frameG, sky.geometry, rock.geometry, dustG, photo.geometry].forEach((x) => x.dispose()); photoM.dispose(); photoTex.dispose(); goldM.dispose(); brushed.dispose();
      [boxG, coreG, edgeG, octaG, octaEdgeG, planeG, lineG, barG, starG].forEach((x) => x.dispose());
      [glowTex, coronaTex, ...badgeTex].forEach((x) => x.dispose());
    };
    return { root, ceramic, lacquer, blocks, coronas, coronaM, signal, signalM, halos, haloM, path, pathM, pulse, pulseM, goldM, glass, core, edge, grid, sky, skyM, rock, photo, photoM, photoTex, dust, dustM, wire, lines, linePos, lineM, glow, glowM, tunnel, barM, endGlow, dispose };
  }, []);
  useEffect(() => built.dispose, [built]);

  const anchors = useRef<(THREE.Group | null)[]>([]);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const readyFrames = useRef(0);
  const lamps = useRef<(THREE.PointLight | null)[]>([]);
  const rim = useRef<THREE.DirectionalLight>(null);
  const tmp = useMemo(() => ({ a: pose(), b: pose(), c: new THREE.Color(), spin: new THREE.Quaternion(), center: new THREE.Vector3(), yAxis: new THREE.Vector3(0, 1, 0), kept: new THREE.Vector3(), keptQ: new THREE.Quaternion(), keptYaw: new THREE.Quaternion() }), []);
  const keptSlots27 = useMemo(() => keptSlots(Array.from({ length: 27 }, (_, i) => isRed(i))), []);
  const clock = useRef(0);
  // the rubik: each cubelet's place in the 3×3×3 grid and its turned orientation
  const rubik = useMemo(() => ({
    g: Array.from({ length: 27 }, (_, i) => new THREE.Vector3((i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1)),
    q: Array.from({ length: 27 }, () => new THREE.Quaternion()),
    move: null as Move | null, next: 0.8, seed: 1,
    dg: new THREE.Vector3(), dq: new THREE.Quaternion(), rq: new THREE.Quaternion(),
    anchor: new THREE.Vector3(), tick: -1, glow: 1, spacing: 0.45, cubeQ: new THREE.Quaternion(), tilt: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.52, 0, 0.06)), yawQ: new THREE.Quaternion(),
  }), []);

  useFrame((_, dt) => {
    if (!stage.sceneReady && ++readyFrames.current > 2) { stage.sceneReady = true; window.dispatchEvent(new Event("dormer:scene")); }
    dt = Math.min(dt, 0.05);
    if (!stage.reduce) clock.current += dt;
    const t = clock.current;
    stage.s += (stage.raw - stage.s) * (1 - Math.exp(-dt * 7));
    const s = Math.min(stage.s, 5.999);

    // state weights
    const k = Math.min(5, Math.floor(s)), f = s - k;
    const w = [0, 0, 0, 0, 0, 0];
    const m = k < 5 ? smooth(WIN[k][0], WIN[k][1], f) : 0;
    w[k] = 1 - m; if (k < 5) w[k + 1] = m;
    const u = clamp01((k === 3 ? f : k > 3 ? 1 : 0) / CAROUSEL_END);
    const warm = 1 - smooth(1.45, 2.4, s);
    const wEdge = 0.6 * w[2] + 0.55 * w[3];

    // idle spin of the spire and cube around their centre
    const spinAng = 0; // the rubik turns itself
    tmp.spin.setFromAxisAngle(tmp.yAxis, spinAng);
    tmp.center.set(L.cx, L.cy, 0);

    // photo crop (object-fit: cover) and where the rock top lands in the world at z = 0
    const cam0 = camera as THREE.PerspectiveCamera;
    const PD = 55, ph = 2 * PD * Math.tan((cam0.fov * Math.PI) / 360), pw = ph * cam0.aspect;
    const zoom = 1.04 + (stage.reduce ? 0 : 0.015 * Math.sin(t * 0.12)) + 0.05 * (1 - w[0]);
    const ia = 16 / 9, va = cam0.aspect;
    let rx = 1, ry = 1, ox = 0, oy = 0;
    if (va >= ia) { ry = ia / va; oy = (1 - ry) * 0.55; } else { rx = va / ia; ox = Math.min(1 - rx, Math.max(0, 0.68 - rx / 2)); }
    const pm = stage.reduce ? 0 : 1, pdx = -stage.px * 0.6 * pm, pdy = stage.py * 0.35 * pm;
    {
      const nx = 2 * ((ANCHOR_U - ox) / rx - 0.5) * zoom + pdx / (pw / 2), ny = 2 * ((ANCHOR_V - oy) / ry - 0.5) * zoom + pdy / (ph / 2);
      cam0.updateMatrixWorld();
      const v = new THREE.Vector3(nx, ny, 0.5).unproject(cam0).sub(cam0.position).normalize();
      void v;
      // the hero cube sits in the middle of the first screen, the headline split either side of it
      // (centred above the stacked text on phones); heroC = anchor + 1.7 * spacing up
      rubik.spacing = (L.wide ? 0.56 : 0.5) * L.k;
      rubik.anchor.set(L.wide ? 0 : L.cx, L.wide ? 0.12 - rubik.spacing * 1.7 : L.cy - 0.25, 0);
    }
    // rubik moves: turn one layer a quarter, rest, pick another
    const rubikOn = (w[0] + w[1]) > 0.02 && !stage.reduce;
    if (rubikOn && !rubik.move && stage.meter.running && stage.meter.tick !== rubik.tick) { // one layer per metered second
      rubik.tick = stage.meter.tick;
      const r = (k: number) => hash(rubik.seed * 7.3 + k); rubik.seed++;
      rubik.move = { axis: Math.floor(r(1) * 3), layer: Math.floor(r(2) * 3) - 1, dir: r(3) < 0.5 ? -1 : 1, t0: t };
    }
    let mp = 0;
    if (rubik.move) {
      mp = clamp01((t - rubik.move.t0) / 0.62);
      if (mp >= 1) {
        const m = rubik.move; rubik.rq.setFromAxisAngle(AXES[m.axis], (m.dir * Math.PI) / 2);
        for (let i = 0; i < 27; i++) if (Math.round(rubik.g[i].getComponent(m.axis)) === m.layer) {
          rubik.g[i].applyQuaternion(rubik.rq).round(); rubik.q[i].premultiply(rubik.rq).normalize();
        }
        rubik.move = null; rubik.next = t + 0.45; mp = 0;
      }
    }
    // the whole cube drifts slowly so the turns read in 3D
    rubik.yawQ.setFromAxisAngle(tmp.yAxis, 0.78 + t * 0.12 + stage.px * 0.25);
    rubik.cubeQ.copy(rubik.tilt).multiply(rubik.yawQ);
    const rubikPose = (i: number, exploded: number, center: THREE.Vector3, spacing: number, size: number, out: Pose) => {
      if (i >= 27) { out.p.copy(center); out.q.identity(); out.s.setScalar(0.001); return; }
      rubik.dg.copy(rubik.g[i]); rubik.dq.copy(rubik.q[i]);
      const m = rubik.move;
      if (m && Math.round(rubik.g[i].getComponent(m.axis)) === m.layer) {
        const turn = mp < 0.82 ? easeInOut(mp / 0.82) * 1.03 : 1.03 - 0.03 * easeInOut((mp - 0.82) / 0.18); // a small overshoot, then it clicks in
        rubik.rq.setFromAxisAngle(AXES[m.axis], (m.dir * Math.PI * turn) / 2);
        rubik.dg.applyQuaternion(rubik.rq); rubik.dq.premultiply(rubik.rq);
      }
      out.p.copy(rubik.dg).multiplyScalar(spacing * (1 + exploded)).applyQuaternion(rubik.cubeQ).add(center);
      out.q.copy(rubik.cubeQ).multiply(rubik.dq);
      out.s.setScalar(size);
    };
    const heroC = tmp.center.copy(rubik.anchor).add(new THREE.Vector3(0, rubik.spacing * 1.7, 0));
    const breath = stage.reduce ? 0 : 1;
    const bigC = new THREE.Vector3(L.cx, L.cy, 0);

    const { blocks } = built;
    const specRead = clamp01((s - 4.05) / 0.5); // how much of the spec table has scrolled past
    // kept: the cube closes its gaps as the section scrolls, and turns slowly
    const keptProg = clamp01((s - 4.55) / 0.5), keptE = 1 - Math.pow(1 - keptProg, 3);
    const keptSp = (L.wide ? 0.62 : 0.66) * L.k, keptC = tmp.kept.set(0, L.wide ? 0.18 : 0.35, 0);
    tmp.keptQ.copy(rubik.tilt).multiply(tmp.keptYaw.setFromAxisAngle(tmp.yAxis, 0.62 + (stage.reduce ? 0 : t * 0.16)));
    // request path pulse, crossing the row every 2.6 s
    const pulseX = ((t / 2.6) % 1) * 22 - 11;
    built.path.position.set(0, L.rowY - 1.12 * L.rowK, -0.35); // a rail the slabs stand on built.path.visible = w[3] > 0.02;
    built.pathM.opacity = 0.18 * w[3];
    built.pulse.position.set(pulseX, L.rowY - 1.12 * L.rowK, -0.3); built.pulse.visible = w[3] > 0.02;
    built.pulseM.opacity = 0.75 * w[3];
    for (let i = 0; i < N; i++) {
      const out = tmp.a;
      out.p.set(0, 0, 0); out.s.set(0, 0, 0);
      let qInit = false;
      const add = (P: Pose, wt: number) => {
        if (wt <= 0) return;
        out.p.addScaledVector(P.p, wt); out.s.addScaledVector(P.s, wt);
        if (!qInit) { out.q.copy(P.q); qInit = true; } else out.q.slerp(P.q, wt / (wt + 1e-6 + (1 - wt)));
      };
      if (w[0] > 0) {
        // opened up a little, like the reference: each cube drifts on its own slow breath away from the centre
        rubikPose(i, 0.16 + 0.07 * breath * Math.sin(t * 0.7 + hash(i + 7) * 6.28), heroC, rubik.spacing, rubik.spacing * 0.86, tmp.b);
        add(tmp.b, w[0]);
      }
      if (w[1] > 0) { rubikPose(i, 0.42, bigC, 0.5 * L.k, 0.44 * L.k, tmp.b); add(tmp.b, w[1]); }
      if (w[2] > 0) { ringPose(L, i, t, tmp.b); add(tmp.b, w[2]); }
      if (w[3] > 0) { layerPose(L, i, u, tmp.b); add(tmp.b, w[3]); }
      if (w[4] > 0) { matrixPose(L, i, specRead, tmp.b); add(tmp.b, w[4]); }
      if (w[5] > 0) {
        if (i < 27) {
          tmp.b.p.copy(keptSlots27[i]).multiplyScalar(keptSp * (1.04 + 0.5 * (1 - keptE))).applyQuaternion(tmp.keptQ).add(keptC);
          tmp.b.q.copy(tmp.keptQ); tmp.b.s.setScalar(keptSp * 0.95);
        } else { tmp.b.p.copy(keptC); tmp.b.q.identity(); tmp.b.s.setScalar(0.001); }
        add(tmp.b, w[5]);
      }

      const b = blocks[i];
      b.g.position.copy(out.p); b.g.quaternion.copy(out.q); b.g.scale.copy(out.s).max(new THREE.Vector3(1e-4, 1e-4, 1e-4));
      const octaW = 0, boxW = 1;
      b.box.scale.setScalar(Math.max(boxW, 1e-4)); b.e.scale.setScalar(Math.max(boxW, 1e-4));
      b.box.visible = boxW > 0.01;
      // finish: slabs are white cards; a read spec column turns red; elsewhere each cube keeps its own colour
      const col = i % 7, readCol = specRead * 7 > col + 0.5;
      b.box.material = w[3] > 0.5 ? (b.badge ? built.ceramic : built.lacquer)
        : w[4] > 0.5 ? (readCol ? built.lacquer : built.ceramic)
        : b.red ? built.lacquer : built.ceramic;
      const gridW = w[0] + w[1];
      void gridW; b.fr.visible = false; b.e.visible = false;
      const coreW = w[0] + w[1] + 0.7 * w[2];
      void coreW; b.c.visible = false;
      if (b.octa) { b.octa.visible = octaW > 0.01; b.octa.scale.setScalar(Math.max(octaW, 1e-4)); }
      if (b.badge) {
        // focus: 1 on the slab the caption describes, falling off on its neighbours
        const focus = 1 - smooth(0, 1.1, Math.abs(i - (u * 6.2 + 1.2)));
        // the pulse lights each slab as it passes through
        const hit = Math.exp(-(((b.g.position.x - pulseX) / 0.7) ** 2));
        b.badge.visible = w[3] > 0.02;
        b.badge.scale.setScalar(Math.max(0.94 * w[3], 1e-4));
        (b.badge.material as THREE.MeshBasicMaterial).opacity = (0.32 + 0.68 * focus + 0.25 * hit) * smooth(0.4, 1, w[3]);
        built.halos[i].visible = false;
        b.g.position.y += 0.12 * focus * w[3] * L.rowK; // the slab in focus lifts out of the row
      }
    }

    const tunnelW = smooth(4.62, 4.95, s);
    void warm; void wEdge;
    built.wire.opacity = 0.22 * w[4];
    // a soft shadow pool under the cube, the way a studio floor would hold it
    const cubeW = w[0] + w[1] + w[5];
    built.glowM.opacity = 0.2 * cubeW;
    const under = w[5] > 0.5 ? keptC : w[0] > 0.5 ? heroC : bigC, reach = w[5] > 0.5 ? keptSp * 2.6 : w[0] > 0.5 ? rubik.spacing * 3 : 1.6 * L.k;
    built.glow.position.set(under.x, under.y - reach * 0.95, under.z - 0.6);
    built.glow.scale.set(reach * 2.6, reach * 0.55, 1);
    built.glow.visible = cubeW > 0.01;
    if (rim.current) rim.current.intensity = 1.4;
    if (light.current) { light.current.position.copy(w[5] > 0.5 ? keptC : w[0] > 0.5 ? heroC : bigC).add(new THREE.Vector3(1.4, 1.6, 2.6)); light.current.intensity = 6; light.current.color.set("#fff6ee"); }

    // sky follows the camera; blue aurora, silver later, lilac in the tunnel
    built.sky.position.set(camera.position.x, camera.position.y, camera.position.z - 70);
    built.skyM.uniforms.uT.value = t;
    (built.skyM.uniforms.uA.value as THREE.Color).copy(RED);
    built.skyM.uniforms.uI.value = 1 - 0.04 * w[4];
    // the rock sinks away after the hero
    built.rock.visible = false;
    built.photo.visible = false;
    built.photo.position.set(cam0.position.x + pdx, cam0.position.y + pdy, cam0.position.z - PD);
    built.photo.scale.set(pw * zoom, ph * zoom, 1);
    built.photoTex.repeat.set(rx, ry); built.photoTex.offset.set(ox, oy);
    built.photoM.opacity = smooth(0.42, 1, w[0]); // the photo is gone before the cube is half grown
    built.rock.position.set(L.cx + 0.25 * L.k, poses.foot - 2.9 * L.k - (1 - w[0]) * 9, -0.1);
    built.rock.scale.setScalar(L.k * 0.85);
    built.rock.rotation.set(0.05, t * 0.03, -0.1);
    built.dust.position.copy(w[0] > 0.5 ? heroC : bigC); built.dust.scale.setScalar(w[0] > 0.5 ? rubik.spacing * 1.6 : 1); built.dust.rotation.y = t * 0.05;
    built.dust.visible = false;

    rubik.glow += ((stage.meter.running ? 1 : 0.3) - rubik.glow) * Math.min(1, dt * 2.5); // a closed session dims
    // lamps ride inside the first three lit cubelets of the rubik
    {
      const lit = built.blocks.filter((b, i) => b.lit && i < 27).slice(0, 3);
      lamps.current.forEach((l) => { if (l) l.intensity = 0; }); void lit;
    }

    // constellation lines and labels
    for (let e = 0; e < EDGES.length; e++) {
      const a = blocks[EDGES[e][0]].g.position, c = blocks[EDGES[e][1]].g.position;
      built.linePos.set([a.x, a.y, a.z, c.x, c.y, c.z], e * 6);
    }
    built.lines.geometry.attributes.position.needsUpdate = true;
    built.lineM.opacity = 0;

    // the signal: agent → relay → Dormer desktop → you, 2.8 s on the move, then a held breath
    const routeP = ROUTE.map((n) => blocks[n].g.position);
    const segLen = routeP.slice(1).map((p, k) => p.distanceTo(routeP[k])), total = segLen.reduce((a, b) => a + b, 0) || 1;
    const at = (f: number, out: THREE.Vector3) => {
      let d = clamp01(f) * total, k = 0;
      while (k < segLen.length - 1 && d > segLen[k]) { d -= segLen[k]; k++; }
      return out.copy(routeP[k]).lerp(routeP[k + 1], segLen[k] ? Math.min(1, d / segLen[k]) : 0);
    };
    const cyc = (t % 3.8) / 2.8, sigOn = cyc <= 1 && !stage.reduce;
    const stops = ROUTE.map((_, k) => segLen.slice(0, k).reduce((a, b) => a + b, 0) / total);
    const flare = (node: number) => { const k = ROUTE.indexOf(node); return k < 0 || !sigOn ? 0 : Math.exp(-(((cyc - stops[k]) / 0.07) ** 2)); };
    built.signal.forEach((sp, k) => {
      sp.visible = false; void sigOn;
      at(cyc - k * 0.0045, sp.position); sp.position.z += 0.05;
      sp.scale.setScalar((0.16 - k * 0.0105) * L.ek);
    });
    built.signalM.opacity = 0.9 * smooth(0.5, 1, w[4]);
    built.coronas.forEach((sp, n) => {
      const named = ANCHOR_NODES.includes(n), fl = flare(n), breathe = 0.82 + 0.18 * Math.sin(t * 0.9 + n * 1.7);
      sp.position.copy(blocks[n].g.position); sp.position.z -= 0.12;
      sp.scale.setScalar((named ? 1.12 : 0.62) * L.ek * (1 + 0.12 * fl));
      sp.visible = false;
      built.coronaM[n].opacity = w[4] * ((named ? 0.35 : 0.15) * breathe + 0.45 * fl);
    });
    SPEC.anchors.forEach((an, j) => {
      anchors.current[j]?.position.copy(blocks[an.node].g.position);
      const el = labels.current[j];
      if (el) { const o = smooth(0.55, 0.95, w[4]); el.style.opacity = String(o * (0.55 + 0.45 * Math.min(1, flare(an.node) * 1.6))); el.style.visibility = o > 0.01 ? "visible" : "hidden"; } // a label wakes when the signal reaches its node
    });

    // warp: camera accelerates into the tunnel
    const d = 0, dolly = 0;
    const cam = camera as THREE.PerspectiveCamera;
    built.tunnel.visible = false; void tunnelW;
    built.barM.opacity = 0.55 * tunnelW;
    (built.endGlow.material as THREE.SpriteMaterial).opacity = smooth(0.35, 1, d);
    const parX = stage.reduce ? 0 : stage.px * 0.25, parY = stage.reduce ? 0 : -stage.py * 0.15;
    cam.position.x += (parX * (1 - d) - cam.position.x) * 0.06;
    cam.position.y += (parY * (1 - d) - cam.position.y) * 0.06;
    cam.position.z = L.z0 - dolly * 88;
    cam.fov = 35 + 40 * smooth(0.1, 0.9, d);
    cam.rotation.set(0, 0, dolly * 0.5);
    cam.updateProjectionMatrix();
  });

  return (
    <>
      <primitive object={built.root} />
      <pointLight ref={light} distance={8} decay={1.4} />
      {[0, 1, 2].map((k) => <pointLight key={k} ref={(l) => { lamps.current[k] = l; }} intensity={0} />)}
      <hemisphereLight args={["#fffaf3", "#cfc6bb", 1.15]} />
      <directionalLight position={[-4, 6, 6]} intensity={2.1} color="#fff8f0" />
      <directionalLight ref={rim} position={[L.cx + 4, 3, -5]} color="#ffd9d0" />
      {SPEC.anchors.map((a, j) => (
        <group key={a.title} ref={(g) => { anchors.current[j] = g; }}>
          <Html zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
            <div ref={(el) => { labels.current[j] = el; }} style={{ opacity: 0, visibility: "hidden" }} className={`flex -translate-y-1/2 items-center gap-3 whitespace-nowrap ${NODES[a.node][0] > 0.5 ? "-translate-x-[calc(100%+34px)] flex-row-reverse text-right" : "translate-x-[34px]"}`}>
              <span className="h-px w-8 bg-gradient-to-r from-ink/0 via-crimson/60 to-ink/0" />
              <span>
                <span className="block text-[13px] font-medium tracking-[-0.01em] text-ink">{a.title}</span>
                <span className="mt-0.5 hidden text-[11.5px] tracking-[0.02em] text-ink/50 sm:block">{a.sub}</span>
              </span>
            </div>
          </Html>
        </group>
      ))}
    </>
  );
}

/** The studio light the glass reflects. Loaded and prefiltered by hand: drei's <Environment> loses the WebGL context in current Chrome on Apple GPUs. */
function HdrEnvironment({ url, intensity }: { url: string; intensity: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    let rt: THREE.WebGLRenderTarget | null = null, gone = false;
    new RGBELoader().setDataType(THREE.HalfFloatType).load(url, (t) => {
      if (gone) { t.dispose(); return; }
      t.mapping = THREE.EquirectangularReflectionMapping;
      rt = pm.fromEquirectangular(t);
      t.dispose();
      scene.environment = rt.texture;
    });
    scene.environmentIntensity = intensity;
    return () => { gone = true; if (scene.environment === rt?.texture) scene.environment = null; rt?.dispose(); pm.dispose(); };
  }, [gl, scene, url, intensity]);
  return null;
}

export default function Scene3D() {
  // stop drawing once the light section covers the screen
  const [live, setLive] = useState(true);
  const liveRef = useRef(true);
  useStage((raw) => { const on = raw < 6.05; if (on !== liveRef.current) { liveRef.current = on; setLive(on); } });
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0" style={{ visibility: live ? "visible" : "hidden" }}>
      <Canvas frameloop={live ? "always" : "never"} dpr={[1, 1.75]} camera={{ fov: 35, position: [0, 0, 9], near: 0.1, far: 140 }}
        gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping }}>
        <color attach="background" args={["#efebe4"]} />
        <HdrEnvironment url="/cx/studio.hdr" intensity={0.6} />
        <Rig />
        <EffectComposer multisampling={4}>
          <N8AO halfRes aoRadius={0.5} distanceFalloff={0.7} intensity={2.6} color="#2a1d18" />
          <Bloom mipmapBlur intensity={0.35} luminanceThreshold={1} luminanceSmoothing={0.2} radius={0.6} />
          <Vignette offset={0.35} darkness={0.22} />
          <ChromaticAberration offset={CA_OFFSET} radialModulation modulationOffset={0.35} />
          <Noise opacity={0.025} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
