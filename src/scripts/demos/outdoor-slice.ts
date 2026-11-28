// A 2D side slice of the voxel engine's outdoor scene, shared by the sun
// demos: hills from layered noise, a tunnel under them, round-crowned trees,
// and the engine's two ways to ask "does the sun reach this face?":
// an exact ray through the voxels, and the column map's horizon
// (crates/svet-render/shaders/key_horizon.wgsl, reduced to one horizontal axis).
import { hash, noise } from './voxel-noise';

export const W = 256;
export const H = 128;
/** A column-map cell is 2 voxels wide, as in the engine. */
export const CELL = 2;
/** The sun disc's angular radius; the engine's testbed draws it 3° wide. */
export const SUN_RADIUS = (3 * Math.PI) / 180;

/** 0 air, 1 grass, 2 soil, 3 rock, 4 trunk, 5 leaves. Row 0 is the top. */
export type Grid = Uint8Array;

export function generate(seed: number): Grid {
  const g = new Uint8Array(W * H);
  const ground: number[] = [];
  for (let x = 0; x < W; x++) {
    const n =
      noise(x + seed * 131, 7, 64) * 34 +
      noise(x + seed * 57, 19, 20) * 12 +
      noise(x + seed * 13, 41, 6) * 3;
    ground.push(Math.round(H - 34 - n));
  }
  for (let x = 0; x < W; x++) {
    for (let y = ground[x]; y < H; y++) {
      const depth = y - ground[x];
      g[y * W + x] = depth === 0 ? 1 : depth < 5 ? 2 : 3;
    }
  }
  // A tunnel under the hills, open at its lower end like the cave mouth.
  const t0 = 150 + Math.floor(hash(seed, 3) * 30);
  for (let x = t0; x < W - 6; x++) {
    const cy = ground[t0] + 4 + (x - t0) * 0.18;
    for (let y = Math.floor(cy - 5); y <= cy + 5; y++) {
      if (y > 0 && y < H - 2 && Math.hypot(0, y - cy) <= 5) g[y * W + x] = 0;
    }
  }
  // Trees, one per few cells, on the open ground left of the tunnel.
  for (let x = 6; x < t0 - 8; x += 9 + Math.floor(hash(x, seed) * 9)) {
    if (hash(x, seed + 1) < 0.25) continue;
    const base = ground[x];
    const tall = 14 + Math.floor(hash(x, seed + 2) * 10);
    const r = 5 + Math.floor(hash(x, seed + 3) * 4);
    for (let y = base - tall; y < base; y++) {
      if (y > 0) g[y * W + x] = g[y * W + x + 1] = 4;
    }
    const cy = base - tall - r + 2;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let xx = x - r; xx <= x + r + 1; xx++) {
        if (y < 1 || xx < 0 || xx >= W) continue;
        const inside = Math.hypot(xx - x - 0.5, y - cy) <= r;
        // Leaves kept by hash, as the engine keeps them at a fill.
        if (inside && !g[y * W + xx] && hash(xx * 7, y * 3) < 0.6)
          g[y * W + xx] = 5;
      }
    }
  }
  return g;
}

export function carve(g: Grid, cx: number, cy: number, r: number): void {
  for (let y = Math.max(0, cy - r); y <= Math.min(H - 3, cy + r); y++) {
    for (let x = Math.max(0, cx - r); x <= Math.min(W - 1, cx + r); x++) {
      if (Math.hypot(x - cx, y - cy) <= r) g[y * W + x] = 0;
    }
  }
}

/** The column map: per 2-voxel cell, the row of its highest solid voxel (H if none). */
export function columnTops(g: Grid): Int16Array {
  const tops = new Int16Array(W / CELL).fill(H);
  for (let c = 0; c < W / CELL; c++) {
    for (let y = 0; y < H && tops[c] === H; y++) {
      for (let k = 0; k < CELL; k++) if (g[y * W + c * CELL + k]) tops[c] = y;
    }
  }
  return tops;
}

/** Sun direction for an hour from 6 (east horizon, right) to 18 (west, left). */
export function sunDir(hour: number): { x: number; z: number; up: boolean } {
  const a = (Math.PI * (hour - 6)) / 12;
  return { x: Math.cos(a), z: Math.sin(a), up: a > 0 && a < Math.PI };
}

/** The face a surface voxel shows to the air: up if open above, else a side. */
export function faceNormal(g: Grid, x: number, y: number): [number, number] {
  if (y === 0 || !g[(y - 1) * W + x]) return [0, 1];
  if (x > 0 && !g[y * W + x - 1]) return [-1, 0];
  if (x < W - 1 && !g[y * W + x + 1]) return [1, 0];
  if (y < H - 1 && !g[(y + 1) * W + x]) return [0, -1];
  return [0, 0];
}

/** One ray from (px, pz) toward (dx, dz) in voxel steps: 1 if it leaves the slice. */
export function rayOpen(
  g: Grid,
  px: number,
  pz: number,
  dx: number,
  dz: number,
): number {
  let x = px;
  let z = pz;
  for (let i = 0; i < 600; i++) {
    x += dx * 0.5;
    z += dz * 0.5;
    const col = Math.floor(x);
    const row = H - 1 - Math.floor(z);
    if (col < 0 || col >= W || row < 0) return 1;
    if (row < H && g[row * W + col]) return 0;
  }
  return 1;
}

/** Exact: three rays across the sun disc, averaged. */
export function exactVis(g: Grid, x: number, y: number, hour: number): number {
  const [nx, nz] = faceNormal(g, x, y);
  const a = (Math.PI * (hour - 6)) / 12;
  const px = x + 0.5 + nx * 0.6;
  const pz = H - 1 - y + 0.5 + nz * 0.6;
  let lit = 0;
  for (const o of [-1, 0, 1]) {
    const b = a + o * SUN_RADIUS * 0.8;
    if (b <= 0 || b >= Math.PI) continue;
    lit += rayOpen(g, px, pz, Math.cos(b), Math.sin(b));
  }
  return lit / 3;
}

export interface HorizonProbe {
  vis: number;
  /** The points the march read, in voxels (x, height above the bottom). */
  reads: { x: number; z: number }[];
}

const STEPS = 12;
const NEAR = 4;
const FAR = 256;
const RATIO = Math.pow(FAR / NEAR, 1 / (STEPS - 1));

/** The column map's horizon: 12 reads at growing distances, a refine, a soft ramp. */
export function horizonVis(
  tops: Int16Array,
  x: number,
  y: number,
  n: [number, number],
  hour: number,
): HorizonProbe {
  const reads: { x: number; z: number }[] = [];
  const sun = sunDir(hour);
  if (!sun.up) return { vis: 0, reads };
  const qx = x + 0.5 + n[0] * 2.5;
  const qz = H - 1 - y + 0.5 + n[1] * 2.5;
  const topZ = (c: number) => (tops[c] === H ? -Infinity : H - tops[c]);
  const own = Math.floor(qx / CELL);
  // Below the top of its own column: under cover, no sun.
  if (own >= 0 && own < tops.length && qz < topZ(own)) return { vis: 0, reads };
  const u = Math.sign(sun.x) || 1;
  const tanE = sun.z / Math.max(1e-4, Math.abs(sun.x));
  let tanH = -Infinity;
  let best = 0;
  let bestD = NEAR;
  let d = NEAR;
  let prev = 0;
  for (let i = 0; i < STEPS; i++, prev = d, d *= RATIO) {
    const c = Math.floor((qx + u * d) / CELL);
    if (c < 0 || c >= tops.length) break; // past the window: the rest is lit
    const h = topZ(c);
    if (h === -Infinity) continue;
    reads.push({ x: c * CELL + 1, z: h });
    const s = (h - qz) / d;
    if (s > tanH) tanH = s;
    if (prev && (h - qz) / prev > best) {
      best = (h - qz) / prev;
      bestD = prev;
    }
  }
  // Refine: walk up to 8 cells inside the interval that looked tallest.
  for (let k = 0; k < 8; k++) {
    const dd = bestD + k * CELL;
    const c = Math.floor((qx + u * dd) / CELL);
    if (c < 0 || c >= tops.length) break;
    const h = topZ(c);
    if (h !== -Infinity) tanH = Math.max(tanH, (h - qz) / Math.max(1, dd));
  }
  const ramp = 2 * Math.tan(SUN_RADIUS * 4); // widened so the edge is visible
  const vis = Math.min(1, Math.max(0, (tanE - tanH) / ramp + 0.5));
  return { vis, reads };
}

/** Light on a face with no sun: the sky's share. */
export const SKY_SHARE = 0.5;
/** Light of rock seen in the section, below the lit skin. */
export const SECTION = 0.5;
/** Air enclosed by rock above it: the inside of the tunnel. */
export const CAVE_AIR: [number, number, number] = [14, 13, 18];

/** True if ground (not a tree) lies above (x, y) in its column. */
export function covered(g: Grid, x: number, y: number): boolean {
  for (let k = y - 1; k >= 0; k--) {
    const m = g[k * W + x];
    if (m && m <= 3) return true;
  }
  return false;
}

export const BASE: [number, number, number][] = [
  [0, 0, 0],
  [132, 182, 84],
  [150, 116, 84],
  [138, 136, 132],
  [142, 96, 70],
  [88, 152, 78],
];

/** Sky colour for an hour: dark at night, warm near the horizon, blue at noon. */
export function skyAt(hour: number, t: number): [number, number, number] {
  const e = sunDir(hour).z;
  const night: [number, number, number] = [16, 20, 40];
  const day: [number, number, number] = [
    96 + 60 * t,
    150 + 50 * t,
    220 + 20 * t,
  ];
  const warm: [number, number, number] = [236, 150 + 40 * t, 96 + 80 * t];
  const mix = (a: number[], b: number[], k: number) =>
    a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
  if (e <= -0.1) return night;
  if (e < 0.25) {
    const k = (e + 0.1) / 0.35;
    return k < 0.5 ? mix(night, warm, k * 2) : mix(warm, day, (k - 0.5) * 2);
  }
  return day;
}
