// Why the outdoor light wobbled, in two small screens over the same far
// slope. Left: each pixel shoots one random ray toward the sun disc and
// averages it with its own history, which restarts whenever the pixel lands
// on another voxel (a camera move, or the upscaler's sub-pixel jitter).
// Right: each voxel face keeps one value in the world, read by every pixel
// that lands on it, which is what the engine's calm light does.
import {
  BASE,
  CAVE_AIR,
  H,
  SECTION,
  SUN_RADIUS,
  W,
  columnTops,
  covered,
  faceNormal,
  generate,
  horizonVis,
  rayOpen,
  skyAt,
  sunDir,
  type Grid,
} from './outdoor-slice';

const SW = 160; // screen pixels per panel
const SH = 72;
const VOXEL_PX = 1.6; // a far voxel covers 1.6 pixels
const HOUR = 15.5;
const HISTORY = 32;
const GAP = 16;
const SKY_RAYS = 24;

interface Labels {
  left: string;
  right: string;
  flicker: string;
}

/** Halton(2,3): the sub-pixel jitter sequence an upscaler cycles through. */
function halton(i: number, b: number): number {
  let f = 1;
  let r = 0;
  for (let k = i; k > 0; k = Math.floor(k / b)) {
    f /= b;
    r += f * (k % b);
  }
  return r;
}

export function calmLight(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const c = canvas?.getContext('2d');
  const moveBox = root.querySelector<HTMLInputElement>('[data-act="move"]');
  const jitterBox = root.querySelector<HTMLInputElement>('[data-act="jitter"]');
  const reset = root.querySelector<HTMLButtonElement>('[data-act="reset"]');
  const counter = root.querySelector<HTMLElement>('.cl-counter');
  if (!canvas || !c || !moveBox || !jitterBox || !reset || !counter) {
    console.error('calm-light: the figure is missing a part', root);
    return;
  }
  const labels = JSON.parse(root.dataset.labels ?? '{}') as Labels;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) moveBox.checked = false;
  const scale = (canvas.width - GAP) / 2 / SW;
  const off = document.createElement('canvas');
  off.width = SW * 2;
  off.height = SH;
  const oc = off.getContext('2d')!;
  const img = oc.createImageData(SW * 2, SH);
  const n = SW * SH;
  const acc = new Float32Array(n);
  const accSky = new Float32Array(n);
  const cnt = new Uint8Array(n);
  const lastVox = new Int32Array(n).fill(-1);
  const prevL = new Float32Array(n * 2);
  const sun = sunDir(HOUR);
  const a0 = (Math.PI * (HOUR - 6)) / 12;
  let seed = 3;
  let grid: Grid;
  let fixed: Float32Array;
  let fixedSky: Float32Array;
  let camX = 0;
  let frame = 0;
  let visible = false;
  let raf = 0;
  let meanL = 0;
  let meanR = 0;

  function build() {
    grid = generate(seed);
    const tops = columnTops(grid);
    fixed = new Float32Array(W * H);
    fixedSky = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (!grid[y * W + x]) continue;
        const nn = faceNormal(grid, x, y);
        if (!nn[0] && !nn[1]) continue;
        fixed[y * W + x] = horizonVis(tops, x, y, nn, HOUR).vis;
        // The sky a face sees, averaged once over many rays and kept.
        let open = 0;
        for (let k = 0; k < SKY_RAYS; k++)
          open += skyRay(x, y, nn, (k + 0.5) / SKY_RAYS);
        fixedSky[y * W + x] = open / SKY_RAYS;
      }
    }
    lastVox.fill(-1);
  }

  /** One ray into the sky over a face, at a fraction t across its half circle. */
  function skyRay(x: number, y: number, nn: number[], t: number): number {
    const a = Math.atan2(nn[1], nn[0]) + (t * 2 - 1) * 1.45;
    if (Math.sin(a) < 0) return 0; // below the horizon: ground, not sky
    return rayOpen(
      grid,
      x + 0.5 + nn[0] * 0.6,
      H - 1 - y + 0.5 + nn[1] * 0.6,
      Math.cos(a),
      Math.sin(a),
    );
  }

  function step(now: number) {
    const viewW = SW / VOXEL_PX;
    const viewH = SH / VOXEL_PX;
    if (moveBox!.checked) {
      camX = ((W - viewW) / 2) * (1 + Math.sin(now / 9000));
    }
    const camY = H - viewH - 46;
    const jit = jitterBox!.checked;
    const jx = jit ? halton((frame % 8) + 1, 2) - 0.5 : 0;
    const jy = jit ? halton((frame % 8) + 1, 3) - 0.5 : 0;
    frame++;
    const d = img.data;
    let flickL = 0;
    let flickR = 0;
    let lit = 0;
    for (let j = 0; j < SH; j++) {
      const sky = skyAt(HOUR, j / SH);
      for (let i = 0; i < SW; i++) {
        const p = j * SW + i;
        const vx = Math.floor(camX + (i + 0.5 + jx) / VOXEL_PX);
        const vy = Math.floor(camY + (j + 0.5 + jy) / VOXEL_PX);
        const v = vy * W + vx;
        const m = vx >= 0 && vx < W && vy >= 0 && vy < H ? grid[v] : 0;
        let left = -1;
        let right = -1;
        const nn = m ? faceNormal(grid, vx, vy) : [0, 0];
        const ndl = Math.max(0, nn[0] * sun.x + nn[1] * sun.z);
        const face = m && (nn[0] || nn[1]);
        if (face) {
          // One random ray at a widened sun disc and one into the sky: 0 or 1 each.
          let sunS = 0;
          if (ndl > 0) {
            const b = a0 + (Math.random() * 2 - 1) * SUN_RADIUS * 4;
            sunS = rayOpen(
              grid,
              vx + 0.5 + nn[0] * 0.6,
              H - 1 - vy + 0.5 + nn[1] * 0.6,
              Math.cos(b),
              Math.sin(b),
            );
          }
          const skyS = skyRay(vx, vy, nn, Math.random());
          if (lastVox[p] === v) cnt[p] = Math.min(HISTORY, cnt[p] + 1);
          else cnt[p] = 1; // history rejected: start again from one sample
          acc[p] += (sunS - acc[p]) / cnt[p];
          accSky[p] += (skyS - accSky[p]) / cnt[p];
          left = 0.15 + 0.6 * accSky[p] + 0.7 * acc[p] * ndl;
          right = 0.15 + 0.6 * fixedSky[v] + 0.7 * fixed[v] * ndl;
          if (lastVox[p] === v) {
            lit++;
            if (Math.abs(left - prevL[p * 2]) * 255 > 4) flickL++;
            if (Math.abs(right - prevL[p * 2 + 1]) * 255 > 4) flickR++;
          }
          prevL[p * 2] = left;
          prevL[p * 2 + 1] = right;
        } else if (m) {
          left = right = SECTION;
        }
        lastVox[p] = m ? v : -1;
        for (const [side, l] of [
          [0, left],
          [1, right],
        ] as const) {
          const o = (j * SW * 2 + side * SW + i) * 4;
          const air =
            !m && vx >= 0 && vx < W && vy >= 0 && covered(grid, vx, vy);
          const col =
            l >= 0
              ? BASE[m].map((x) => Math.min(255, x * l))
              : air
                ? CAVE_AIR
                : sky;
          d[o] = col[0];
          d[o + 1] = col[1];
          d[o + 2] = col[2];
          d[o + 3] = 255;
        }
      }
    }
    oc.putImageData(img, 0, 0);
    const pw = SW * scale;
    c!.imageSmoothingEnabled = false;
    // The gap between the screens stays transparent, so the page shows through.
    c!.clearRect(0, 0, canvas!.width, canvas!.height);
    c!.drawImage(off, 0, 0, SW, SH, 0, 0, pw, SH * scale);
    c!.drawImage(off, SW, 0, SW, SH, pw + GAP, 0, pw, SH * scale);
    // A slow mean, so the numbers can be read while they move.
    const k = 0.05;
    meanL += ((lit ? flickL / lit : 0) - meanL) * k;
    meanR += ((lit ? flickR / lit : 0) - meanR) * k;
    counter!.textContent = `${labels.flicker} — ${labels.left}: ${(meanL * 100).toFixed(1)} % · ${labels.right}: ${(meanR * 100).toFixed(1)} %`;
  }

  function tick(now: number) {
    step(now);
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(tick);
  }

  reset.addEventListener('click', () => {
    seed++;
    build();
  });
  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    sync();
  }).observe(root);
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
  build();
  step(0);
}
