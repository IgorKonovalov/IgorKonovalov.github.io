// Why a far slope shimmers, in one row of pixels over a 2D staircase of
// voxels. The camera looks down at the slope; a slider shrinks the voxels
// until several fit in one pixel, and the upscaler's jitter moves every
// pixel's sample point by a fraction of a pixel each frame. Each pixel then
// lands on another voxel and another face. The face normal gives two
// brightnesses (tread, riser), the gradient normal gives one; light
// computed at the hit point flips with the jitter, light stored per column
// cell and read over the pixel's footprint does not. This is the far field's
// shimmer and the two fixes the engine shipped (ADR-0112, Plan 0136).
import { noise, rgbOf } from './voxel-noise';

const WV = 320; // world width in voxels
const HV = 125; // world height in voxels
const N = 96; // screen pixels in the row
const ALPHA = Math.PI / 4; // the view looks down-right at 45°
const D = [Math.cos(ALPHA), -Math.sin(ALPHA)]; // ray direction
const P = [Math.sin(ALPHA), Math.cos(ALPHA)]; // the screen row's axis
const C = [90, 118]; // the row's centre in the world
const SUN_ELEV = (25 * Math.PI) / 180; // the sun, low on the left
const SUN = [-Math.cos(SUN_ELEV), Math.sin(SUN_ELEV)];
const AMBIENT = 0.18;
const HISTORY = 48;
const PHASES = 8;
const THRESHOLD = 4 / 255;

interface Labels {
  changed: string;
  vpp: string;
}

type Normal = 'face' | 'gradient';
type Light = 'hit' | 'stored';

/** Halton(2): the sub-pixel offsets an upscaler cycles through. */
function halton2(i: number): number {
  let f = 1;
  let r = 0;
  for (let k = i; k > 0; k = Math.floor(k / 2)) {
    f /= 2;
    r += f * (k % 2);
  }
  return r;
}

export function farShimmer(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const c = canvas?.getContext('2d');
  const sizeIn = root.querySelector<HTMLInputElement>('[data-act="size"]');
  const jitterBox = root.querySelector<HTMLInputElement>('[data-act="jitter"]');
  const counter = root.querySelector<HTMLElement>('.fs-counter');
  const normals = root.querySelectorAll<HTMLInputElement>(
    'input[name^="fs-normal"]',
  );
  const lights = root.querySelectorAll<HTMLInputElement>(
    'input[name^="fs-light"]',
  );
  if (!canvas || !c || !sizeIn || !jitterBox || !counter) {
    console.error('far-shimmer: the figure is missing a part', root);
    return;
  }
  const labels = JSON.parse(root.dataset.labels ?? '{}') as Labels;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = getComputedStyle(root);
  const rock: [number, number, number] = [62, 60, 58];
  const sunCol = rgbOf(style.getPropertyValue('--viz-4') || '#eda100');
  const rayCol = style.getPropertyValue('--viz-1') || '#2a78d6';
  const axis = style.getPropertyValue('--viz-axis') || '#c3c2b7';
  const sky: [number, number, number] = [214, 226, 240];
  const land: [number, number, number] = [150, 132, 104];

  // The world: a slope that rises to the right as a staircase of voxels,
  // with bumps that cast short shadows.
  const tops = new Int16Array(WV + 64);
  for (let x = -32; x < WV + 32; x++) {
    const bump = noise(x + 7, 3, 11) * 6 + noise(x + 99, 5, 4) * 2;
    tops[x + 32] = Math.round(8 + x * 0.33 + bump);
  }
  const top = (x: number) => tops[Math.min(Math.max(x + 32, 0), WV + 63)];
  const solid = (x: number, y: number) => y <= top(x);

  function faceNormal(nx: number, ny: number): [number, number] {
    return [nx, ny];
  }
  /** The 2D analogue of the engine's gradient over 27 neighbours. */
  function gradientNormal(x: number, y: number): [number, number] {
    let gx = 0;
    let gy = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if ((dx || dy) && solid(x + dx, y + dy)) {
          gx -= dx;
          gy -= dy;
        }
      }
    }
    const l = Math.hypot(gx, gy);
    return l === 0 ? [0, 1] : [gx / l, gy / l];
  }

  /** Does the sun reach this point? A ray through the voxels toward the sun. */
  function sunVisible(px: number, py: number): number {
    let x = px;
    let y = py;
    for (let i = 0; i < 400; i++) {
      x += SUN[0] * 0.5;
      y += SUN[1] * 0.5;
      if (y > HV + 40) return 1;
      if (solid(Math.floor(x), Math.floor(y))) return 0;
    }
    return 1;
  }

  function shade(n: [number, number], vis: number): number {
    const cos = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1]);
    return Math.min(1, AMBIENT + 0.95 * cos * vis);
  }

  /** The stored light: one value per column cell of two voxels. */
  function storeLight(mode: Normal): Float32Array {
    const cells = new Float32Array(WV / 2 + 32);
    for (let cx = 0; cx < cells.length; cx++) {
      let sum = 0;
      let weight = 0;
      for (let x = cx * 2 - 32; x < cx * 2 - 30; x++) {
        const h = top(x);
        // The tread: its top face, seen at sin(alpha) of its area.
        const nt = mode === 'face' ? faceNormal(0, 1) : gradientNormal(x, h);
        sum += shade(nt, sunVisible(x + 0.5, h + 1.01)) * Math.sin(ALPHA);
        weight += Math.sin(ALPHA);
        // The riser: the left faces above the previous column's top.
        for (let y = top(x - 1) + 1; y <= h; y++) {
          const nr = mode === 'face' ? faceNormal(-1, 0) : gradientNormal(x, y);
          sum += shade(nr, sunVisible(x - 0.01, y + 0.5)) * Math.cos(ALPHA);
          weight += Math.cos(ALPHA);
        }
      }
      cells[cx] = weight ? sum / weight : AMBIENT;
    }
    return cells;
  }

  interface Hit {
    x: number;
    y: number;
    px: number;
    py: number;
    nx: number;
    ny: number;
  }

  /** Walk a ray from (ox, oy) along D through the voxels (2D DDA). */
  function march(ox: number, oy: number): Hit | null {
    let x = Math.floor(ox);
    let y = Math.floor(oy);
    const stepX = 1;
    const stepY = -1;
    let tMaxX = (x + 1 - ox) / D[0];
    let tMaxY = (y - oy) / D[1];
    const tDeltaX = 1 / D[0];
    const tDeltaY = -1 / D[1];
    let nx = 0;
    let ny = 0;
    let t = 0;
    for (let i = 0; i < 1200; i++) {
      if (tMaxX < tMaxY) {
        t = tMaxX;
        tMaxX += tDeltaX;
        x += stepX;
        nx = -1;
        ny = 0;
      } else {
        t = tMaxY;
        tMaxY += tDeltaY;
        y += stepY;
        nx = 0;
        ny = 1;
      }
      if (x >= WV + 30 || y < -1) return null;
      if (solid(x, y)) {
        return { x, y, px: ox + D[0] * t, py: oy + D[1] * t, nx, ny };
      }
    }
    return null;
  }

  // Layout: the world on top, the row of pixels under it, then its history.
  const worldH = 400;
  const scale = canvas.width / WV; // 3.2 px per voxel
  const stripY = worldH + 10;
  const stripH = 36;
  const histY = stripY + stripH + 8;
  const rowH = (canvas.height - histY) / HISTORY;
  const pxW = canvas.width / N;

  let vpp = Number(sizeIn.value); // voxels per pixel
  let normalMode: Normal = 'face';
  let lightMode: Light = 'hit';
  let stored = storeLight(normalMode);
  const history: Float32Array[] = [];
  const prev = new Float32Array(N).fill(-1);
  const changes: number[] = [];
  let phase = 0;
  let visible = false;
  let raf = 0;
  let last = 0;

  function frame(): void {
    const jitter = jitterBox!.checked ? halton2((phase % PHASES) + 1) - 0.5 : 0;
    phase++;
    const values = new Float32Array(N);
    const hits: (Hit | null)[] = [];
    for (let i = 0; i < N; i++) {
      const s = (i - N / 2 + 0.5 + jitter) * vpp;
      const h = march(C[0] + P[0] * s, C[1] + P[1] * s);
      hits.push(h);
      if (!h) {
        values[i] = 1;
        continue;
      }
      if (lightMode === 'stored') {
        // Read the cells under the pixel's footprint and average them.
        const half = Math.max(0, Math.floor(vpp / 4));
        const cx = Math.floor((h.x + 32) / 2);
        let sum = 0;
        let n = 0;
        for (let k = cx - half; k <= cx + half; k++) {
          if (k >= 0 && k < stored.length) {
            sum += stored[k];
            n++;
          }
        }
        values[i] = n ? sum / n : AMBIENT;
      } else {
        const nrm =
          normalMode === 'face'
            ? faceNormal(h.nx, h.ny)
            : gradientNormal(h.x, h.y);
        values[i] = shade(
          nrm,
          sunVisible(h.px + h.nx * 0.02, h.py + h.ny * 0.02),
        );
      }
    }
    let changed = 0;
    if (prev[0] >= 0) {
      for (let i = 0; i < N; i++) {
        if (Math.abs(values[i] - prev[i]) > THRESHOLD) changed++;
      }
      changes.push(changed / N);
      if (changes.length > 32) changes.shift();
    }
    prev.set(values);
    history.push(values);
    if (history.length > HISTORY) history.shift();
    draw(hits, values, jitter);
    const mean = changes.length
      ? changes.reduce((a, b) => a + b, 0) / changes.length
      : 0;
    counter!.textContent = `${labels.vpp}: ${vpp.toFixed(1)} · ${labels.changed}: ${(mean * 100).toFixed(0)} %`;
  }

  function colour(v: number): string {
    return `rgb(${Math.round(land[0] * v)},${Math.round(land[1] * v)},${Math.round(land[2] * v)})`;
  }

  function draw(
    hits: (Hit | null)[],
    values: Float32Array,
    jitter: number,
  ): void {
    const ctx = c!;
    ctx.clearRect(0, 0, canvas!.width, canvas!.height);
    // The world.
    ctx.fillStyle = `rgb(${sky.join(',')})`;
    ctx.fillRect(0, 0, canvas!.width, worldH);
    ctx.fillStyle = `rgb(${rock.join(',')})`;
    for (let x = 0; x < WV; x++) {
      const h = top(x);
      const yPx = worldH - (h + 1) * scale;
      ctx.fillRect(x * scale, yPx, scale + 0.5, worldH - yPx);
    }
    // The sun's direction, as an arrow at the upper left.
    ctx.strokeStyle = `rgb(${sunCol.join(',')})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, 60);
    ctx.lineTo(60 - SUN[0] * 50, 60 - -SUN[1] * 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(60, 60, 9, 0, Math.PI * 2);
    ctx.fillStyle = `rgb(${sunCol.join(',')})`;
    ctx.fill();
    // The screen row and its rays.
    const s0 = (-N / 2 + jitter) * vpp;
    const s1 = (N / 2 + jitter) * vpp;
    ctx.strokeStyle = axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo((C[0] + P[0] * s0) * scale, worldH - (C[1] + P[1] * s0) * scale);
    ctx.lineTo((C[0] + P[0] * s1) * scale, worldH - (C[1] + P[1] * s1) * scale);
    ctx.stroke();
    ctx.strokeStyle = rayCol;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < N; i += 3) {
      const h = hits[i];
      if (!h) continue;
      const s = (i - N / 2 + 0.5 + jitter) * vpp;
      ctx.beginPath();
      ctx.moveTo((C[0] + P[0] * s) * scale, worldH - (C[1] + P[1] * s) * scale);
      ctx.lineTo(h.px * scale, worldH - h.py * scale);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Each hit, coloured by the light the pixel shows.
    for (let i = 0; i < N; i++) {
      const h = hits[i];
      if (!h) continue;
      ctx.fillStyle = colour(values[i]);
      ctx.beginPath();
      ctx.arc(h.px * scale, worldH - h.py * scale, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // The row of pixels as the screen shows it.
    for (let i = 0; i < N; i++) {
      ctx.fillStyle = colour(values[i]);
      ctx.fillRect(i * pxW, stripY, pxW + 0.5, stripH);
    }
    // Its history, newest at the top.
    for (let r = 0; r < history.length; r++) {
      const row = history[history.length - 1 - r];
      const y = histY + r * rowH;
      for (let i = 0; i < N; i++) {
        ctx.fillStyle = colour(row[i]);
        ctx.fillRect(i * pxW, y, pxW + 0.5, rowH + 0.5);
      }
    }
  }

  function tick(now: number): void {
    if (now - last > 90) {
      last = now;
      frame();
    }
    raf = requestAnimationFrame(tick);
  }

  function restart(): void {
    history.length = 0;
    changes.length = 0;
    prev.fill(-1);
    if (reduced) frame();
  }

  sizeIn.addEventListener('input', () => {
    vpp = Number(sizeIn.value);
    restart();
  });
  jitterBox.addEventListener('change', restart);
  for (const r of normals) {
    r.addEventListener('change', () => {
      if (r.checked) {
        normalMode = r.value as Normal;
        stored = storeLight(normalMode);
        restart();
      }
    });
  }
  for (const r of lights) {
    r.addEventListener('change', () => {
      if (r.checked) {
        lightMode = r.value as Light;
        restart();
      }
    });
  }
  // Under reduced motion the row advances one frame per click or key.
  if (reduced) {
    canvas.addEventListener('click', frame);
    canvas.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        frame();
      }
    });
    frame();
    return;
  }
  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(tick);
  }).observe(canvas);
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
}
