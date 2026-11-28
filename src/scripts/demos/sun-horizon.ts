// A day over the hills in a 2D slice. A time slider moves the sun; every
// surface voxel is lit either by exact rays through the voxels or by the
// column map's horizon, the way the engine lights faces far from the camera.
// Pointing at a face shows the horizon's reads; clicking or dragging digs.
import {
  BASE,
  CAVE_AIR,
  H,
  SECTION,
  SKY_SHARE,
  W,
  carve,
  columnTops,
  covered,
  exactVis,
  faceNormal,
  generate,
  horizonVis,
  skyAt,
  sunDir,
  type Grid,
} from './outdoor-slice';

interface Labels {
  clock: string;
  differ: string;
  night: string;
}

type Mode = 'exact' | 'horizon' | 'diff';

export function sunHorizon(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const c = canvas?.getContext('2d');
  const slider = root.querySelector<HTMLInputElement>('[data-act="time"]');
  const play = root.querySelector<HTMLButtonElement>('[data-act="play"]');
  const reset = root.querySelector<HTMLButtonElement>('[data-act="reset"]');
  const colsBox = root.querySelector<HTMLInputElement>('[data-act="cols"]');
  const counter = root.querySelector<HTMLElement>('.sh-counter');
  const modes = root.querySelectorAll<HTMLInputElement>('input[name]');
  if (!canvas || !c || !slider || !play || !reset || !counter) {
    console.error('sun-horizon: the figure is missing a part', root);
    return;
  }
  const labels = JSON.parse(root.dataset.labels ?? '{}') as Labels;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const px = canvas.width / W;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const oc = off.getContext('2d')!;
  const img = oc.createImageData(W, H);
  let seed = 1;
  let grid: Grid = generate(seed);
  let tops = columnTops(grid);
  let hour = Number(slider.value);
  let mode: Mode = 'horizon';
  let pointer: { x: number; y: number } | null = null;
  let digging = false;
  let playing = !reduced;
  let visible = false;
  let raf = 0;
  let last = 0;

  /** Shade every voxel into the offscreen image; returns the share that differs. */
  function shade(): number {
    const sun = sunDir(hour);
    const d = img.data;
    let faces = 0;
    let differ = 0;
    // Each column carries its last face's light a few voxels down, so the lit
    // skin reads at this size; deeper rock shows as a plain section.
    const skin = new Float32Array(W);
    const depth = new Uint8Array(W).fill(99);
    for (let y = 0; y < H; y++) {
      const sky = skyAt(hour, y / H);
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const m = grid[i];
        let col = sky;
        if (!m && covered(grid, x, y)) col = CAVE_AIR;
        if (!m) depth[x] = 99;
        // Air under its column's top: the map counts it as covered.
        if (!m && colsBox?.checked && y > tops[x >> 1]) {
          col = col.map((v) => v + (255 - v) * 0.28) as typeof col;
        }
        if (m) {
          const n = faceNormal(grid, x, y);
          // Buried voxels get a little light so the rock stays readable; faces
          // get the sky's share (the engine stores it per brick) plus the sun.
          let light = depth[x] < 3 ? skin[x] * 0.85 : SECTION;
          depth[x]++;
          let marked = false;
          if (n[0] || n[1]) {
            light = SKY_SHARE;
            const ndl = sun.up ? Math.max(0, n[0] * sun.x + n[1] * sun.z) : 0;
            if (ndl > 0) {
              const ex = exactVis(grid, x, y, hour);
              const hz = horizonVis(tops, x, y, n, hour).vis;
              faces++;
              const off = Math.abs(ex - hz) > 0.5;
              if (off) differ++;
              light += 0.7 * (mode === 'exact' ? ex : hz) * ndl;
              if (mode === 'diff' && off) {
                // Orange: the sun reaches it but the horizon says shadow; blue: the reverse.
                col = ex > hz ? [235, 104, 52] : [42, 120, 214];
                marked = true;
              }
            }
            skin[x] = light;
            depth[x] = 0;
          }
          if (!marked) {
            const day = sun.up ? 1 : 0.4;
            col = BASE[m].map((b) => b * light * day) as typeof col;
          }
        }
        d[i * 4] = col[0];
        d[i * 4 + 1] = col[1];
        d[i * 4 + 2] = col[2];
        d[i * 4 + 3] = 255;
      }
    }
    oc.putImageData(img, 0, 0);
    return faces ? differ / faces : 0;
  }

  function draw() {
    const share = shade();
    c!.imageSmoothingEnabled = false;
    c!.drawImage(off, 0, 0, canvas!.width, canvas!.height);
    if (colsBox?.checked) drawColumns();
    const sun = sunDir(hour);
    const probing = pointer && mode !== 'exact' && sun.up;
    if (sun.up) {
      // The sun is infinitely far, so it has no one place on the slice; draw
      // it on its true angle from the middle of the sky, and keep it there.
      const r = canvas!.height * 0.5;
      sunDisc(canvas!.width / 2 + sun.x * r, canvas!.height * 0.55 - sun.z * r);
    }
    if (probing) probe(pointer!.x, pointer!.y);
    const hh = Math.floor(hour);
    const mm = String(Math.round((hour - hh) * 60) % 60).padStart(2, '0');
    counter!.textContent = sun.up
      ? `${labels.clock} ${hh}:${mm} · ${labels.differ}: ${(share * 100).toFixed(1)} %`
      : `${labels.clock} ${hh}:${mm} · ${labels.night}`;
  }

  /** The column map itself: a stepped line along each 2-voxel column's top. */
  function drawColumns() {
    const cw = 2 * px;
    c!.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    c!.lineWidth = 1.5;
    c!.beginPath();
    for (let k = 0; k < tops.length; k++) {
      const y = Math.min(tops[k], H) * px;
      if (k === 0) c!.moveTo(0, y);
      else c!.lineTo(k * cw, y);
      c!.lineTo((k + 1) * cw, y);
    }
    c!.stroke();
  }

  function sunDisc(x: number, y: number) {
    c!.fillStyle = '#fff6d8';
    c!.beginPath();
    c!.arc(x, y, 14, 0, Math.PI * 2);
    c!.fill();
  }

  /** Draw the horizon's reads for the surface voxel nearest the pointer's column. */
  function probe(fx: number, fy: number) {
    const x = Math.min(W - 1, Math.max(0, Math.floor(fx)));
    let y = Math.min(H - 1, Math.max(0, Math.floor(fy)));
    while (y < H && !grid[y * W + x]) y++;
    if (y >= H) return;
    const n = faceNormal(grid, x, y);
    if (!n[0] && !n[1]) return;
    const p = horizonVis(tops, x, y, n, hour);
    const sun = sunDir(hour);
    // The check starts 2.5 voxels off the face, as the engine's does.
    const qx = x + 0.5 + n[0] * 2.5;
    const qz = H - 1 - y + 0.5 + n[1] * 2.5;
    const sx = qx * px;
    const sy = (H - qz) * px;
    const far = W * 2 * px;
    // The angle to beat: the direction toward the sun.
    c!.setLineDash([8, 6]);
    c!.strokeStyle = '#ffd34d';
    c!.lineWidth = 2.5;
    c!.beginPath();
    c!.moveTo(sx, sy);
    c!.lineTo(sx + sun.x * far, sy - sun.z * far);
    c!.stroke();
    c!.setLineDash([]);
    c!.strokeStyle = '#ffffff';
    c!.fillStyle = '#ffffff';
    if (!p.reads.length && p.vis === 0) {
      // Under its own column's top (a crown or a roof): shadow without reading further.
      const own = tops[Math.floor(qx / 2)];
      if (own !== undefined && own < H) {
        c!.lineWidth = 2;
        c!.beginPath();
        c!.moveTo(sx, sy);
        c!.lineTo(sx, own * px);
        c!.stroke();
      }
    }
    // The tops the check read, and the steepest of them: the horizon.
    let best: { x: number; z: number } | null = null;
    let bestS = -Infinity;
    for (const r of p.reads) {
      const d = Math.abs(r.x - qx);
      const s = d > 0 ? (r.z - qz) / d : -Infinity;
      if (s > bestS) {
        bestS = s;
        best = r;
      }
      c!.beginPath();
      c!.arc(r.x * px, (H - r.z) * px, 3.5, 0, Math.PI * 2);
      c!.fill();
    }
    if (best) {
      const dx = best.x * px - sx;
      const dy = (H - best.z) * px - sy;
      const k = far / Math.hypot(dx, dy);
      c!.lineWidth = 2;
      c!.beginPath();
      c!.moveTo(sx, sy);
      c!.lineTo(sx + dx * k, sy + dy * k);
      c!.stroke();
    }
    c!.strokeStyle = p.vis > 0.5 ? '#eda100' : '#184f95';
    c!.lineWidth = 3;
    c!.strokeRect(sx - px * 1.5, sy - px * 1.5, px * 3, px * 3);
  }

  function toVoxel(e: PointerEvent) {
    const r = canvas!.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H,
    };
  }

  function dig(p: { x: number; y: number }) {
    carve(grid, Math.round(p.x), Math.round(p.y), 4);
    tops = columnTops(grid);
  }

  function tick(now: number) {
    if (playing && now - last > 50) {
      last = now;
      hour += 0.05;
      if (hour > 19) hour = 5;
      slider!.value = String(hour);
      draw();
    }
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(raf);
    if (visible && playing) raf = requestAnimationFrame(tick);
    play!.textContent = playing ? '❚❚' : '▶';
    play!.setAttribute('aria-pressed', String(playing));
  }

  canvas.addEventListener('pointermove', (e) => {
    pointer = toVoxel(e);
    if (digging) dig(pointer);
    if (!playing || digging) draw();
  });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
    digging = false;
    draw();
  });
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    digging = true;
    pointer = toVoxel(e);
    dig(pointer);
    draw();
  });
  canvas.addEventListener('pointerup', () => (digging = false));
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') hour = Math.max(5, hour - 0.25);
    else if (e.key === 'ArrowRight') hour = Math.min(19, hour + 0.25);
    else return;
    e.preventDefault();
    slider.value = String(hour);
    draw();
  });
  slider.addEventListener('input', () => {
    hour = Number(slider.value);
    playing = false;
    sync();
    draw();
  });
  play.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  reset.addEventListener('click', () => {
    seed++;
    grid = generate(seed);
    tops = columnTops(grid);
    draw();
  });
  colsBox?.addEventListener('change', draw);
  for (const r of modes) {
    r.addEventListener('change', () => {
      mode = r.value as Mode;
      draw();
    });
  }

  new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    sync();
  }).observe(root);
  window.addEventListener('pagehide', () => cancelAnimationFrame(raf));
  draw();
}
