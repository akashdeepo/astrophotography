// Star data for each photo. A post can have a sky.json next to its index.md: named stars, constellation
// lines and planets in 0-1 image coordinates, plus the patch of sky the photo covers.
import type { CollectionEntry } from 'astro:content';

export interface Star { n: string; at: [number, number]; m: number; ly: number | null; ci: number | null }
export interface Sky {
  count?: number;
  stars: Star[];
  lines: [number, number, number, number][];
  constellations: { n: string; at: [number, number] }[];
  objects: { n: string; at: [number, number]; kind: 'planet' | 'object' }[];
  footprint?: [number, number][];
  colors?: string[];
}

const files = import.meta.glob<{ default: Sky }>('/src/content/posts/*/sky.json', { eager: true });

export const skyFor = (id: string): Sky | undefined => files[`/src/content/posts/${id}/sky.json`]?.default;

// Dates in frontmatter are calendar days, stored as UTC midnight. Formatting in UTC keeps them on that day.
export const day = (d: Date) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

/** When the light in the photo set out. Distances are only approximate, so far stars are rounded more. */
export function lightLeft(ly: number | null, taken: Date): string | null {
  if (!ly) return null;
  if (ly > 1000) return `over ${Math.floor(ly / 1000)},000 years ago`;
  const year = taken.getUTCFullYear() - ly;
  return ly < 150 ? `about ${year}` : `around ${Math.round(year / 10) * 10}`;
}

/** Approximate color of a star from its catalogue color index. */
export function starColor(ci: number | null): string {
  if (ci === null) return '#ffffff';
  if (ci < 0) return '#8fb4ff';
  if (ci < 0.35) return '#cfdcff';
  if (ci < 0.75) return '#fff3dc';
  if (ci < 1.2) return '#ffd193';
  return '#ff9a55';
}

/** Brightest names first, leaving out any that would sit on top of another. */
export function readable(sky: Sky, limit = 12): Star[] {
  const kept: Star[] = [];
  const taken = [...sky.objects.map((o) => o.at)];
  for (const s of sky.stars) {
    if (kept.length >= limit) break;
    if (taken.some((t) => Math.abs(t[0] - s.at[0]) < 0.11 && Math.abs(t[1] - s.at[1]) < 0.045)) continue;
    kept.push(s);
    taken.push(s.at);
  }
  return kept;
}

export const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const postHref = (p: CollectionEntry<'posts'>) => `${base}/posts/${p.id}/`;

/** Newest first; drafts are never shown. */
export const published = (posts: CollectionEntry<'posts'>[]) =>
  posts.filter((p) => !p.data.draft).sort((a, b) => b.data.capturedAt.valueOf() - a.data.capturedAt.valueOf() || Number(b.data.featured) - Number(a.data.featured));

const MID = 135; // right ascension at the centre of the map
/** Hammer projection of the whole sky, seen from inside, onto a 2:1 box. */
export function project(ra: number, dec: number): [number, number] {
  const l = ((((MID - ra) % 360) + 540) % 360) - 180;
  const [a, b] = [(l * Math.PI) / 360, (dec * Math.PI) / 180];
  const k = Math.SQRT2 / Math.sqrt(1 + Math.cos(b) * Math.cos(a));
  return [500 + (k * Math.cos(b) * Math.sin(a) * 1000) / (2 * Math.SQRT2), 250 - (k * Math.sin(b) * 500) / (2 * Math.SQRT2)];
}
