import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import sharp from 'sharp';
import {
  CARD_JPEG,
  OG_CARD_SIZE,
  cardParam,
  cardSource,
  publicFile,
} from '../../lib/ogCard';

/**
 * One JPEG social card per post that has a usable body image and no
 * frontmatter `image`. JPEG rather than the site's WebP because LinkedIn's
 * link preview does not reliably render WebP.
 */
export const getStaticPaths = (async () => {
  const posts = await getCollection('blog');
  const paths = [];
  for (const post of posts) {
    if (post.data.image) continue;
    const source = await cardSource(post);
    if (source)
      paths.push({
        params: { id: cardParam(post, source) },
        props: { source },
      });
  }
  return paths;
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { source } = props as { source: string };
  const card = await sharp(publicFile(source))
    .resize(OG_CARD_SIZE.width, OG_CARD_SIZE.height, {
      fit: 'cover',
      position: 'attention',
    })
    .jpeg(CARD_JPEG)
    .toBuffer();
  return new Response(new Uint8Array(card), {
    headers: { 'Content-Type': 'image/jpeg' },
  });
};
