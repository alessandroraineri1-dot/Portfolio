import { getCopy, isPlaceholder, plain, type Lang } from '@/content';
import type { PageId } from '@/content/routes';

/** The line shown large on a page's sharing image. */
export function shareTitle(lang: Lang, page: PageId): string {
  const p = getCopy(lang).pages[page];
  if (page === 'home') return getCopy(lang).pages.home.hero.statement;
  return 'heading' in p ? p.heading : 'name' in p ? p.name : p.title;
}

/** The page description for search and sharing. Falls back to the site description. */
export function shareDescription(lang: Lang, page: PageId): string {
  const c = getCopy(lang);
  const p = c.pages[page];
  const candidate = 'summary' in p ? p.summary : 'intro' in p ? p.intro : 'bio' in p ? p.bio[0] : '';
  return candidate && !isPlaceholder(candidate) ? plain(candidate) : c.meta.description;
}
