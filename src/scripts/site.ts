import { write } from './storage';
import { initTheme } from './theme';
import { initPass } from './pass';
import { initCursor } from './cursor';
import { initInteractions } from './interactions';
import { prefersReducedMotion } from './motion';

const root = document.documentElement;

/* ---- Theme ------------------------------------------------------------------- */
initTheme();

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
