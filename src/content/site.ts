/**
 * Site settings and facts that are the same in every language.
 * Copy lives in en.json and it.json. Project data lives in projects.ts.
 */
export const site = {
  email: 'alessandroraineri1@gmail.com',
  linkedin: {
    url: 'https://www.linkedin.com/in/alessandro-raineri-67a692195',
  },

  /** Phone stays off the site unless enabled is true. */
  phone: {
    enabled: false,
    number: '', // PLACEHOLDER: add the number only if you turn the flag on.
  },

  /** Availability badge. The line itself is footer.availability in en.json and it.json. */
  availability: {
    enabled: false,
  },

  /** CV files, supplied by Alessandro on 21/12/2026 and served from public/cv/. */
  cv: {
    en: '/cv/alessandro-raineri-cv-en.pdf' as string | null,
    it: '/cv/alessandro-raineri-cv-it.pdf' as string | null,
  },

  /** Portrait slot. PLACEHOLDER until a professional photo exists. */
  portrait: {
    placeholder: true,
    file: null as string | null,
  },

  /**
   * Shows a small "Placeholder" mark next to every piece of content that still starts with "TODO:".
   * Turn it off only when nothing is left to replace.
   */
  showPlaceholderMarks: true,

  /** Year shown in the footer title block. */
  year: 2026,
} as const;

export type Site = typeof site;
