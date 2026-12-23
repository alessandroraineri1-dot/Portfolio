import type { Lang } from './index';
import { site } from './site';

/**
 * Every page of the site. `path` is the same in both languages; Italian adds the /it prefix.
 * `sheet` is the drawing-style sheet number shown on the page and in the footer title block.
 */
export const pages = {
  home: { path: '', sheet: 'A-01' },
  work: { path: 'work', sheet: 'A-02' },
  bookingApp: { path: 'work/booking-app', sheet: 'A-03' },
  landingPages: { path: 'work/landing-pages', sheet: 'A-04' },
  costaDelMar: { path: 'work/costa-del-mar', sheet: 'A-05' },
  experiments: { path: 'experiments', sheet: 'A-06' },
  about: { path: 'about', sheet: 'A-07' },
  personalProject: { path: 'work/personal-project', sheet: 'A-08' },
} as const;

export type PageId = keyof typeof pages;
export const pageIds = Object.keys(pages) as PageId[];

/**
 * Pages whose content is still placeholder: they build only in drafts (showDrafts in site.ts).
 * If such a project is also published: true in projects.ts, visitors see it in the list marked
 * "In preparation" and without a link.
 */
export const hiddenPages: PageId[] = site.showDrafts ? [] : ['personalProject'];

/** Pages that actually build and can be linked. */
export const publishedPageIds = pageIds.filter((page) => !hiddenPages.includes(page));

/** Header links, in order. Contact points to the contact block at the foot of every page. */
export const navigation = [
  { id: 'work', page: 'work' },
  { id: 'experiments', page: 'experiments' },
  { id: 'about', page: 'about' },
  { id: 'contact', anchor: 'contact' },
] as const;

export function href(lang: Lang, page: PageId): string {
  const prefix = lang === 'it' ? '/it' : '';
  const path = pages[page].path;
  return `${prefix}/${path}${path ? '/' : ''}`;
}

/** Which header link is "current" on a given page. Case pages count as Work. */
export function section(page: PageId): string {
  if (page === 'bookingApp' || page === 'landingPages' || page === 'costaDelMar' || page === 'personalProject') return 'work';
  return page;
}
