/**
 * Batch UI 4 interactions: section/stage rails, magnetic buttons and the
 * scroll-reactive hero title. One motion language (tokens.css): transform
 * and opacity only, everything off under prefers-reduced-motion, and every
 * pointer effect has a keyboard/touch equivalent (the links and buttons
 * themselves never move out of reach).
 */
import { clamp, prefersReducedMotion } from './motion';

const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
const desktop = window.matchMedia('(min-width: 62rem)');

/* ---- Rails: home index 01-04 and case stages ------------------------------
 * The number of the section being read fills with signal blue and a
 * progress line fills under its link. Clicking still follows the anchor
 * (smooth under no-preference, set in base.css). */
function initRail(nav: HTMLElement) {
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'));
  const items = links
    .map((link) => ({ link, section: document.getElementById(link.hash.slice(1)) }))
    .filter((item): item is { link: HTMLAnchorElement; section: HTMLElement } => Boolean(item.section));
  if (!items.length) return;

  let active: (typeof items)[number] | null = null;
  let ticking = false;

  const setActive = (item: (typeof items)[number] | null) => {
    if (item === active) return;
    active?.link.removeAttribute('aria-current');
    active?.link.style.removeProperty('--fill');
    active = item;
    if (active) {
      active.link.setAttribute('aria-current', 'location');
      // Keep the active stage visible in the horizontally scrolling rail.
      if (nav.scrollWidth > nav.clientWidth) {
        active.link.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }
    }
  };

  const update = () => {
    ticking = false;
    // The reading line sits a little above the middle of the viewport.
    const line = window.scrollY + window.innerHeight * 0.42;
    let current: (typeof items)[number] | null = null;
    for (const item of items) {
      const top = item.section.getBoundingClientRect().top + window.scrollY;
      if (top <= line) current = item;
    }
    // At the very bottom the last section (contact / last stage) wins.
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) {
      current = items[items.length - 1];
    }
    setActive(current);
    if (current && !prefersReducedMotion()) {
      const rect = current.section.getBoundingClientRect();
      const read = clamp((window.innerHeight * 0.42 - rect.top) / Math.max(rect.height, 1), 0, 1);
      current.link.style.setProperty('--fill', read.toFixed(3));
    }
  };

  const request = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
}

/* ---- Magnetic buttons: CV and contact lean toward the cursor -------------
 * At most --magnetic-max (12px), lerped per frame, springing back on leave.
 * Fine-hover desktop only; the button never leaves its hit area behind in
 * a way that blocks the click (the lean follows the cursor). */
function initMagnetic() {
  if (!fineHover.matches || prefersReducedMotion()) return;
  const styles = getComputedStyle(document.documentElement);
  const max = Number.parseFloat(styles.getPropertyValue('--magnetic-max')) || 12;
  const radius = Number.parseFloat(styles.getPropertyValue('--magnetic-radius')) || 96;

  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const step = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      if (Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05) {
        x = tx;
        y = ty;
        raf = 0;
      } else {
        raf = requestAnimationFrame(step);
      }
      el.style.transform = x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : '';
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(step);
    };
    el.addEventListener('pointermove', (event) => {
      const rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2) + x;
      const dy = event.clientY - (rect.top + rect.height / 2) + y;
      const dist = Math.hypot(dx, dy);
      const pull = clamp(1 - dist / (radius + Math.max(rect.width, rect.height) / 2), 0, 1);
      tx = clamp(dx * 0.35 * pull, -max, max);
      ty = clamp(dy * 0.35 * pull, -max, max);
      kick();
    });
    el.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      kick();
    });
    el.addEventListener('blur', () => {
      tx = 0;
      ty = 0;
      kick();
    });
  });
}

/* ---- Hero title: drifts and gains Fraunces weight while scrolling -------- */
function initHeroTitle() {
  const wrap = document.querySelector<HTMLElement>('[data-hero-title]');
  const title = wrap?.querySelector<HTMLElement>('.statement');
  if (!wrap || !title || prefersReducedMotion() || !desktop.matches) return;
  const styles = getComputedStyle(document.documentElement);
  const drift = Number.parseFloat(styles.getPropertyValue('--hero-drift')) * 16 || 24;
  const from = Number.parseFloat(styles.getPropertyValue('--hero-weight-from')) || 340;
  const to = Number.parseFloat(styles.getPropertyValue('--hero-weight-to')) || 540;
  let ticking = false;
  const update = () => {
    ticking = false;
    const progress = clamp(window.scrollY / (window.innerHeight * 0.85), 0, 1);
    wrap.style.transform = progress ? `translateY(${(progress * drift).toFixed(2)}px)` : '';
    title.style.fontWeight = String(Math.round(from + (to - from) * progress));
    title.querySelectorAll<HTMLElement>('em').forEach((em) => {
      em.style.fontWeight = title.style.fontWeight;
    });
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
  update();
}

/* ---- Blur focus (mood batch 2): case cover sharpens while scrolling -----
 * Editorial landing: the cover starts blurred at the top of the page and
 * pulls into focus over the first stretch of scroll (--focus 0 -> 1,
 * consumed by filter/scale in CaseStudy). Reduced motion: always sharp.
 * No parallax: only the cover's own focus changes. */
function initBlurFocus() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-blur-focus]'));
  if (!els.length) return;
  if (prefersReducedMotion()) {
    els.forEach((el) => el.style.setProperty('--focus', '1'));
    return;
  }
  let ticking = false;
  const update = () => {
    ticking = false;
    for (const el of els) {
      const progress = clamp(window.scrollY / (window.innerHeight * 0.55), 0, 1);
      el.style.setProperty('--focus', progress.toFixed(3));
    }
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
  update();
}

/* ---- Blur reveal (React Bits ScrollReveal/BlurText, ported) -------------
 * Elements marked data-reveal start softly blurred and resolve as they
 * enter the viewport, once. Without scripts or with reduced motion the
 * CSS keeps them fully legible (the blur only applies under .js-reveal,
 * added here before observing). */
function initReveal() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  if (!els.length || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('js-reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-inview');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.18, rootMargin: '0px 0px -6% 0px' },
  );
  els.forEach((el) => observer.observe(el));
}

export function initInteractions() {
  document.querySelectorAll<HTMLElement>('[data-index], [data-stage-index]').forEach(initRail);
  initMagnetic();
  initHeroTitle();
  initBlurFocus();
  initReveal();
}
