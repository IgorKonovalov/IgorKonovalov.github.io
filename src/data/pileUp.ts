/**
 * Numbers behind the post "Nobody reads 79,000 words a day" (2026-12-04),
 * all from the voxel engine repository (~/Work/voxel-engine), main at
 * 521c19a7 (2026-12-04 08:46) unless a block says otherwise.
 *
 * Daily snapshots are the last first-parent commit on main per calendar day,
 * read with `git ls-tree -r` + `git cat-file --batch`. Words are whitespace
 * tokens in docs/**\/*.md. Code lines use scripts/loc.mjs's method (non-blank,
 * non-comment, tests split out); the 12-04 numbers match `node scripts/loc.mjs`.
 */

/** Snapshot days used by the line charts (days with a commit on main). */
export const DAYS = [
  '2026-10-16',
  '2026-10-20',
  '2026-10-22',
  '2026-10-27',
  '2026-10-29',
  '2026-10-31',
  '2026-11-03',
  '2026-11-05',
  '2026-11-09',
  '2026-11-10',
  '2026-11-12',
  '2026-11-14',
  '2026-11-16',
  '2026-11-17',
  '2026-11-19',
  '2026-11-20',
  '2026-11-22',
  '2026-11-24',
  '2026-11-25',
  '2026-11-26',
  '2026-11-27',
  '2026-11-28',
  '2026-11-30',
  '2026-12-01',
  '2026-12-02',
  '2026-12-03',
  '2026-12-04',
];

/** All of docs/, thousands of words, per DAYS. */
export const DOCS_KWORDS = [
  85, 221, 415, 438, 501, 535, 608, 729, 788, 837, 960, 1016, 1148, 1250, 1420,
  1473, 1521, 1660, 1722, 1926, 2095, 2161, 2170, 2275, 2381, 2490, 2527,
];

/** docs/plans/README.md ("the one-minute view"), words, per DAYS. Cut on 12-04. */
export const PLANS_INDEX_WORDS = [
  612, 797, 1438, 1470, 1678, 1760, 1801, 1864, 1856, 2595, 3085, 3141, 4357,
  4984, 5840, 6377, 6594, 7198, 7444, 8437, 9080, 9620, 9632, 10311, 10649,
  11744, 1444,
];

/** `^## (Amended|Re-read)` sections across all plan files, per DAYS. */
export const AMEND_SECTIONS = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 23, 23, 23, 24, 29, 65, 92, 107,
  107, 112, 112, 118, 121,
];

/**
 * Fly-through (testbed) command-line flags, distinct `"--flag"` literals in
 * apps/flythrough/src, per DAYS.
 */
export const FLAGS = [
  14, 27, 59, 65, 73, 76, 79, 89, 105, 105, 123, 129, 143, 159, 176, 180, 184,
  199, 205, 211, 218, 219, 219, 233, 239, 242, 247,
];

/**
 * Per week (weeks start Friday 10-16): plans closed (first-parent commit that
 * adds docs/plans/done/NNNN-*.md) and net docs words added per closed plan.
 * Week 8 is one day (12-04) and is left out.
 */
export const WEEKS = [
  { label: '16–22 Oct', labelRu: '16–22 окт', closed: 34, kWordsPerPlan: 12 },
  { label: '23–29 Oct', labelRu: '23–29 окт', closed: 5, kWordsPerPlan: 17 },
  {
    label: '30 Oct–5 Nov',
    labelRu: '30 окт–5 ноя',
    closed: 10,
    kWordsPerPlan: 23,
  },
  { label: '6–12 Nov', labelRu: '6–12 ноя', closed: 7, kWordsPerPlan: 33 },
  { label: '13–19 Nov', labelRu: '13–19 ноя', closed: 19, kWordsPerPlan: 24 },
  { label: '20–26 Nov', labelRu: '20–26 ноя', closed: 12, kWordsPerPlan: 42 },
  {
    label: '27 Nov–3 Dec',
    labelRu: '27 ноя–3 дек',
    closed: 16,
    kWordsPerPlan: 35,
  },
];

/**
 * Process rules: CLAUDE.md + the architect, dev and orchestrate skills with
 * their references, words. Main repo history until 11-16, then the separate
 * .claude repository; 12-04 is commit 34cf472 (the anti-growth rules).
 */
export const RULES_DAYS = [
  '2026-10-16',
  '2026-10-22',
  '2026-10-30',
  '2026-11-03',
  '2026-11-10',
  '2026-11-15',
  '2026-11-19',
  '2026-11-26',
  '2026-12-01',
  '2026-12-02',
  '2026-12-04',
];
export const RULES_WORDS = [
  8095, 10372, 11346, 12289, 13048, 13543, 14175, 15023, 15262, 16238, 17223,
];

/**
 * Words an agent reads before it starts. Before: main 56022a4a with .claude at
 * 4293f8e; after: main 521c19a7 with .claude at 34cf472. The dev agent's ADRs
 * are the nine in Plan 0033's Related-ADRs header (23,939 words, unchanged).
 */
export const READING = {
  architect: {
    before: {
      rules: 2567 + 1918 + 3082,
      roadmap: 16395,
      backlog: 12095,
      plansIndex: 11719,
      nfr: 4962,
    },
    after: {
      rules: 2635 + 753 + 3533,
      roadmap: 15673,
      backlog: 12651,
      plansIndex: 1444,
      nfr: 4962,
    },
  },
  dev0033: {
    before: { rules: 2567 + 1918 + 2152 + 2133, plan: 29090, adrs: 23939 },
    after: { rules: 2635 + 753 + 2152 + 2133, plan: 29150, adrs: 23939 },
  },
};

/**
 * Plan 0124 on branch plan-0124, one row per commit that touched the plan file,
 * plus the code commits between them. `plan`, `log`, `amend` are the file's
 * lines in its body, its implementation log and its Amended sections; `code`
 * is the running total of .rs/.wgsl lines the plan's commits added (tests
 * included; the 06:01 test commit is folded into the Phase 4 commit).
 */
export const PLAN_0124 = [
  {
    at: '2 Dec 19:27',
    who: 'architect',
    what: 'drafted',
    plan: 430,
    log: 20,
    amend: 0,
    code: 0,
  },
  {
    at: '2 Dec 19:57',
    who: 'owner',
    what: 'approved',
    plan: 431,
    log: 20,
    amend: 0,
    code: 0,
  },
  {
    at: '3 Dec 00:06',
    who: 'orchestrator',
    what: 'amendment routed from another plan',
    plan: 432,
    log: 20,
    amend: 10,
    code: 0,
  },
  {
    at: '4 Dec 01:17',
    who: 'dev',
    what: 'Phase 1: what a giant tree costs, by part',
    plan: 431,
    log: 42,
    amend: 10,
    code: 518,
  },
  {
    at: '4 Dec 01:47',
    who: 'dev',
    what: 'Phase 2: the baseline reading at six poses',
    plan: 431,
    log: 59,
    amend: 10,
    code: 1015,
  },
  {
    at: '4 Dec 01:52',
    who: 'architect',
    what: 'amendment after Phase 2’s readings',
    plan: 433,
    log: 59,
    amend: 156,
    code: 1015,
  },
  {
    at: '4 Dec 03:20',
    who: 'dev',
    what: 'Phase 3: the sky variants and the graded horizon',
    plan: 433,
    log: 84,
    amend: 156,
    code: 2284,
  },
  {
    at: '4 Dec 03:27',
    who: 'architect',
    what: 'amendment after Phase 3’s lines',
    plan: 434,
    log: 84,
    amend: 242,
    code: 2284,
  },
  {
    at: '4 Dec 06:01',
    who: 'dev',
    what: 'Phase 4: near light loads first',
    plan: 434,
    log: 99,
    amend: 242,
    code: 3253,
  },
  {
    at: '4 Dec 06:07',
    who: 'architect',
    what: 'amendment after Phase 4’s footprint reading',
    plan: 434,
    log: 99,
    amend: 354,
    code: 3253,
  },
  {
    at: '4 Dec 06:17',
    who: 'dev',
    what: 're-read: the light-arrival bar missed',
    plan: 434,
    log: 105,
    amend: 354,
    code: 3253,
  },
  {
    at: '4 Dec 06:22',
    who: 'architect',
    what: 'amendment: the fade’s old estimate is re-read every frame',
    plan: 434,
    log: 105,
    amend: 501,
    code: 3253,
  },
  {
    at: '4 Dec 06:58',
    who: 'dev',
    what: 'Phase 4: number each job as a worker takes it',
    plan: 434,
    log: 105,
    amend: 501,
    code: 3367,
  },
  {
    at: '4 Dec 07:49',
    who: 'owner',
    what: 'the owner’s picks: bar restated as 2,033 + 64',
    plan: 434,
    log: 105,
    amend: 525,
    code: 3367,
  },
];

/**
 * RenderSettings::FIELDS (crates/svet-render/src/settings.rs:520), 99 rows.
 * `picks`: the 14 rows RenderSettings::PROFILE_PICKS sets (:436); every other
 * row has the floor's value in every profile. `inert`: rows that
 * apps/flythrough/src/inert.rs lists as doing nothing under the defaults.
 */
export const SETTINGS = {
  fields: [
    'lighting.exposure',
    'lighting.tone_map',
    'lighting.lamp',
    'lighting.candidates',
    'lighting.shadow_walk',
    'lighting.filter',
    'lighting.atrous_iterations',
    'lighting.history',
    'lighting.lamp_bounce',
    'lighting.probe_rays',
    'lighting.probe_slices',
    'lighting.probe_freeze',
    'lighting.lamp_reach',
    'lighting.probe_move_blend',
    'lighting.bake_pool_bytes',
    'lighting.store_read',
    'lighting.light_floor',
    'lighting.light_weights',
    'lighting.young_filter',
    'lighting.entity_light',
    'lighting.sky_rays',
    'lighting.sky_history',
    'lighting.key_history',
    'lighting.light_history',
    'lighting.landing_fade',
    'lighting.source_fade',
    'lighting.dig_hold',
    'lighting.dig_estimate',
    'lighting.light_history_far',
    'lighting.far_light_wide',
    'lighting.penumbra',
    'lighting.key_far',
    'lighting.key_far_mix',
    'lighting.sky_normal',
    'lighting.sky_bounce',
    'lighting.key_cap',
    'lighting.sky_down_skip',
    'lighting.column_wait',
    'lighting.key_step',
    'lighting.key_cover',
    'look.normal_mode',
    'look.view',
    'look.translucent_layers',
    'look.cutaway',
    'look.tuning.face_mix',
    'look.far_normal',
    'color.speckle',
    'color.drift',
    'color.drift_cell_m',
    'color.drift_octave',
    'color.ao_ramp',
    'color.grain',
    'color.grain_px',
    'color.grain_cells',
    'lod.r_full',
    'lod.forced_level',
    'lighting_resolution',
    'scale',
    'upscaler',
    'fsr2.sharpness',
    'fsr2.reactive_translucent',
    'fsr2.reactive_light',
    'fsr2.jitter_phases',
    'fsr2.dither',
    'light_cap',
    'metering',
    'field_split',
    'probe_spacing',
    'probe_axis',
    'missing_light',
    'bake.budget',
    'bake.coarse_samples',
    'bake.near',
    'bake.full_first',
    'bake.reach',
    'bake.edit_ms',
    'bake.dig_reach',
    'bake.ring1_stretch',
    'bake.tiers',
    'bake.drain',
    'bake_thread',
    'build.mirror_budget_bytes',
    'build.record_chunks',
    'build.light_samples',
    'build.light_chunk_cap',
    'build.light_radius',
    'build.light_sync_samples',
    'build.sync_budget_bytes',
    'build.sync_budget_time',
    'build.field_surface',
    'build.entity_pool_bytes',
    'build.residency',
    'build.workers',
    'output_hint',
    'mark_colors',
    'bloom_levels',
    'bloom_threshold',
    'bloom_knee',
    'bloom_strength',
  ],
  picks: [
    'scale',
    'upscaler',
    'look.translucent_layers',
    'light_cap',
    'lighting.lamp_bounce',
    'lod.r_full',
    'build.residency',
    'build.mirror_budget_bytes',
    'bake.budget',
    'bake.tiers',
    'bake.drain',
    'output_hint',
    'color.ao_ramp',
    'bloom_levels',
  ],
  inert: [
    'lighting.penumbra',
    'metering',
    'lighting.sky_rays',
    'lighting.sky_history',
    'lighting.key_far_mix',
  ],
};

/**
 * Closed plans per week whose subject is making the light (or its exposure)
 * hold still, or fixing and paying for what that work broke, classified by
 * hand from the plan titles in docs/plans/done/. New light features (direct
 * light 0024, the probe volume 0029, auto exposure 0040, sun and sky 0032,
 * dynamic lights 0058) are not counted. Plans per week as in WEEKS.
 * W2: 0047. W3: 0048, 0049, 0051, 0057. W4: 0059, 0061, 0065, 0067.
 * W5: 0086. W6: 0094, 0095, 0096, 0097, 0098, 0099, 0100, 0101, 0104. W7: 0105.
 */
export const LIGHT_AGAIN = [0, 1, 4, 4, 1, 9, 1];
