import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { CollectionEntry } from 'astro:content';
import { DEFAULT_OG_IMAGE } from './seo';

type Post = CollectionEntry<'blog'>;

/** LinkedIn, Facebook and X all crop to roughly this 1.91:1 box. */
export const OG_CARD_SIZE = { width: 1200, height: 630 };

/**
 * Narrower sources would be upscaled into a blurry card; the generic card
 * reads better than that. 600px is the size LinkedIn itself asks for at least.
 */
const MIN_SOURCE_WIDTH = 600;

/**
 * Raster image paths under `/images/` in the post body, in order. Posts
 * reference images both as Markdown (`![](…)`) and as component props
 * (`src: '/images/…'`), so a path scan catches both. SVG is skipped: sharp
 * would rasterise it, but diagrams make poor cards.
 */
const IMAGE_PATH = /\/images\/[^\s"'`)]+?\.(?:webp|png|jpe?g)/gi;

const PUBLIC_DIR = join(process.cwd(), 'public');

/** File on disk for a site-relative public path. */
export function publicFile(sitePath: string): string {
  return join(PUBLIC_DIR, decodeURIComponent(sitePath));
}

async function isUsable(sitePath: string): Promise<boolean> {
  try {
    const { width = 0 } = await sharp(publicFile(sitePath)).metadata();
    return width >= MIN_SOURCE_WIDTH;
  } catch (error) {
    // A missing or unreadable image should not fail the build over a social
    // card, but it should be visible: it is likely a broken link in the post.
    console.warn(`[og-card] skipping ${sitePath}: ${String(error)}`);
    return false;
  }
}

/** The first body image large enough to become the post's card, if any. */
export async function cardSource(post: Post): Promise<string | undefined> {
  const candidates = [...new Set(post.body?.match(IMAGE_PATH) ?? [])];
  for (const candidate of candidates) {
    if (await isUsable(candidate)) return candidate;
  }
  return undefined;
}

/**
 * Bump when the encoding below changes, so every card gets a new URL.
 * Networks cache link-preview images by URL for days, and Post Inspector
 * re-scraping the page does not always re-fetch an image it already has.
 */
const CARD_VERSION = 2;

/** JPEG settings shared by every generated card. */
export const CARD_JPEG = {
  quality: 90,
  // Full-resolution colour. 4:2:0 halves it, which smears saturated edges
  // (red trunks on green) and compounds with the network's own re-encode.
  chromaSubsampling: '4:4:4',
  progressive: true,
  mozjpeg: true,
} as const;

/** Short hash of the source bytes and encoding version. */
function cardHash(source: string): string {
  return createHash('sha256')
    .update(String(CARD_VERSION))
    .update(new Uint8Array(readFileSync(publicFile(source))))
    .digest('hex')
    .slice(0, 8);
}

/** The route param of a generated card: post id plus content hash. */
export function cardParam(post: Post, source: string): string {
  return `${post.id}-${cardHash(source)}`;
}

/**
 * The post's social card: the frontmatter `image` if the author chose one,
 * else a 1200×630 crop of the first usable body image, else the site card.
 */
export async function postCard(post: Post): Promise<string> {
  if (post.data.image) return post.data.image;
  const source = await cardSource(post);
  if (source) return `/og/${cardParam(post, source)}.jpg`;
  return DEFAULT_OG_IMAGE;
}
