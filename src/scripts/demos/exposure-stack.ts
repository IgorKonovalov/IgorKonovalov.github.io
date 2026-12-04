/**
 * Two ways to keep an auto exposure from over-opening, over the same six
 * places. Left: the patch stack, one step at a time, as the 2026-12-04 engine
 * review tells it (each patch fixes a consequence of "the eye compensates in
 * full"). Right: one strength `k`, the eye opens k times the darkness.
 *
 * A sketch, not the engine's code: openings are in EV, places are in EV under
 * sunlit ground, and the tile grey is a plain log mapping. The step openings
 * are hand-set to follow the review's story, not simulated.
 */

export interface ExposureLabels {
  places: string[];
  steps: { title: string; text: string; fields: number }[];
  opens: string;
  blown: string;
  stepOf: string;
  strength: string;
  fieldsWord: string;
  locale: string;
}

// EV under sunlit ground: meadow, shade, forest floor, tunnel at noon, cave, lamp by a wall.
const SCENE = [0, -3, -5, -7, -10, -6];
// The lamp's own spot, in the lamp-by-a-wall place.
const LAMP_SPOT = 1;
const LAMP = 5;
// A display level at or over this reads as blown white.
const WHITE = 4.5;
const MAX_OPEN = 10;

/** How far the eye opens in each place after each step of the stack. */
const STACK: number[][] = [
  [0, 3, 5, 7, 10, 6], // full compensation
  [0, 3, 4, 4, 4, 4], // + sky anchor
  [0, 3, 5, 7, 10, 6], // + release by the sky in view
  [0, 3, 4, 7, 10, 6], // + sky over the floor, smoothed
  [0, 3, 4, 6, 6, 6], // + lift
  [0, 3, 4, 6, 6, 2], // + highlight protection
  [0, 3, 4, 6, 6, 4], // + pull bound
];

const grey = (display: number): string => {
  if (display >= WHITE) return 'rgb(255 255 255)';
  const v = Math.max(0.03, Math.min(1, 0.55 + display / 13));
  const c = Math.round(255 * v ** 1.1);
  return `rgb(${c} ${c} ${c})`;
};

const fmtEv = (n: number, locale: string): string =>
  (Math.round(n * 10) / 10 + 0).toLocaleString(locale, {
    maximumFractionDigits: 1,
  });

function renderTiles(
  host: HTMLElement,
  openings: number[],
  labels: ExposureLabels,
): void {
  host.replaceChildren();
  SCENE.forEach((scene, i) => {
    const open = openings[i];
    const display = scene + open;
    const tile = document.createElement('div');
    tile.className = 'xs-tile';
    const swatch = document.createElement('div');
    swatch.className = 'xs-swatch';
    swatch.style.background = grey(display);
    if (i === LAMP) {
      const spot = document.createElement('span');
      const spotDisplay = LAMP_SPOT + open;
      spot.className = 'xs-spot';
      spot.style.background = grey(spotDisplay);
      if (spotDisplay >= WHITE) {
        spot.classList.add('xs-blown');
        spot.title = labels.blown;
      }
      swatch.append(spot);
    }
    const name = document.createElement('p');
    name.className = 'xs-name';
    name.textContent = labels.places[i];
    const value = document.createElement('p');
    value.className = 'xs-open';
    value.textContent = labels.opens.replace('{n}', fmtEv(open, labels.locale));
    tile.append(swatch, name, value);
    host.append(tile);
  });
}

/** Wire one figure; returns a cleanup that removes the listeners. */
export function exposureStack(root: HTMLElement): () => void {
  const labels: ExposureLabels = JSON.parse(root.dataset.labels ?? '{}');
  const left = root.querySelector<HTMLElement>('[data-tiles="stack"]');
  const right = root.querySelector<HTMLElement>('[data-tiles="strength"]');
  const prev = root.querySelector<HTMLButtonElement>('[data-act="prev"]');
  const next = root.querySelector<HTMLButtonElement>('[data-act="next"]');
  const stepTitle = root.querySelector<HTMLElement>('[data-step-title]');
  const stepText = root.querySelector<HTMLElement>('[data-step-text]');
  const fields = root.querySelector<HTMLElement>('[data-fields]');
  const slider = root.querySelector<HTMLInputElement>('[data-act="k"]');
  const kOut = root.querySelector<HTMLElement>('[data-k]');
  if (
    !left ||
    !right ||
    !prev ||
    !next ||
    !stepTitle ||
    !stepText ||
    !fields ||
    !slider ||
    !kOut
  ) {
    throw new Error('exposure-stack: the figure is missing a part');
  }

  let step = 0;
  const showStep = () => {
    const s = labels.steps[step];
    renderTiles(left, STACK[step], labels);
    stepTitle.textContent = `${labels.stepOf.replace('{i}', String(step + 1)).replace('{n}', String(STACK.length))} · ${s.title}`;
    stepText.textContent = s.text;
    fields.textContent = `${s.fields} ${labels.fieldsWord}`;
    prev.disabled = step === 0;
    next.disabled = step === STACK.length - 1;
  };
  const showStrength = () => {
    const k = Number(slider.value) / 100;
    const openings = SCENE.map((scene) => Math.min(MAX_OPEN, -scene * k));
    renderTiles(right, openings, labels);
    kOut.textContent = labels.strength.replace(
      '{k}',
      k.toLocaleString(labels.locale, { minimumFractionDigits: 2 }),
    );
  };

  const onPrev = () => {
    step = Math.max(0, step - 1);
    showStep();
  };
  const onNext = () => {
    step = Math.min(STACK.length - 1, step + 1);
    showStep();
  };
  prev.addEventListener('click', onPrev);
  next.addEventListener('click', onNext);
  slider.addEventListener('input', showStrength);
  showStep();
  showStrength();

  return () => {
    prev.removeEventListener('click', onPrev);
    next.removeEventListener('click', onNext);
    slider.removeEventListener('input', showStrength);
  };
}
