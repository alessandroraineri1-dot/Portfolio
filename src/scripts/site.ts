import { read, write } from './storage';
import { initPass } from './pass';
import { initCursor } from './cursor';
import { initInteractions } from './interactions';
import { prefersReducedMotion } from './motion';

const root = document.documentElement;

/* ---- Theme ------------------------------------------------------------------- */
type Theme = 'light' | 'dark';
const themeButtons = document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]');

function currentTheme(): Theme {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function labelThemeButtons() {
  const dark = currentTheme() === 'dark';
  themeButtons.forEach((button) => {
    const label = dark ? button.dataset.labelToLight : button.dataset.labelToDark;
    if (label) button.setAttribute('aria-label', label);
  });
}

function setTheme(theme: Theme, remember: boolean) {
  root.dataset.theme = theme;
  if (remember) write('ar:theme', theme);
  labelThemeButtons();
}

/* Theme painter (Alessandro, 21/12/2026): the streetwear character walks
   in from the left pushing a long-handled roller and paints the screen
   into the new theme, in both directions. With the View Transitions API
   the new theme is revealed progressively behind the roller (clip on the
   new root snapshot, figure and wet edge captured as their own groups).
   Without it, a solid paint layer in the incoming paper colour does the
   covering and fades out once the theme has flipped underneath.
   Reduced motion: instant switch, no character. */
const painter = document.querySelector<HTMLElement>('[data-painter]');
const painterFigure = document.querySelector<HTMLElement>('[data-painter-figure]');
const painterImg = document.querySelector<HTMLImageElement>('[data-painter-img]');
const painterPaint = document.querySelector<HTMLElement>('[data-painter-paint]');
const painterEdge = document.querySelector<HTMLElement>('[data-painter-edge]');
let painterBusy = false;

/* Warm both sprites in idle time so the first switch never waits on them;
   they stay out of the critical path (no src in the markup). */
if (painterImg && !prefersReducedMotion()) {
  const warm = () => {
    [painterImg.dataset.srcDark, painterImg.dataset.srcLight].forEach((src) => {
      if (src) new Image().src = src;
    });
  };
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => void }).requestIdleCallback;
  if (idle) idle(warm);
  else window.setTimeout(warm, 1200);
}

async function paintTheme(next: Theme) {
  if (painterBusy) return;
  if (!painter || !painterFigure || !painterImg || !painterPaint || !painterEdge || prefersReducedMotion()) {
    setTheme(next, true);
    return;
  }
  painterBusy = true;
  themeButtons.forEach((button) => button.setAttribute('aria-disabled', 'true'));
  try {
    const mobile = window.matchMedia('(max-width: 40rem)').matches;
    const duration = mobile ? 1300 : 1500; /* --dur-painter(-mobile) */
    const easing = 'cubic-bezier(0.37, 0, 0.63, 1)'; /* walking pace */
    const sprite = next === 'dark' ? painterImg.dataset.srcDark : painterImg.dataset.srcLight;
    if (sprite && painterImg.getAttribute('src') !== sprite) painterImg.src = sprite;
    painter.style.setProperty('--painter-paint', next === 'dark' ? 'var(--d-paper)' : 'var(--l-paper)');
    painter.setAttribute('data-active', '');
    /* Never hold the switch hostage to a slow sprite. */
    await Promise.race([
      painterImg.decode().catch(() => {}),
      new Promise((resolve) => window.setTimeout(resolve, 300)),
    ]);

    const width = painterFigure.getBoundingClientRect().width;
    const front = width * 0.91; /* roller centre within the sprite */
    const startX = -width - 8;
    const paintedX = window.innerWidth - front; /* roller reaches the right edge */
    const exitX = window.innerWidth + 8;
    const clipEnd = 0.84; /* theme fully painted; character walks off after */
    const walk: Keyframe[] = [
      { transform: `translate3d(${startX}px, 0, 0)`, offset: 0 },
      { transform: `translate3d(${paintedX}px, 0, 0)`, offset: clipEnd },
      { transform: `translate3d(${exitX}px, 0, 0)`, offset: 1 },
    ];
    const edgeWalk: Keyframe[] = [
      { transform: `translate3d(${startX + front - 5}px, 0, 0)`, opacity: 1, offset: 0 },
      { transform: `translate3d(${window.innerWidth - 5}px, 0, 0)`, opacity: 1, offset: clipEnd },
      { transform: `translate3d(${exitX + front - 5}px, 0, 0)`, opacity: 0, offset: 1 },
    ];
    const clip: Keyframe[] = [
      { clipPath: `inset(0 ${window.innerWidth - startX - front}px 0 0)`, offset: 0 },
      { clipPath: 'inset(0 0px 0 0)', offset: clipEnd },
      { clipPath: 'inset(0 0px 0 0)', offset: 1 },
    ];
    const bob: Keyframe[] = [
      { transform: 'translateY(0) rotate(-0.6deg)' },
      { transform: 'translateY(-0.5rem) rotate(0.8deg)' },
    ];
    const bobTiming: KeyframeAnimationOptions = {
      duration: 240,
      iterations: Math.ceil(duration / 240),
      direction: 'alternate',
      easing: 'ease-in-out',
    };

    const doc = document as Document & {
      startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
    };
    painterFigure.style.transform = `translate3d(${startX}px, 0, 0)`;
    painterEdge.style.transform = `translate3d(${startX + front - 5}px, 0, 0)`;
    painterEdge.style.opacity = '1';

    if (doc.startViewTransition) {
      root.classList.add('theme-vt', 'painter-vt');
      const transition = doc.startViewTransition(() => setTheme(next, true));
      await transition.ready.catch(() => {});
      /* Groups sit at their captured rect via the UA transform; adding
         the travelled distance on top (composite:'add') keeps the
         figure glued to the paint front. */
      const travel = (xs: number[], fade = false): Keyframe[] =>
        xs.map((x, i) => ({
          transform: `translate3d(${x - xs[0]}px, 0, 0)`,
          ...(fade ? { opacity: i === 2 ? 0 : 1 } : {}),
          offset: [0, clipEnd, 1][i],
        }));
      const animations = [
        /* 60ms behind the roller, so the paint front never leads it. */
        root.animate(clip, { duration, delay: 60, easing, fill: 'both', pseudoElement: '::view-transition-new(root)' }),
        root.animate(travel([startX, paintedX, exitX]), {
          duration,
          easing,
          fill: 'both',
          composite: 'add',
          pseudoElement: '::view-transition-group(painter)',
        }),
        root.animate(travel([startX + front - 5, window.innerWidth - 5, exitX + front - 5], true), {
          duration,
          delay: 60,
          easing,
          fill: 'both',
          composite: 'add',
          pseudoElement: '::view-transition-group(painter-edge)',
        }),
        root.animate(bob, { ...bobTiming, pseudoElement: '::view-transition-new(painter)' }),
      ];
      await Promise.allSettled([transition.finished, ...animations.map((a) => a.finished)]);
      /* Fill-forwards animations on the pseudo elements would otherwise
         persist and stack (composite:'add') on the next switch. */
      animations.forEach((a) => a.cancel());
      root.classList.remove('theme-vt', 'painter-vt');
    } else {
      /* Fallback: manual popover puts the painter above the menu dialog.
         The attribute is added only here: a closed popover is display:none,
         which would stop the view-transition capture above. */
      try {
        painter.setAttribute('popover', 'manual');
        painter.showPopover?.();
      } catch {
        /* popover unsupported: z-index still puts it above the page */
      }
      painterPaint.style.opacity = '1';
      painterEdge.style.opacity = '1';
      const animations = [
        painterPaint.animate(
          clip.map((frame, i) => ({ ...frame, opacity: i === 2 ? 0 : 1 })),
          { duration, delay: 60, easing, fill: 'both' },
        ),
        painterFigure.animate(walk, { duration, easing, fill: 'both' }),
        painterEdge.animate(edgeWalk, { duration, delay: 60, easing, fill: 'both' }),
        painterImg.animate(bob, bobTiming),
      ];
      window.setTimeout(() => setTheme(next, true), duration * clipEnd);
      await Promise.allSettled(animations.map((a) => a.finished));
      animations.forEach((a) => a.cancel());
      painterPaint.style.opacity = '0';
    }
  } finally {
    try {
      painter.hidePopover?.();
    } catch {
      /* was never shown */
    }
    painter.removeAttribute('popover');
    painter.removeAttribute('data-active');
    painterFigure.style.transform = '';
    painterEdge.style.transform = '';
    painterEdge.style.opacity = '0';
    themeButtons.forEach((button) => button.removeAttribute('aria-disabled'));
    painterBusy = false;
  }
}

themeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    void paintTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });
});
labelThemeButtons();

// Follow the system while the visitor has not chosen a theme.
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
  if (!read('ar:theme')) setTheme(event.matches ? 'dark' : 'light', false);
});

/* ---- Language ---------------------------------------------------------------- */
/* Language toggle (point 6): titles and page dissolve out and back in,
   scroll position kept, so nothing jumps. Instant under reduced motion
   or for modified clicks (new tab etc.). */
document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]').forEach((link) => {
  link.addEventListener('click', (event) => {
    const lang = link.dataset.langLink;
    if (lang) write('ar:lang', lang);
    if (lang === root.lang) return;
    write('ar:scroll', String(Math.round(window.scrollY)), 'session');
    write('ar:lang-fade', '1', 'session');
    if (prefersReducedMotion() || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    root.classList.add('lang-leaving');
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 190);
  });
});
try {
  if (sessionStorage.getItem('ar:lang-fade')) {
    sessionStorage.removeItem('ar:lang-fade');
    if (!prefersReducedMotion()) root.classList.add('lang-entering');
  }
} catch {
  /* storage unavailable: the page simply appears */
}

/* ---- Header: hides on scroll down, returns on scroll up ---------------------- */
const header = document.querySelector<HTMLElement>('[data-header]');
if (header) {
  let last = window.scrollY;
  let ticking = false;
  const update = () => {
    const y = window.scrollY;
    const delta = y - last;
    if (y < 120) header.removeAttribute('data-hidden');
    else if (delta > 6) header.setAttribute('data-hidden', '');
    else if (delta < -6) header.removeAttribute('data-hidden');
    if (Math.abs(delta) > 6) last = y;
    ticking = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
}

/* ---- Mobile menu ------------------------------------------------------------- */
const menu = document.querySelector<HTMLDialogElement>('[data-menu]');
const menuOpen = document.querySelector<HTMLButtonElement>('[data-menu-open]');
if (menu && menuOpen) {
  const menuClose = menu.querySelector<HTMLButtonElement>('[data-menu-close]');
  menuOpen.addEventListener('click', () => {
    menu.showModal();
    menuOpen.setAttribute('aria-expanded', 'true');
    menuClose?.focus();
  });
  menu.addEventListener('close', () => {
    menuOpen.setAttribute('aria-expanded', 'false');
    menuOpen.focus();
  });
  menuClose?.addEventListener('click', () => menu.close());
  // Links to a section of the current page (Contact) close the menu first.
  menu.querySelectorAll<HTMLAnchorElement>('[data-menu-link]').forEach((link) => {
    link.addEventListener('click', () => menu.close());
  });
  // If the window grows to the desktop layout, the overlay has no reason to stay open.
  window.matchMedia('(min-width: 62rem)').addEventListener('change', (event) => {
    if (event.matches && menu.open) menu.close();
  });
}

/* ---- Copy to clipboard ------------------------------------------------------- */
document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => {
  const label = button.querySelector<HTMLElement>('[data-copy-label]');
  const status = button.parentElement?.querySelector<HTMLElement>('[data-copy-status]');
  const idle = label?.textContent ?? '';
  let timer: number | undefined;

  button.addEventListener('click', async () => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '');
    } catch {
      ok = false;
    }
    const message = (ok ? button.dataset.copied : button.dataset.failed) ?? '';
    if (label && ok) label.textContent = message;
    if (status) status.textContent = message;
    button.toggleAttribute('data-done', ok);
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (label) label.textContent = idle;
      if (status) status.textContent = '';
      button.removeAttribute('data-done');
    }, 2400);
  });
});

/* ---- Placeholder buttons do nothing, on purpose ------------------------------ */
document.querySelectorAll<HTMLElement>('a[aria-disabled="true"]').forEach((link) => {
  link.addEventListener('click', (event) => event.preventDefault());
});

/* ---- Spinning pass (home hero) ---------------------------------------------- */
initPass();

/* ---- Contextual cursor (desktop fine-hover only) ----------------------------- */
initCursor();

/* ---- Rails, magnetic buttons, hero title (batch UI 4) ------------------------ */
initInteractions();

/* ---- Method evolution: animate only while on screen ---------------------- */
const evolution = document.querySelector<HTMLElement>('[data-evolution]');
if (evolution) {
  new IntersectionObserver(
    (entries) => {
      evolution.toggleAttribute('data-playing', entries.some((entry) => entry.isIntersecting));
    },
    { threshold: 0.25 },
  ).observe(evolution);
}
