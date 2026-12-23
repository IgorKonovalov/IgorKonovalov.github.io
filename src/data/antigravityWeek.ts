/**
 * Measured numbers behind the post "First week on Antigravity" (2026-12-23).
 *
 * Sources:
 * - Doc size & plan verbosity: ~/Work/voxel-engine git history read with the
 *   whitespace-word counting method of src/data/pileUp.ts across three periods:
 *   Oct 16–Dec 4 (Claude pre-caps, 106 closed plans, 61 logs, 108 ADRs),
 *   Dec 4–Dec 17 (Claude post-caps, 25 closed plans, 23 logs, 12 ADRs), and
 *   Dec 17–Dec 23 (Antigravity week 1: 26 plans drafted & closed on Agy,
 *   26 logs, 15 ADRs; 33 total closed plans including 7 drafted pre-Dec 17).
 * - GPU frame times: ~/Work/voxel-engine/docs/reviews/2026-12-15-performance.md
 *   (v0.97, commit 5216b71c), docs/nfr/02-frame-budget.md (v0.98 lossless cuts,
 *   commit 6ad8000c), and docs/nfr.md (v0.99/v0.100 feature-loaded: Plan 0159
 *   grown forest d5c6971b, Plan 0185 ruins lake + water + flora 980dc187,
 *   Plan 0172 cave 0 entities). Dev box: RTX 3080 Laptop 8 GB, 1920x1080 Floor.
 * - Weekly soak runs: ~/Work/svet-soak-logs/summary.txt (2026-12-06 4efd63bb,
 *   2026-12-13 2a9c6c4c, 2026-12-16 9bf69819, 2026-12-20 02ce173b).
 */

export const DOC_SIZE_ROWS_EN = [
  { label: 'Plan', values: [8295, 6768, 1692] },
  { label: 'Benchmark log', values: [7770, 7168, 1206] },
  { label: 'ADR', values: [1545, 1304, 923] },
];

export const DOC_SIZE_ROWS_RU = [
  { label: 'План', values: [8295, 6768, 1692] },
  { label: 'Лог замеров', values: [7770, 7168, 1206] },
  { label: 'ADR', values: [1545, 1304, 923] },
];

export const GPU_FRAME_ROWS_EN = [
  { label: 'Forest', values: [9.46, 7.12, 6.35] },
  { label: 'Ruins lake (+water, shafts, flora)', values: [9.11, 5.43, 9.67] },
  { label: 'Cave', values: [3.18, 2.88, 2.67] },
];

export const GPU_FRAME_ROWS_RU = [
  { label: 'Лес', values: [9.46, 7.12, 6.35] },
  { label: 'Озеро в руинах (+вода, лучи, флора)', values: [9.11, 5.43, 9.67] },
  { label: 'Пещера', values: [3.18, 2.88, 2.67] },
];

export const SOAK_ROWS_EN = [
  { label: '6 Dec (Claude)', values: [141, 7, 0] },
  { label: '13 Dec (Claude)', values: [167, 18, 0] },
  { label: '16 Dec (Claude)', values: [150, 10, 3] },
  { label: '20 Dec (Antigravity)', values: [171, 3, 0] },
];

export const SOAK_ROWS_RU = [
  { label: '6 дек (Claude)', values: [141, 7, 0] },
  { label: '13 дек (Claude)', values: [167, 18, 0] },
  { label: '16 дек (Claude)', values: [150, 10, 3] },
  { label: '20 дек (Antigravity)', values: [171, 3, 0] },
];
