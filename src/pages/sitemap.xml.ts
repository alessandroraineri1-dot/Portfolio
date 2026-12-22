import type { APIRoute } from 'astro';
import { languages } from '@/content';
import { href, publishedPageIds } from '@/content/routes';

/** Every page in both languages, each pointing at its translation. */
export const GET: APIRoute = ({ site }) => {
  const abs = (path: string) => new URL(path, site).href;
  const urls = publishedPageIds
    .flatMap((page) =>
      languages.map(
        (lang) => `  <url>
    <loc>${abs(href(lang, page))}</loc>
${languages.map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${abs(href(alt, page))}" />`).join('\n')}
    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(href('en', page))}" />
  </url>`,
      ),
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
};
