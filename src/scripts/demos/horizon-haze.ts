// A view to a kilometre in a 2D slice: ridges at growing distances, drawn
// back to front. Before the far field the world ended 154 m from the camera
// and the sky filled the rest; now coarse levels carry the land to a
// kilometre. The aerial perspective fades each ridge toward the haze colour
// by exp(-beta * distance), and the haze itself fades as the sun climbs,
// as the engine's does (Plan 0035): full at the horizon, nearly gone at 30°.
import { noise } from './voxel-noise';

/** Ridge distances in metres, far to near. */
const RIDGES = [1000, 820, 650, 500, 380, 280, 200, 154, 110, 75, 50, 32];
const NEAR_END = 154; // where the world ended before the far field
const FOCAL = 900; // pixels per radian, roughly a 60° view on 1024 px

interface Labels {
  end: string;
  far: string;
  detail: string;
  km: string;
  m: string;
}

type Haze = 'off' | 'light' | 'heavy';

export function horizonHaze(root: HTMLElement): void {
  const canvas = root.querySelector('canvas');
  const c = canvas?.getContext('2d');
  const farBox = root.querySelector<HTMLInputElement>('[data-act="far"]');
  const sunIn = root.querySelector<HTMLInputElement>('[data-act="sun"]');
  const hazes = root.querySelectorAll<HTMLInputElement>(
    'input[name^="hh-haze"]',
  );
  if (!canvas || !c || !farBox || !sunIn) {
    console.error('horizon-haze: the figure is missing a part', root);
    return;
  }
  const labels = JSON.parse(root.dataset.labels ?? '{}') as Labels;
  const W = canvas.width;
  const H = canvas.height;
  const horizon = H * 0.5;
  let haze: Haze = 'light';

  const mix = (a: number[], b: number[], t: number) =>
    a.map((v, i) => v + (b[i] - v) * t);
  const rgb = (v: number[]) =>
    `rgb(${v.map((x) => Math.round(Math.max(0, Math.min(255, x)))).join(',')})`;

  /** The sky's colours and the haze's colour for a sun elevation in degrees. */
  function palette(elev: number) {
    const low = Math.exp(-((Math.sin((elev * Math.PI) / 180) / 0.35) ** 2));
    const zenith = mix([74, 122, 196], [96, 84, 128], low * 0.5);
    const horizonCol = mix([190, 212, 236], [238, 170, 110], low);
    const hazeCol = mix([200, 214, 230], [236, 184, 130], low);
    return { zenith, horizonCol, hazeCol };
  }

  function draw(): void {
    const ctx = c!;
    const elev = Number(sunIn!.value);
    const { zenith, horizonCol, hazeCol } = palette(elev);
    // The haze's strength fades with the sun's height, as the engine's does:
    // 1 at the horizon, 0.40 at 20°, 0.016 at 30°.
    const sunZ = Math.sin((elev * Math.PI) / 180);
    const weight = Math.exp(-((sunZ / 0.35) ** 4));
    const betaBase =
      haze === 'off' ? 0 : haze === 'light' ? 3.9 / 3000 : 3.9 / 900;
    const beta = betaBase * Math.max(weight, 0.02);

    // Sky.
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, rgb(zenith));
    g.addColorStop(1, rgb(horizonCol));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // The sun's disc.
    const sunY = horizon - Math.tan((elev * Math.PI) / 180) * FOCAL * 0.6;
    if (sunY > -40) {
      ctx.fillStyle = rgb(mix([255, 244, 220], [255, 190, 120], weight));
      ctx.beginPath();
      ctx.arc(W * 0.78, sunY, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ridges, far to near. Heights are set on screen so that the far
    // ridges stand over the near ones, as a view across rising land does.
    ctx.font = '13px var(--font-mono, monospace)';
    ctx.textBaseline = 'bottom';
    const span = Math.log(RIDGES[0] / RIDGES[RIDGES.length - 1]);
    const labelAt: Record<number, number> = {
      1000: 40,
      500: 150,
      154: 260,
      50: 370,
    };
    for (let k = 0; k < RIDGES.length; k++) {
      const d = RIDGES[k];
      if (!farBox!.checked && d > NEAR_END) continue;
      const t = Math.log(d / RIDGES[RIDGES.length - 1]) / span;
      const base = 18 + 96 * t; // pixels above the horizon
      const amp = 14 + 10 * t;
      const grass = mix([96, 132, 64], [128, 118, 84], Math.min(1, d / 1000));
      const T = Math.exp(-beta * d);
      const col = mix(hazeCol, grass, T);
      const top = (x: number) =>
        horizon -
        base -
        amp *
          (noise(x + k * 977, k * 31, 140 + 60 * t) * 1.4 +
            noise(x + k * 313, k * 7, 30 + 20 * t) * 0.5 -
            0.9);
      ctx.fillStyle = rgb(col);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, top(x));
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();
      // A distance label just above the ridge, each at its own column.
      const lx = labelAt[d];
      if (lx !== undefined) {
        const text = d === 1000 ? `1 ${labels.km}` : `${d} ${labels.m}`;
        const tw = ctx.measureText(text).width;
        let y = top(W - lx);
        for (let x = W - lx - tw; x <= W - lx; x += 4) y = Math.min(y, top(x));
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillText(text, W - lx - tw, y - 4);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(farBox!.checked ? labels.far : labels.end, 16, 24);
    ctx.fillText(labels.detail, 16, H - 10);
  }

  farBox.addEventListener('change', draw);
  sunIn.addEventListener('input', draw);
  for (const r of hazes) {
    r.addEventListener('change', () => {
      if (r.checked) {
        haze = r.value as Haze;
        draw();
      }
    });
  }
  draw();
}
