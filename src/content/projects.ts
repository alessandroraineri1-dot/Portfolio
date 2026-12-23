import type { ImageMetadata } from 'astro';
import { hiddenPages, type PageId } from './routes';

/**
 * Project data that is the same in every language: order, template and images.
 * Names, summaries, tags and alt text live in en.json and it.json under pages.<id>.
 *
 * To swap an image, replace the file in src/assets/<folder> and keep its name,
 * or add a new file and point `file` at it.
 */
export type ProjectId = Extract<PageId, 'bookingApp' | 'landingPages' | 'costaDelMar' | 'personalProject'>;

export type Project = {
  id: ProjectId;
  template: 'case' | 'gallery' | 'brief';
  /** true when the whole project is placeholder content */
  placeholder: boolean;
  /** false hides the project everywhere (lists, next case, route) until it is real */
  published: boolean;
  /** Folder inside src/assets */
  assets: string | null;
  /** Screens by key. The key is also the key of the alt text and caption in pages.<id>.screens */
  screens: Record<string, string>;
  /** Screen shown in project rows and at the top of the case */
  cover: string | null;
  /** Screens shown in each of the five stages, by key. An empty list shows a grey slot. */
  stageVisuals: string[][];
  /** Two screens standing behind the cover at the top of the case (desktop) */
  coverWings: string[];
  /** Drawing for a stage without screens: its kind, and its entry in pages.<id>.drawings */
  stageDrawings: ({ kind: 'plan' | 'elevation' | 'rule' | 'loop'; copy: number } | null)[];
  /** Screen shown next to the outcome */
  outcomeVisual: string | null;
};

export const projects: Project[] = [
  {
    id: 'bookingApp',
    template: 'case',
    placeholder: false,
    published: true,
    assets: 'booking-app',
    // PLACEHOLDER quality: these five files are low-resolution screenshots (about 350 to 400 px wide).
    // Replace them with full-resolution exports before publishing.
    // Before publishing, Alessandro must confirm that the names and places visible in them are test data.
    screens: {
      posterInterface: 'poster-new-interface.png',
      seats: 'seat-selection.png',
      recap: 'booking-recap.png',
      favorites: 'favorite-workstation.png',
      posterBooking: 'poster-everyday-booking.png',
    },
    cover: 'posterInterface',
    coverWings: ['seats', 'recap'],
    stageVisuals: [[], [], [], ['seats', 'recap', 'favorites'], []],
    // Stages without screens are drawn (StageDrawing.astro). Add a screen above and it replaces the drawing.
    stageDrawings: [
      { kind: 'plan', copy: 0 },
      { kind: 'elevation', copy: 1 },
      { kind: 'rule', copy: 2 },
      null,
      { kind: 'loop', copy: 3 },
    ],
    outcomeVisual: 'posterBooking',
  },
  {
    id: 'landingPages',
    template: 'gallery',
    placeholder: false,
    published: true,
    // PLACEHOLDER: screens to be supplied (desktop and mobile for each page).
    assets: null,
    screens: {},
    cover: null,
    coverWings: [],
    stageVisuals: [],
    stageDrawings: [],
    outcomeVisual: null,
  },
  {
    // Third project for now (Alessandro, 23/12/2026); may be replaced by another work project.
    id: 'costaDelMar',
    template: 'brief',
    placeholder: false,
    published: true,
    // No screens supplied yet: the cover and the page use an original drawing (CoastChart.astro).
    assets: null,
    screens: {},
    cover: null,
    coverWings: [],
    stageVisuals: [],
    stageDrawings: [],
    outcomeVisual: null,
  },
  {
    id: 'personalProject',
    template: 'case',
    // PLACEHOLDER: the whole project is lorem ipsum and grey image slots.
    placeholder: true,
    published: false,
    assets: null,
    screens: {},
    cover: null,
    coverWings: [],
    stageVisuals: [[], [], [], [], []],
    stageDrawings: [],
    outcomeVisual: null,
  },
];

export function getProject(id: ProjectId): Project {
  return projects.find((project) => project.id === id)!;
}

/** Projects shown on the site; hidden ones stay in content until they are real. */
export const publishedProjects = projects.filter((project) => project.published);

/** false while a project is listed as "In preparation" and has no page to open. */
export function hasPage(project: Project): boolean {
  return !hiddenPages.includes(project.id);
}

export function nextProject(id: ProjectId): Project {
  const open = publishedProjects.filter(hasPage);
  const index = open.findIndex((project) => project.id === id);
  return open[(index + 1) % open.length];
}

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{png,jpg,jpeg,webp,avif}', { eager: true });

/** The image file behind a screen key, or null when it has not been supplied. */
export function screenImage(project: Project, key: string | null): ImageMetadata | null {
  if (!key || !project.assets) return null;
  const file = project.screens[key];
  return files[`/src/assets/${project.assets}/${file}`]?.default ?? null;
}
