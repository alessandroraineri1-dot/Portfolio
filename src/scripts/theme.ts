import { read, write } from './storage';
import { prefersReducedMotion } from './motion';

/** Theme toggle. The new theme is revealed behind a section line (SectionCut.astro). */
type Theme = 'light' | 'dark';
type Transition = { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void };

const root = document.documentElement;
const buttons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');
const cut = document.querySelector<HTMLElement>('[data-cut]');
let running: Transition | null = null;

const current = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');

function label(): void {
  const dark = current() === 'dark';
  buttons.forEach((button) => {
    const text = dark ? button.dataset.labelToLight : button.dataset.labelToDark;
    if (text) button.setAttribute('aria-label', text);
  });
}

function apply(theme: Theme, remember: boolean): void {
  root.dataset.theme = theme;
  if (remember) write('ar:theme', theme);
  label();
}

async function switchTo(theme: Theme): Promise<void> {
  const doc = document as unknown as { startViewTransition?: (update: () => void) => Transition };
  // A click during the crossing finishes it at once and starts the next one.
  running?.skipTransition();
  if (!doc.startViewTransition || !cut || prefersReducedMotion()) {
    apply(theme, true);
    return;
  }

  const styles = getComputedStyle(root);
  // The build may rewrite "950ms" as ".95s", so read the unit too.
  const raw = styles.getPropertyValue('--dur-cut').trim();
  const duration = Number.parseFloat(raw) * (raw.endsWith('ms') ? 1 : 1000) || 950;
  const easing = styles.getPropertyValue('--ease-cut').trim() || 'ease-in-out';

  cut.setAttribute('data-active', '');
  root.classList.add('theme-vt');
  const transition = doc.startViewTransition(() => apply(theme, true));
  running = transition;

  const animations: Animation[] = [];
  try {
    await transition.ready;
    const width = window.innerWidth;
    const half = cut.offsetWidth / 2;
    const toDark = theme === 'dark';
    const at = (x: number) => ({ transform: `translateX(${x - half}px)` });
    const hidden = toDark ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
    animations.push(
      root.animate(
        { clipPath: [hidden, 'inset(0 0 0 0)'] },
        { duration, easing, fill: 'both', pseudoElement: '::view-transition-new(root)' },
      ),
      root.animate(toDark ? [at(0), at(width)] : [at(width), at(0)], {
        duration,
        easing,
        fill: 'both',
        composite: 'add',
        pseudoElement: '::view-transition-group(section-cut)',
      }),
    );
  } catch {
    /* skipped or not started: the theme has switched anyway */
  }
  await transition.finished.catch(() => {});
  animations.forEach((animation) => animation.cancel());
  if (running === transition) {
    running = null;
    cut.removeAttribute('data-active');
    root.classList.remove('theme-vt');
  }
}

export function initTheme(): void {
  buttons.forEach((button) =>
    button.addEventListener('click', () => void switchTo(current() === 'dark' ? 'light' : 'dark')),
  );
  label();
  // Follow the system while the visitor has not chosen a theme.
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
    if (!read('ar:theme')) apply(event.matches ? 'dark' : 'light', false);
  });
}
