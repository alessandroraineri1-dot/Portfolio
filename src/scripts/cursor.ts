/**
 * Contextual cursor (stage 3, item 3 of endoff.md section 6).
 * A dot follows the pointer everywhere; over [data-cursor] targets it grows
 * into a labelled disc (Flip / View / Copy / Drag / Download). Fine-hover devices only,
 * never with prefers-reduced-motion, and the native cursor returns over
 * text and inputs. Position is set directly on pointermove (no lerp:
 * a 0.22/frame follow lagged ~5 frames behind the hand and read as a
 * slow cursor); only the disc scale eases, in rAF. Transform only.
 */
import { prefersReducedMotion, reducedMotionQuery } from './motion';

type CursorKind = 'flip' | 'view' | 'copy' | 'drag' | 'download';

const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
// Elements where the native cursor (and text selection) must stay in charge.
const TEXT_SELECTOR =
  'input, textarea, select, [contenteditable], p, h1, h2, h3, h4, li, dd, dt, figcaption, blockquote';

export function initCursor(): void {
  const el = document.querySelector<HTMLElement>('[data-cursor-el]');
  const label = el?.querySelector<HTMLElement>('[data-cursor-label]');
  if (!el || !label) return;

  const root = document.documentElement;

  let enabled = false;
  let raf = 0;
  let x = -100;
  let y = -100;
  let lastTarget: Element | null = null;
  let scale = 0.12;
  let targetScale = 0.12;
  let kind: CursorKind | null = null;

  const labels: Record<CursorKind, string> = {
    flip: el.dataset.labelFlip ?? '',
    view: el.dataset.labelView ?? '',
    copy: el.dataset.labelCopy ?? '',
    drag: el.dataset.labelDrag ?? '',
    download: el.dataset.labelDownload ?? '',
  };

  function place() {
    el!.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale.toFixed(3)})`;
  }
  // Only the scale eases; position never waits for a frame.
  function render() {
    scale += (targetScale - scale) * 0.35;
    if (Math.abs(targetScale - scale) <= 0.001) {
      scale = targetScale;
      raf = 0;
    } else {
      raf = requestAnimationFrame(render);
    }
    place();
  }
  function kick() {
    if (!raf) raf = requestAnimationFrame(render);
  }

  function setKind(next: CursorKind | null) {
    if (next === kind) return;
    kind = next;
    if (next) {
      label!.textContent = labels[next];
      el!.dataset.state = 'label';
      el!.dataset.kind = next;
      targetScale = 1;
    } else {
      el!.removeAttribute('data-state');
      el!.removeAttribute('data-kind');
      targetScale = 0.12;
    }
    kick();
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    x = event.clientX;
    y = event.clientY;
    place();
    const target = event.target instanceof Element ? event.target : null;
    if (target === lastTarget) return;
    lastTarget = target;
    const hit = target?.closest<HTMLElement>('[data-cursor]');
    const overText = !hit && !!target?.closest(TEXT_SELECTOR);
    root.toggleAttribute('data-cursor-visible', !overText);
    setKind((hit?.dataset.cursor as CursorKind | undefined) ?? null);
  }

  function onLeave() {
    lastTarget = null;
    root.removeAttribute('data-cursor-visible');
    setKind(null);
  }

  function sync() {
    const shouldRun = fineHover.matches && !prefersReducedMotion();
    if (shouldRun === enabled) return;
    enabled = shouldRun;
    root.toggleAttribute('data-cursor-on', enabled);
    if (enabled) {
      window.addEventListener('pointermove', onMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);
    } else {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      onLeave();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  fineHover.addEventListener('change', sync);
  reducedMotionQuery.addEventListener('change', sync);
  sync();
}
