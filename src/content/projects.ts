import type { PageId } from './routes';

/**
 * Project data that is the same in every language: order, template and images.
 * Names, summaries, tags and alt text live in en.json and it.json under pages.<id>.
 *
 * To swap an image, replace the file in src/assets and keep the name,
 * or add a new file and point `file` at it.
 */
export type Screen = {
  /** Key of the alt text and caption in pages.<project>.screens */
  key: string;
  /** File name inside src/assets/<folder> */
  file: string;
};

export type Project = {
  id: Extract<PageId, 'bookingApp' | 'landingPages' | 'personalProject'>;
  template: 'case' | 'gallery';
  /** true when the whole project is placeholder content */
  placeholder: boolean;
  /** Folder inside src/assets */
  assets: string | null;
  cover: string | null;
  screens: Screen[];
};

export const projects: Project[] = [
  {
    id: 'bookingApp',
    template: 'case',
    placeholder: false,
    assets: 'booking-app',
    // PLACEHOLDER quality: these five files are low-resolution screenshots (about 350 to 400 px wide).
    // Replace them with full-resolution exports before publishing.
    // Before publishing, Alessandro must confirm that the names and places visible in them are test data.
    cover: 'poster-new-interface.png',
    screens: [
      { key: 'home', file: 'poster-new-interface.png' },
      { key: 'seats', file: 'seat-selection.png' },
      { key: 'recap', file: 'booking-recap.png' },
      { key: 'favorites', file: 'favorite-workstation.png' },
      { key: 'posterBooking', file: 'poster-everyday-booking.png' },
    ],
  },
  {
    id: 'landingPages',
    template: 'gallery',
    placeholder: false,
    // PLACEHOLDER: screens to be supplied (desktop and mobile for each page).
    assets: null,
    cover: null,
    screens: [],
  },
  {
    id: 'personalProject',
    template: 'case',
    // PLACEHOLDER: the whole project is lorem ipsum and grey image slots.
    placeholder: true,
    assets: null,
    cover: null,
    screens: [],
  },
];

export function nextProject(id: Project['id']): Project {
  const index = projects.findIndex((project) => project.id === id);
  return projects[(index + 1) % projects.length];
}
