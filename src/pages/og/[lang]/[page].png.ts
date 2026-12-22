/**
 * Sharing images (Open Graph), one per page and language, drawn at build time
 * from the same tokens and copy as the site: /og/en/home.png, /og/it/work.png, ...
 */
import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import satori from 'satori';
import sharp from 'sharp';
import { getCopy, languages, type Lang } from '@/content';
import { publishedPageIds, pages, type PageId } from '@/content/routes';
import { shareTitle } from '@/lib/seo';

const require = createRequire(import.meta.url);
const font = (name: string) => readFileSync(require.resolve(name));
const fonts = [
  { name: 'Fraunces', data: font('@fontsource/fraunces/files/fraunces-latin-300-normal.woff'), weight: 300 as const, style: 'normal' as const },
  { name: 'Fraunces', data: font('@fontsource/fraunces/files/fraunces-latin-300-italic.woff'), weight: 300 as const, style: 'italic' as const },
  { name: 'Geist Mono', data: font('@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff'), weight: 400 as const, style: 'normal' as const },
];

// Light palette from src/styles/tokens.css.
const paper = '#f3efe8';
const ink = '#151412';
const ink2 = '#57534d';
const clay = '#ab432d';
const signal = '#2f4bff';

type Node = { type: string; props: Record<string, unknown> };
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({ type, props: { style, children } });

export function getStaticPaths() {
  return languages.flatMap((lang) => publishedPageIds.map((page) => ({ params: { lang, page } })));
}

export const GET: APIRoute = async ({ params }) => {
  const lang = params.lang as Lang;
  const page = params.page as PageId;
  const c = getCopy(lang);

  // Each word is its own item so the line can wrap. "*word*" in the copy is set in italic,
  // and punctuation that follows it stays attached.
  const words: { text: string; italic: boolean }[] = [];
  for (const part of shareTitle(lang, page).split(/(\*[^*]+\*)/).filter(Boolean)) {
    const italic = part.startsWith('*');
    const text = italic ? part.slice(1, -1) : part;
    const glued = !italic && words.length > 0 && /^\S/.test(text);
    text.split(/\s+/).filter(Boolean).forEach((word, i) => {
      if (glued && i === 0) words[words.length - 1].text += word;
      else words.push({ text: word, italic });
    });
  }
  const title = words.map((word) => el('span', { fontStyle: word.italic ? 'italic' : 'normal', marginRight: 22 }, word.text));
  const mono = { fontFamily: 'Geist Mono', fontSize: 20, letterSpacing: 2, textTransform: 'uppercase' };

  const tree = el('div', { width: 1200, height: 630, display: 'flex', background: paper, color: ink }, [
    el('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flexGrow: 1, margin: '56px 72px' }, [
      el('div', { ...mono, display: 'flex', justifyContent: 'space-between', paddingBottom: 18, borderBottom: `1px solid ${ink}` }, [
        el('span', { color: clay }, pages[page].sheet),
        el('span', {}, `( ${c.pages[page].label} )`),
      ]),
      el(
        'div',
        { display: 'flex', flexWrap: 'wrap', fontFamily: 'Fraunces', fontWeight: 300, fontSize: 96, lineHeight: 1, letterSpacing: -3.5, maxWidth: 980 },
        title,
      ),
      el('div', { ...mono, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }, [
        el('div', { display: 'flex', flexDirection: 'column', gap: 6 }, [
          el('span', {}, c.identity.name),
          el('span', { color: ink2 }, c.identity.role),
        ]),
        el('div', { display: 'flex', alignItems: 'center', gap: 12 }, [
          el('span', { width: 120, height: 2, background: signal }),
          el('span', { color: ink2 }, c.identity.location),
        ]),
      ]),
    ]),
  ]);

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts });
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
