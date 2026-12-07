#!/usr/bin/env node
// Report the body word count of every blog post, and warn on the ones outside
// the range stated in AGENTS.md, "Post length".
//
// The range replaced a 3,500-word floor on 2026-12-07. A floor only ever asks
// for more words; posts drifted to a mean of ~4,000, and a reader called the
// 4,611-word post on agent verbosity verbose itself. The ceiling flags only
// posts dated from that day on; older ones are shown, not flagged.
//
// It warns, never fails: the author decides. Counts are BODY prose only
// (frontmatter, code fences, MDX imports, Mermaid, JSX, images and tables are
// stripped), so they run 10-15 % below `wc -w`. Out of scope: posts with a
// `demo:` field (the canvas is the artifact) and posts before 2026.
//
// Russian runs at 0.889 of identical English content (seven 2026 pairs,
// range 0.855-0.926), so its bounds are the English ones x 0.889, rounded.
//
// Usage:  node scripts/check-post-length.mjs [lang]
// Exit 0 always.

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Per-language floors. Russian is NOT held to the English number: measured over
// the seven 2026 post pairs, a Russian translation of identical content runs at
// 0.889 of its English source (range 0.855-0.926, so the ratio is stable and not
// an artifact of one post). Russian has no articles and its cases do the work of
// prepositions, so the same content is genuinely fewer words. Holding it to 3500
// would be measuring the language, not the post.
//
// 3500 * 0.889 = 3111, rounded down to 3100. That rounding is the only judgement
// in the number; the ratio is measured. Re-derive with:
//   node scripts/check-post-length.mjs   # then compare the two columns
const RANGES = { en: [1500, 3000], ru: [1300, 2700] };
const CEILING_FROM = '2026-12-07';
const ROOT = 'src/content/blog';
const langArg = process.argv.find((a) => /^(en|ru)$/.test(a));
const rangeFor = (lang) => RANGES[lang] ?? RANGES.en;

/** Strip everything that is not prose the reader reads. */
function bodyWords(source) {
  let text = source;

  // Frontmatter: the first --- ... --- block.
  text = text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
  // Fenced code blocks, including the ```mermaid ones.
  text = text.replace(/^```[\s\S]*?^```/gm, '');
  // MDX import statements.
  text = text.replace(/^import\s+.*$/gm, '');
  // Template-literal props FIRST — `<Mermaid code={`...`} />` carries a diagram
  // whose own markup contains `<br/>`. Stripping JSX before this makes the
  // element match end at that `<br/>`, stranding the literal's closing backtick,
  // and the inline-code pass below then pairs backticks across the whole
  // document and eats most of the post. (Measured: 3,991 words -> 1,475.)
  text = text.replace(/\{`[\s\S]*?`\}/g, ' ');
  // JSX component elements, self-closing or paired.
  text = text.replace(/<[A-Z][A-Za-z0-9]*[\s\S]*?\/>/g, ' ');
  text = text.replace(/<\/?[A-Z][A-Za-z0-9]*[^>]*>/g, ' ');
  // Image markup — alt text is not body prose.
  text = text.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  // Link syntax: keep the label, drop the URL.
  text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  // Inline code and markdown table pipes.
  text = text.replace(/`[^`]*`/g, ' ');
  text = text.replace(/^\s*\|.*$/gm, '');

  return text.split(/\s+/).filter(Boolean).length;
}

const langs = langArg ? [langArg] : ['en', 'ru'];
const rows = [];

for (const lang of langs) {
  const dir = join(ROOT, lang);
  let names;
  try {
    names = readdirSync(dir).filter((n) => /\.mdx?$/.test(n));
  } catch {
    continue;
  }
  for (const name of names.sort()) {
    const path = join(dir, name);
    if (!statSync(path).isFile()) continue;
    const source = readFileSync(path, 'utf8');
    const slug = name.replace(/\.mdx?$/, '');
    const isDemo = /^demo:\s*\S/m.test(source.split(/^---$/m)[1] ?? '');
    const isLegacy = !/^20(2[6-9]|[3-9]\d)-/.test(slug);
    rows.push({
      lang,
      slug,
      words: bodyWords(source),
      scoped: !isDemo && !isLegacy,
      ceiling: slug.slice(0, 10) >= CEILING_FROM,
      why: isDemo ? 'demo' : isLegacy ? 'legacy' : '',
    });
  }
}

if (rows.length === 0) {
  console.log('check-post-length: no posts found under', ROOT);
  process.exit(0);
}

const scoped = rows.filter((r) => r.scoped);
const width = Math.max(...rows.map((r) => r.slug.length));
const verdict = (r) => {
  const [lo, hi] = rangeFor(r.lang);
  if (r.words < lo) return 'under';
  if (r.words > hi && r.ceiling) return 'over';
  return '';
};

const rangeList = [...new Set(langs)]
  .map((l) => `${l} ${rangeFor(l).join('-')}`)
  .join(', ');
console.log(`Post body word counts (range: ${rangeList}; long-form posts from 2026 on,
ceiling flagged from ${CEILING_FROM}):
`);

for (const r of rows) {
  const v = r.scoped ? verdict(r) : '';
  const mark = !r.scoped
    ? `  (${r.why}, not scoped)`
    : v === 'under'
      ? ' ← under range'
      : v === 'over'
        ? ' ← over range: cut, or state the reason'
        : '';
  console.log(
    `  ${r.lang}  ${r.slug.padEnd(width)}  ${String(r.words).padStart(5)}${mark}`,
  );
}

const flagged = scoped.filter((r) => verdict(r));
const mean = scoped.length
  ? Math.round(scoped.reduce((a, r) => a + r.words, 0) / scoped.length)
  : 0;

console.log(`
  ${rows.length} posts, ${scoped.length} in scope, mean ${mean} words across those.`);

if (flagged.length > 0) {
  console.log(
    `  ${flagged.length} outside the range. Not a failure — see AGENTS.md, "Post length".`,
  );
}
