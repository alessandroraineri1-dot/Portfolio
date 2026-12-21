/**
 * The badge as a FlipCard (React Bits component supplied by Alessandro,
 * 21/12/2026), ported faithfully to this Astro site: no React, the same
 * behaviour and parameters in vanilla TypeScript + rAF springs.
 *
 * FlipCard parameters: axis y, perspective 1100px, flip on click (a press
 * without movement), horizontal drag turns the card by hand (180deg per
 * card width) and release springs to the nearest face carrying the flick
 * velocity (spring stiffness 170, damping 20, slight overshoot), tilt on
 * hover up to 12deg (spring 240/24, mass 0.6), cursor-following glare at
 * 0.22 opacity, hover scale 1.03, press scale 0.985, soft shadow that
 * narrows and lightens edge-on (spread/shade from |cos angle|), pointer
 * slop 4px fine / 8px touch, touch-action pan-y, Enter/Space to flip,
 * aria-pressed carries the face.
 *
 * Alessandro's earlier requests stay: the badge floats centred in a sober
 * display case (pedestal, halo, hint of glass; no wireframe cage, no
 * lanyard) and auto-rotates slowly on its own axis; hover or keyboard
 * focus parks it on the nearest readable face, leaving resumes after a
 * short pause (longer after touch). Back-face links stay clickable while
 * the back rests; a click anywhere else flips.
 *
 * Reduced motion: faces crossfade; no tilt, drag rotation or auto-rotation.
 * The loop pauses while the card is off screen or the tab is hidden.
 */
import { clamp, prefersReducedMotion, reducedMotionQuery } from './motion';

type Mode = 'idle' | 'auto' | 'drag' | 'spring';
type Face = 'front' | 'back';

const AUTO_SPEED = 26; // deg/s: a face every ~7s while floating
const RESUME_MS = 900; // pause before auto-rotation resumes after hover
const TOUCH_RESUME_MS = 4500; // longer after touch, so the back can be read

/* FlipCard constants, verbatim from the component. */
const SLOP = { fine: 4, coarse: 8 };
const FLIP_SPRING = { stiffness: 170, damping: 20, mass: 1 };
const TILT_SPRING = { stiffness: 240, damping: 24, mass: 0.6 };
const LIFT_SPRING = { stiffness: 320, damping: 26, mass: 1 };
const TILT_MAX = 12; // deg
const HOVER_SCALE = 1.03;
const PRESS_SCALE = 0.985;
const FLING = 0.16; // s of flick velocity projected past release
const HISTORY_MS = 90;

interface SpringValue {
  value: number;
  velocity: number;
  target: number;
  stiffness: number;
  damping: number;
  mass: number;
}

const springValue = (
  value: number,
  { stiffness, damping, mass }: { stiffness: number; damping: number; mass: number },
): SpringValue => ({ value, velocity: 0, target: value, stiffness, damping, mass });

/** One semi-implicit Euler step; sub-stepped by the caller. */
function stepSpring(s: SpringValue, h: number): void {
  const accel = (-s.stiffness * (s.value - s.target) - s.damping * s.velocity) / s.mass;
  s.velocity += accel * h;
  s.value += s.velocity * h;
}

const springAtRest = (s: SpringValue, eps = 0.001): boolean =>
  Math.abs(s.value - s.target) < eps && Math.abs(s.velocity) < eps * 10;

const snap = (deg: number): number => Math.round(deg / 180) * 180;
const isBack = (deg: number): boolean => Math.abs(Math.round(deg / 180)) % 2 === 1;

export function initPass(): void {
  const pass = document.querySelector<HTMLElement>('[data-pass]');
  const card = pass?.querySelector<HTMLElement>('[data-pass-card]');
  const front = pass?.querySelector<HTMLElement>('[data-pass-front]');
  const back = pass?.querySelector<HTMLElement>('[data-pass-back]');
  if (!pass || !card || !front || !back) return;

  const status = document.querySelector<HTMLElement>('[data-pass-status]');
  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = (): boolean => prefersReducedMotion();

  let angle = 0; // degrees, unbounded; faces sit on multiples of 180
  let velocity = 0; // deg/s, carried into the flip spring
  let target = 0; // spring destination, always a multiple of 180
  let mode: Mode = 'idle';
  let settledFace: Face = 'front'; // face at rest, the only interactive one
  let hovering = false;
  let focused = false;
  let visible = true;
  let raf = 0;
  let lastTime = 0;
  let resumeTimer: number | undefined;
  let floatPhase = 0;
  let floatAmp = 0;

  /* Tilt, lift, glare position and sheen: the component's own springs. */
  const tiltX = springValue(0, TILT_SPRING);
  const tiltY = springValue(0, TILT_SPRING);
  const lift = springValue(1, LIFT_SPRING);
  const sheen = springValue(0, LIFT_SPRING);
  const glareX = springValue(50, TILT_SPRING);
  const glareY = springValue(50, TILT_SPRING);
  const auxSprings = [tiltX, tiltY, lift, sheen, glareX, glareY];

  /* ---- Rendering: transform and opacity only ---- */
  function render(): void {
    const facing = Math.abs(Math.cos((angle * Math.PI) / 180)); // 1 face-on, 0 edge-on
    const floatY = Math.sin(floatPhase) * floatAmp;
    card!.style.transform =
      `translate3d(0, ${floatY.toFixed(2)}px, 0) ` +
      `perspective(var(--pass-perspective)) scale(${lift.value.toFixed(4)}) ` +
      `rotateX(${tiltX.value.toFixed(2)}deg) rotateY(${(angle + tiltY.value).toFixed(2)}deg)`;
    /* Shadow: spread and shade from the component (0.08 + 0.92f, 0.1 + 0.9f^2),
       on top of its 0.45 base opacity. */
    pass!.style.setProperty('--pass-shadow-scale', (0.08 + 0.92 * facing).toFixed(3));
    pass!.style.setProperty(
      '--pass-shadow-opacity',
      (0.45 * (0.1 + 0.9 * facing * facing)).toFixed(3),
    );
    pass!.style.setProperty('--pass-edge-opacity', (1 - facing).toFixed(3));
    pass!.style.setProperty('--pass-glare-x', `${glareX.value.toFixed(1)}%`);
    pass!.style.setProperty('--pass-glare-y', `${glareY.value.toFixed(1)}%`);
    pass!.style.setProperty('--pass-sheen', clamp(sheen.value, 0, 1).toFixed(3));
  }

  /* ---- Face state: aria-pressed, inert, announcements ---- */
  function setShown(face: Face): void {
    pass!.setAttribute('aria-pressed', String(face === 'back'));
  }

  /* A face is interactive only while the card rests on it. */
  function setSettled(face: Face): void {
    settledFace = face;
    setShown(face);
    pass!.dataset.face = face;
    const onBack = face === 'back';
    back!.toggleAttribute('inert', !onBack);
    back!.setAttribute('aria-hidden', String(!onBack));
    front!.toggleAttribute('inert', onBack);
    front!.setAttribute('aria-hidden', String(onBack));
    if (status) status.textContent = (onBack ? status.dataset.back : status.dataset.front) ?? '';
  }

  function setMoving(): void {
    back!.setAttribute('inert', '');
    back!.setAttribute('aria-hidden', 'true');
    front!.setAttribute('inert', '');
    front!.setAttribute('aria-hidden', 'true');
    delete pass!.dataset.face;
  }

  /* ---- Loop ---- */
  function step(now: number): void {
    raf = 0;
    if (!visible || document.hidden || reduced()) return;
    const dt = clamp((now - lastTime) / 1000, 0, 1 / 30);
    lastTime = now;

    /* Float: full while auto-rotating, a whisper while read, none in hand. */
    const floatTarget = mode === 'auto' ? 7 : mode === 'idle' ? 2.5 : 0;
    floatAmp += (floatTarget - floatAmp) * Math.min(1, dt * 3);
    floatPhase += dt * 1.6;

    if (mode === 'auto') {
      angle += AUTO_SPEED * dt;
      setShown(isBack(angle) ? 'back' : 'front');
    }

    /* Sub-step every spring so a dropped frame cannot make one explode. */
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (mode === 'spring') {
        const accel =
          (-FLIP_SPRING.stiffness * (angle - target) - FLIP_SPRING.damping * velocity) /
          FLIP_SPRING.mass;
        velocity += accel * h;
        angle += velocity * h;
      }
      for (const s of auxSprings) stepSpring(s, h);
    }

    if (mode === 'spring' && Math.abs(angle - target) < 0.05 && Math.abs(velocity) < 2) {
      angle = ((target % 360) + 360) % 360;
      target = angle;
      velocity = 0;
      mode = 'idle';
      render();
      setSettled(isBack(target) ? 'back' : 'front');
      scheduleResume();
    } else {
      render();
    }

    /* Keep running while floating (auto or idle) or any spring is awake;
       in hand, pointermove renders directly. */
    const awake =
      mode === 'auto' ||
      mode === 'spring' ||
      mode === 'idle' ||
      auxSprings.some((s) => !springAtRest(s));
    if (awake && mode !== 'drag') raf = requestAnimationFrame(step);
  }

  function startLoop(): void {
    if (!raf && visible && !document.hidden && !reduced()) {
      lastTime = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function stopLoop(): void {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ---- Auto-rotation: pause on hover/focus, resume after a beat ---- */
  function startAuto(): void {
    if (reduced() || hovering || focused || grip) return;
    if (mode !== 'idle') return;
    mode = 'auto';
    setMoving();
    startLoop();
  }

  function scheduleResume(delay = RESUME_MS): void {
    window.clearTimeout(resumeTimer);
    if (reduced()) return;
    resumeTimer = window.setTimeout(startAuto, delay);
  }

  function parkOnNearestFace(): void {
    window.clearTimeout(resumeTimer);
    if (mode === 'auto') settle(snap(angle), AUTO_SPEED);
  }

  /* ---- FlipCard actions ---- */
  function settle(to: number, releaseVelocity: number): void {
    target = to;
    velocity = releaseVelocity;
    mode = 'spring';
    setMoving();
    setShown(isBack(to) ? 'back' : 'front');
    startLoop();
  }

  function flip(): void {
    window.clearTimeout(resumeTimer);
    if (reduced()) {
      angle = settledFace === 'front' ? 180 : 0;
      target = angle;
      velocity = 0;
      mode = 'idle';
      setSettled(settledFace === 'front' ? 'back' : 'front');
      return;
    }
    /* The component flips from its target face, back toward the front. */
    const base = mode === 'auto' ? snap(angle) : target;
    settle(isBack(base) ? base - 180 : base + 180, 0);
  }

  function rest(): void {
    tiltX.target = 0;
    tiltY.target = 0;
    sheen.target = 0;
    lift.target = 1;
    startLoop();
  }

  /* ---- Pointer: click flips, horizontal drag turns by hand ---- */
  interface Grip {
    id: number;
    x: number;
    base: number;
    moved: boolean;
    slop: number;
    hist: { t: number; v: number }[];
  }
  let grip: Grip | null = null;

  pass.addEventListener('pointerdown', (event) => {
    /* Back-face controls keep their own clicks while the card rests there. */
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (event.button !== 0 || grip) return;
    window.clearTimeout(resumeTimer);
    try {
      pass.setPointerCapture(event.pointerId);
    } catch {
      /* capture is best-effort */
    }
    /* Stop wherever the card is (auto-rotation included) and hold it. */
    if (mode === 'auto') target = snap(angle);
    mode = 'idle';
    velocity = 0;
    grip = {
      id: event.pointerId,
      x: event.clientX,
      base: angle,
      moved: false,
      slop: event.pointerType === 'touch' ? SLOP.coarse : SLOP.fine,
      hist: [],
    };
    if (!reduced()) lift.target = PRESS_SCALE;
    startLoop();
  });

  pass.addEventListener('pointermove', (event) => {
    if (grip && grip.id === event.pointerId) {
      const dx = event.clientX - grip.x;
      if (!grip.moved) {
        if (Math.abs(dx) < grip.slop || reduced()) return;
        grip.moved = true;
        mode = 'drag';
        lift.target = HOVER_SCALE;
        tiltX.target = 0;
        tiltY.target = 0;
        sheen.target = 0;
        setMoving();
        pass.setAttribute('data-dragging', '');
        pass.dataset.cursor = 'drag';
      }
      const span = Math.max(1, pass.getBoundingClientRect().width);
      angle = grip.base + (dx / span) * 180; // 180deg per card width
      setShown(isBack(angle) ? 'back' : 'front');
      const now = performance.now();
      grip.hist.push({ t: now, v: angle });
      while (grip.hist.length > 2 && now - grip.hist[0].t > HISTORY_MS) grip.hist.shift();
      render();
      startLoop(); // aux springs (lift/tilt) keep easing while dragging
      return;
    }

    /* Tilt + glare follow the cursor (fine hover only, never touch). */
    if (reduced() || !fineHover.matches || event.pointerType === 'touch') return;
    const rect = pass.getBoundingClientRect();
    const px = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    const py = clamp((event.clientY - rect.top) / rect.height, 0, 1);
    tiltX.target = (0.5 - py) * 2 * TILT_MAX;
    tiltY.target = (px - 0.5) * 2 * TILT_MAX;
    glareX.target = px * 100;
    glareY.target = py * 100;
    sheen.target = 1;
    startLoop();
  });

  function release(event: PointerEvent, cancelled: boolean): void {
    if (!grip || grip.id !== event.pointerId) return;
    const held = grip;
    grip = null;
    try {
      if (pass!.hasPointerCapture(event.pointerId)) pass!.releasePointerCapture(event.pointerId);
    } catch {
      /* already released */
    }
    pass!.removeAttribute('data-dragging');
    pass!.dataset.cursor = 'flip';
    if (event.pointerType === 'touch' || !hovering) rest();
    else if (!reduced()) lift.target = HOVER_SCALE;

    if (!held.moved) {
      /* A press without movement flips (flipOnClick). */
      if (!cancelled) flip();
      else if (!reduced()) settle(target, 0);
      scheduleResume(event.pointerType === 'touch' ? TOUCH_RESUME_MS : RESUME_MS);
      return;
    }

    /* Flick: project the release velocity, land on the nearest face. */
    let releaseVelocity = 0;
    const first = held.hist[0];
    const last = held.hist[held.hist.length - 1];
    if (!cancelled && first && last && last.t > first.t && performance.now() - last.t < 60) {
      releaseVelocity = ((last.v - first.v) / (last.t - first.t)) * 1000;
    }
    const to = cancelled
      ? target
      : clamp(snap(angle + releaseVelocity * FLING), snap(angle) - 180, snap(angle) + 180);
    settle(to, releaseVelocity);
    scheduleResume(event.pointerType === 'touch' ? TOUCH_RESUME_MS : RESUME_MS);
  }

  pass.addEventListener('pointerup', (event) => release(event, false));
  pass.addEventListener('pointercancel', (event) => release(event, true));
  pass.addEventListener('lostpointercapture', (event) => release(event, true));

  /* Keyboard-synthesised clicks (detail 0) flip; pointer clicks already
     flipped on pointerup, and link clicks are never ours to take. */
  pass.addEventListener('click', (event) => {
    if (event.detail !== 0) return;
    if ((event.target as HTMLElement).closest('a, button')) return;
    flip();
  });

  pass.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    parkOnNearestFace();
    if (!reduced() && !grip) lift.target = HOVER_SCALE;
    startLoop();
  });
  pass.addEventListener('pointerleave', () => {
    hovering = false;
    if (!grip) rest();
    scheduleResume();
  });
  pass.addEventListener('focusin', () => {
    focused = true;
    parkOnNearestFace();
  });
  pass.addEventListener('focusout', (event) => {
    if (pass.contains(event.relatedTarget as Node)) return;
    focused = false;
    scheduleResume();
  });

  /* ---- Keyboard ---- */
  pass.addEventListener('keydown', (event) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    if (!event.repeat) flip();
  });

  /* ---- Pause off screen, resume on return ---- */
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        startLoop();
        if (mode === 'idle') scheduleResume();
      } else {
        stopLoop();
        window.clearTimeout(resumeTimer);
      }
    },
    { threshold: 0.15 },
  );
  observer.observe(pass);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
      window.clearTimeout(resumeTimer);
    } else if (visible) {
      startLoop();
      if (mode === 'idle') scheduleResume();
    }
  });

  reducedMotionQuery.addEventListener('change', () => {
    stopLoop();
    window.clearTimeout(resumeTimer);
    grip = null;
    velocity = 0;
    mode = 'idle';
    angle = settledFace === 'back' ? 180 : 0;
    target = angle;
    floatAmp = 0;
    for (const s of auxSprings) {
      s.value = s.target = s === lift ? 1 : s === glareX || s === glareY ? 50 : 0;
      s.velocity = 0;
    }
    render();
    setSettled(settledFace);
    scheduleResume();
  });

  render();
  setSettled('front');
  scheduleResume(700);
}
