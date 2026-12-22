import type { ImageMetadata } from 'astro';
import type { PageId } from './routes';

/**
 * Project data that is the same in every language: order, template and images.
 * Names, summaries, tags and alt text live in en.json and it.json under pages.<id>.
 *
 * To swap an image, replace the file in src/assets/<folder> and keep its name,
 * or add a new file and point `file` at it.
 */
export type ProjectId = Extract<PageId, 'bookingApp' | 'landingPages' | 'personalProject'>;

export type Project = {
  id: ProjectId;
  template: 'case' | 'gallery';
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
    // Stages 1 to 3 have no visuals yet: they show a grey slot with a prompt from the content files.
    stageVisuals: [[], [], [], ['seats', 'recap', 'favorites'], []],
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
    stageVisuals: [],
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
    stageVisuals: [[], [], [], [], []],
    outcomeVisual: null,
  },
];

export function getProject(id: ProjectId): Project {
  return projects.find((project) => project.id === id)!;
}

/** Projects shown on the site; hidden ones stay in content until they are real. */
export const publishedProjects = projects.filter((project) => project.published);

export function nextProject(id: ProjectId): Project {
  const index = publishedProjects.findIndex((project) => project.id === id);
  return publishedProjects[(index + 1) % publishedProjects.length];
}

const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/**/*.{png,jpg,jpeg,webp,avif}', { eager: true });

/** The image file behind a screen key, or null when it has not been supplied. */
export function screenImage(project: Project, key: string | null): ImageMetadata | null {
  if (!key || !project.assets) return null;
  const file = project.screens[key];
  return files[`/src/assets/${project.assets}/${file}`]?.default ?? null;
}
