/**
 * React Bits integrations (Alessandro, 21/12/2026), ported from the
 * JS + CSS variants to Astro + vanilla TypeScript: no React.
 * React Bits is the reference for transitions, animations and components
 * on this site; each port keeps the component's behaviour and parameters,
 * adapted to the design tokens.
 *
 * - Decrypted Text (reactbits.dev/text-animations/decrypted-text):
 *   speed 50ms, maxIterations 10, sequential reveal from the start,
 *   character pool from the component. Plays on entering the viewport
 *   and again on hover. Screen readers get the real text (aria-label);
 *   the animated glyphs are aria-hidden. Mono type + fixed 1ch cells:
 *   no layout shift. Reduced motion: static text.
 * - Spotlight Card (reactbits.dev/components/spotlight-card): a soft
 *   radial light follows the pointer, catches the card edge and reaches
 *   nearby cards (proximity fade). Coordinates are written straight to
 *   CSS variables on pointermove: no lag, no re-render.
 * - Dot Grid (reactbits.dev/backgrounds/dot-grid): canvas dots with
 *   proximity 150, speedTrigger 100, shockRadius 250, resistance 750,
 *   returnDuration 1.5s elastic return, click shockwaves. Dot size/gap
 *   scaled to context (data panel vs hero). Pauses off screen and on
 *   hidden tabs; reduced motion draws one static frame. No WebGL.
 */
import { clamp, prefersReducedMotion } from './motion';

const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ================= Decrypted Text ================= */

const DECRYPT_CHARACTERS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!@#$%^&*()_+';

export function initDecryptedText(): void {
  if (prefersReducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-decrypted]').forEach((el) => {
    if (el.dataset.decryptedInit) return;
    el.dataset.decryptedInit = '';
    const text = el.dataset.text ?? '';
    const inner = el.querySelector<HTMLElement>('[data-decrypted-inner]');
    if (!text || !inner) return;
    const speed = Number(el.dataset.speed) || 50;
    const sequential = el.dataset.sequential !== 'false';
    const maxIterations = Number(el.dataset.maxIterations) || 10;

    /* One fixed-width cell per character: scrambling never shifts layout. */
    inner.textContent = '';
    const cells = [...text].map((char) => {
      const cell = document.createElement('span');
      cell.className = 'decrypted-char';
      cell.textContent = char === ' ' ? '\u00A0' : char;
      inner.append(cell);
      return cell;
    });

    let timer: number | undefined;
    let playing = false;
    const scrambleChar = () =>
      DECRYPT_CHARACTERS[Math.floor(Math.random() * DECRYPT_CHARACTERS.length)];

    const play = () => {
      if (playing) return;
      playing = true;
      let revealed = 0;
      let iteration = 0;
      window.clearInterval(timer);
      timer = window.setInterval(() => {
        iteration++;
        if (sequential) revealed = Math.min(text.length, revealed + 1);
        else if (iteration >= maxIterations) revealed = text.length;
        cells.forEach((cell, i) => {
          const original = text[i];
          if (original === ' ' || i < revealed) {
            cell.textContent = original === ' ' ? '\u00A0' : original;
            cell.classList.remove('is-encrypted');
          } else {
            cell.textContent = scrambleChar();
            cell.classList.add('is-encrypted');
          }
        });
        if (revealed >= text.length) {
          window.clearInterval(timer);
          playing = false;
          el.dataset.decryptedDone = '';
        }
      }, speed);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          play();
          observer.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(el);

    if (fineHover.matches) {
      const hoverTarget = el.closest<HTMLElement>('[data-decrypt-hover]') ?? el;
      hoverTarget.addEventListener('pointerenter', play);
    }
  });
}

/* ================= Spotlight Card ================= */

const SPOTLIGHT_PROXIMITY = 220; // px beyond the card where the light still reaches

export function initSpotlight(): void {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-spotlight]')];
  if (!cards.length || prefersReducedMotion() || !fineHover.matches) return;
  if (document.documentElement.dataset.spotlightInit) return;
  document.documentElement.dataset.spotlightInit = '';

  let raf = 0;
  let pointerX = -9999;
  let pointerY = -9999;
  const update = () => {
    raf = 0;
    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      const x = pointerX - rect.left;
      const y = pointerY - rect.top;
      const dx = Math.max(rect.left - pointerX, 0, pointerX - rect.right);
      const dy = Math.max(rect.top - pointerY, 0, pointerY - rect.bottom);
      const distance = Math.hypot(dx, dy);
      const opacity = clamp(1 - distance / SPOTLIGHT_PROXIMITY, 0, 1);
      card.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
      card.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
      card.style.setProperty('--spot-opacity', opacity.toFixed(3));
    }
  };
  /* Direct on pointermove (rAF only coalesces); the light never lags. */
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!raf) raf = requestAnimationFrame(update);
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => {
    pointerX = pointerY = -9999;
    if (!raf) raf = requestAnimationFrame(update);
  });
}

/* ================= Dot Grid ================= */

interface Dot {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  variant: 'a' | 'b' | 'neutral';
}

const DOTGRID = {
  proximity: 150,
  speedTrigger: 100, // px/s
  shockRadius: 250,
  shockStrength: 5,
  maxSpeed: 5000,
  resistance: 750,
  returnDuration: 1.5, // s, elastic return
};

export function initDotGrids(): void {
  document.querySelectorAll<HTMLCanvasElement>('[data-dotgrid]').forEach((canvas) => {
    if (canvas.dataset.dotgridInit) return;
    canvas.dataset.dotgridInit = '';
    const variant = canvas.dataset.variant === 'experiments' ? 'experiments' : 'hero';
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dotSize = variant === 'experiments' ? 6 : 3;
    const gap = variant === 'experiments' ? 20 : 25;
    const cell = dotSize + gap;
    const reduced = prefersReducedMotion();

    let dots: Dot[] = [];
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = false;
    let lastTime = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let lastPointerX = -9999;
    let lastPointerY = -9999;
    let lastPointerTime = 0;
    let colors = { ink: '#888', signal: '#2f4bff', clay: '#c8553d' };

    const readColors = () => {
      const styles = getComputedStyle(canvas);
      colors = {
        ink: styles.getPropertyValue('--ink').trim() || colors.ink,
        signal: styles.getPropertyValue('--signal').trim() || colors.signal,
        clay: styles.getPropertyValue('--clay').trim() || colors.clay,
      };
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      const cols = Math.floor(width / cell);
      const rows = Math.floor(height / cell);
      const offsetX = (width - (cols - 1) * cell) / 2;
      const offsetY = (height - (rows - 1) * cell) / 2;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const homeX = offsetX + col * cell;
          const homeY = offsetY + row * cell;
          dots.push({
            homeX,
            homeY,
            x: homeX,
            y: homeY,
            vx: 0,
            vy: 0,
            variant:
              variant === 'experiments' ? (homeX < width / 2 ? 'a' : 'b') : 'neutral',
          });
        }
      }
      readColors();
      draw();
    };

    const draw = () => {
      if (!width) return;
      ctx.clearRect(0, 0, width, height);
      if (variant === 'experiments') {
        /* A/B split: a dashed centre line between the two variant fields. */
        ctx.save();
        ctx.strokeStyle = colors.ink;
        ctx.globalAlpha = 0.25;
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(width / 2, 6);
        ctx.lineTo(width / 2, height - 6);
        ctx.stroke();
        ctx.restore();
      }
      for (const dot of dots) {
        const distance = Math.hypot(pointerX - dot.homeX, pointerY - dot.homeY);
        const heat = reduced ? 0 : clamp(1 - distance / DOTGRID.proximity, 0, 1);
        const base =
          dot.variant === 'a' ? colors.signal : dot.variant === 'b' ? colors.clay : colors.ink;
        const active = dot.variant === 'b' ? colors.clay : colors.signal;
        ctx.globalAlpha = variant === 'experiments' ? 0.3 + 0.7 * heat : 0.16 + 0.55 * heat;
        ctx.fillStyle = heat > 0.55 ? active : base;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, (dotSize / 2) * (1 + 0.7 * heat), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const step = (now: number) => {
      raf = 0;
      if (!visible || document.hidden || reduced) return;
      const dt = clamp((now - lastTime) / 1000, 0, 1 / 30);
      lastTime = now;
      /* Elastic return over ~returnDuration; resistance damps the push. */
      const stiffness = 90;
      const damping = 7;
      const decay = Math.exp(-dt / Math.min(2, DOTGRID.resistance / 600));
      let moving = false;
      for (const dot of dots) {
        const ox = dot.x - dot.homeX;
        const oy = dot.y - dot.homeY;
        dot.vx += (-stiffness * ox - damping * dot.vx) * dt;
        dot.vy += (-stiffness * oy - damping * dot.vy) * dt;
        dot.vx *= decay;
        dot.vy *= decay;
        dot.x += dot.vx * dt;
        dot.y += dot.vy * dt;
        if (Math.abs(ox) > 0.05 || Math.abs(oy) > 0.05 || Math.hypot(dot.vx, dot.vy) > 1) {
          moving = true;
        }
      }
      draw();
      const pointerNear =
        pointerX > -DOTGRID.proximity &&
        pointerX < width + DOTGRID.proximity &&
        pointerY > -DOTGRID.proximity &&
        pointerY < height + DOTGRID.proximity;
      if (moving || pointerNear) raf = requestAnimationFrame(step);
    };

    const start = () => {
      if (!raf && visible && !document.hidden && !reduced) {
        lastTime = performance.now();
        raf = requestAnimationFrame(step);
      }
    };

    const toLocal = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    if (!reduced) {
      window.addEventListener(
        'pointermove',
        (event) => {
          if (event.pointerType === 'touch') return;
          const { x, y } = toLocal(event);
          const now = performance.now();
          const dt = (now - lastPointerTime) / 1000;
          if (dt > 0 && lastPointerX > -999) {
            const speed = Math.hypot(x - lastPointerX, y - lastPointerY) / dt;
            if (speed > DOTGRID.speedTrigger) {
              for (const dot of dots) {
                const dx = dot.x - x;
                const dy = dot.y - y;
                const distance = Math.hypot(dx, dy);
                if (distance < DOTGRID.proximity && distance > 0.01) {
                  const force =
                    clamp(speed, 0, DOTGRID.maxSpeed) *
                    0.08 *
                    (1 - distance / DOTGRID.proximity);
                  dot.vx += (dx / distance) * force;
                  dot.vy += (dy / distance) * force;
                }
              }
            }
          }
          pointerX = x;
          pointerY = y;
          lastPointerX = x;
          lastPointerY = y;
          lastPointerTime = now;
          start();
        },
        { passive: true },
      );
      window.addEventListener('pointerdown', (event) => {
        const { x, y } = toLocal(event);
        if (x < 0 || y < 0 || x > width || y > height) return;
        for (const dot of dots) {
          const dx = dot.x - x;
          const dy = dot.y - y;
          const distance = Math.hypot(dx, dy);
          if (distance < DOTGRID.shockRadius && distance > 0.01) {
            const force = DOTGRID.shockStrength * 60 * (1 - distance / DOTGRID.shockRadius);
            dot.vx += (dx / distance) * force;
            dot.vy += (dy / distance) * force;
          }
        }
        start();
      });
      document.documentElement.addEventListener('pointerleave', () => {
        pointerX = pointerY = lastPointerX = lastPointerY = -9999;
        start();
      });
    }

    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          build();
          start();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else start();
    });
    new ResizeObserver(() => build()).observe(canvas);
    new MutationObserver(() => {
      readColors();
      draw();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    build();
  });
}
