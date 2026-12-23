/**
 * The badge on its lanyard: FlipCard + Lanyard (React Bits, the official
 * reference since 21/12/2026), ported faithfully to this Astro site:
 * no React, no WebGL, the same behaviour in vanilla TypeScript + rAF
 * springs.
 *
 * Lanyard behaviour (Alessandro, 21/12/2026: badge with the cord back,
 * auto-rotation gone): the badge hangs centred over the hero Dot Grid
 * from two woven tapes anchored at the top of the hero area. Dragging
 * carries the badge and the cord bends to the clip on its top edge in
 * real time (sag when slack, taut when carried away); releasing throws
 * it home on an under-damped pendulum spring with sway, settling on the
 * readable face. At rest it barely sways; hover or focus stills it for
 * reading. No frame or display case.
 *
 * FlipCard parameters stay: axis y, perspective 1100px, click/tap
 * without movement flips, flip spring stiffness 170 / damping 20 with
 * slight overshoot, tilt on hover up to 12deg (spring 240/24, mass 0.6),
 * cursor-following glare at 0.22 opacity, hover scale 1.03, press scale
 * 0.985, soft shadow that narrows and lightens edge-on, pointer slop
 * 4px fine / 8px touch, touch-action pan-y. A real button carries the
 * flip for keyboard and screen readers (aria-pressed); arrow keys push
 * and turn. Back-face links
 * stay clickable while the badge rests on the back; a click anywhere
 * else flips.
 *
 * Reduced motion: badge hangs still, faces crossfade; no drag carry,
 * sway, tilt or flip rotation. The loop pauses off screen / hidden tab.
 */
import { clamp, prefersReducedMotion, reducedMotionQuery } from './motion';

type Motion = 'idle' | 'carry' | 'return';
type Face = 'front' | 'back';

/* FlipCard constants, verbatim from the component. */
const SLOP = { fine: 4, coarse: 8 };
const FLIP_SPRING = { stiffness: 170, damping: 20, mass: 1 };
const TILT_SPRING = { stiffness: 240, damping: 24, mass: 0.6 };
const LIFT_SPRING = { stiffness: 320, damping: 26, mass: 1 };
const TILT_MAX = 12; // deg
const HOVER_SCALE = 1.03;
const PRESS_SCALE = 0.985;
const HISTORY_MS = 90;

/* Lanyard pendulum: under-damped spring home, sway chasing the offset. */
const HOME_SPRING = { stiffness: 95, damping: 11 }; // overshoot + sway
const SWAY_SPRING = { stiffness: 70, damping: 6.5 };
const MAX_THROW = 1400; // px/s carried into the spring home
const IDLE_SWAY = 0.55; // deg, a whisper at rest
const NUDGE_MS = 6000; // invitation sway after this much inactivity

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

const isBack = (deg: number): boolean => Math.abs(Math.round(deg / 180)) % 2 === 1;

export function initPass(): void {
  const pass = document.querySelector<HTMLElement>('[data-pass]');
  const card = pass?.querySelector<HTMLElement>('[data-pass-card]');
  const front = pass?.querySelector<HTMLElement>('[data-pass-front]');
  const back = pass?.querySelector<HTMLElement>('[data-pass-back]');
  if (!pass || !card || !front || !back) return;

  const clip = pass.querySelector<SVGSVGElement>('[data-pass-clip]');
  const status = document.querySelector<HTMLElement>('[data-pass-status]');
  const wrap = pass.parentElement;
  const flipButton = wrap?.querySelector<HTMLButtonElement>('[data-pass-flip]');
  const cord = wrap?.querySelector<SVGSVGElement>('[data-pass-cord]');
  const cordPaths = cord
    ? {
        left: cord.querySelectorAll<SVGPathElement>(
          '[data-cord-edge-left], [data-cord-tape-left], [data-cord-ticks-left]',
        ),
        right: cord.querySelectorAll<SVGPathElement>(
          '[data-cord-edge-right], [data-cord-tape-right], [data-cord-ticks-right]',
        ),
      }
    : null;
  /* Cached layout geometry for the cord, refreshed on resize only. */
  let geo = { clipRise: 0, ceiling: 0, wrapW: 0, wrapH: 0, cardLeft: 0, cardTop: 0, cardW: 0, cardH: 0, limitL: 0, limitR: 0 };

  function measure(): void {
    if (!wrap || !clip) return;
    const rect = pass!.getBoundingClientRect();
    /* The tapes hang from the top edge of the hero area on desktop, and from
       the rail drawn under the headline on a phone, so they never cross type. */
    const area = wrap.parentElement!.getBoundingClientRect().top;
    const desktop = window.matchMedia('(min-width: 62rem)').matches;
    geo = {
      /* The tapes end on the crimp of the snap hook, this far above the card. */
      clipRise: -(Number.parseFloat(getComputedStyle(clip!).top) || 0) - 4,
      ceiling: desktop ? area - wrap.getBoundingClientRect().top : 0,
      wrapW: wrap.clientWidth,
      wrapH: wrap.clientHeight,
      cardLeft: pass!.offsetLeft,
      cardTop: pass!.offsetTop,
      cardW: pass!.clientWidth,
      cardH: pass!.clientHeight,
      /* Carry limits keep the badge inside the viewport (no overflow). */
      limitL: Math.max(-pass!.clientWidth * 1.15, -(rect.left - 8)),
      limitR: Math.min(
        pass!.clientWidth * 1.15,
        document.documentElement.clientWidth - rect.right - 8,
      ),
    };
    cord?.setAttribute('viewBox', `0 0 ${geo.wrapW} ${geo.wrapH}`);
    cord?.removeAttribute('preserveAspectRatio');
  }

  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = (): boolean => prefersReducedMotion();

  let angle = 0; // flip degrees, unbounded; faces sit on multiples of 180
  let flipVelocity = 0; // deg/s, carried into the flip spring
  let flipTarget = 0; // spring destination, always a multiple of 180
  let flipping = false;
  let motion: Motion = 'idle';
  let settledFace: Face = 'front'; // face at rest, the only interactive one
  let hovering = false;
  let focused = false;
  let visible = true;
  let raf = 0;
  let lastTime = 0;
  let idleTimer: number | undefined;

  /* Carry offset from home, its velocity, and pendulum sway (deg). */
  let offsetX = 0;
  let offsetY = 0;
  let offsetVelX = 0;
  let offsetVelY = 0;
  let sway = 0;
  let swayVel = 0;
  let idlePhase = 0;
  let idleAmp = 0;

  /* Tilt, lift, glare position and sheen: the FlipCard's own springs. */
  const tiltX = springValue(0, TILT_SPRING);
  const tiltY = springValue(0, TILT_SPRING);
  const lift = springValue(1, LIFT_SPRING);
  const sheen = springValue(0, LIFT_SPRING);
  const glareX = springValue(50, TILT_SPRING);
  const glareY = springValue(50, TILT_SPRING);
  const auxSprings = [tiltX, tiltY, lift, sheen, glareX, glareY];

  const totalSway = (): number => sway + Math.sin(idlePhase) * idleAmp;

  /* ---- Rendering: transform and opacity only (plus the cord paths) ---- */
  function render(): void {
    const facing = Math.abs(Math.cos((angle * Math.PI) / 180)); // 1 face-on, 0 edge-on
    const yaw = clamp(offsetVelX * 0.012, -16, 16); // carried badges turn a little
    card!.style.transform =
      `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) ` +
      `rotateZ(${totalSway().toFixed(2)}deg) ` +
      `perspective(var(--pass-perspective)) scale(${lift.value.toFixed(4)}) ` +
      `rotateX(${tiltX.value.toFixed(2)}deg) rotateY(${(angle + tiltY.value + yaw).toFixed(2)}deg)`;
    /* Shadow follows the badge, narrows and lightens edge-on
       (spread/shade from the FlipCard, on its 0.45 base opacity). */
    pass!.style.setProperty('--pass-shadow-x', `${(offsetX * 0.85).toFixed(1)}px`);
    pass!.style.setProperty('--pass-shadow-y', `${(offsetY * 0.85).toFixed(1)}px`);
    pass!.style.setProperty('--pass-shadow-scale', (0.08 + 0.92 * facing).toFixed(3));
    pass!.style.setProperty(
      '--pass-shadow-opacity',
      (0.45 * (0.1 + 0.9 * facing * facing)).toFixed(3),
    );
    pass!.style.setProperty('--pass-edge-opacity', (1 - facing).toFixed(3));
    pass!.style.setProperty('--pass-glare-x', `${glareX.value.toFixed(1)}%`);
    pass!.style.setProperty('--pass-glare-y', `${glareY.value.toFixed(1)}%`);
    pass!.style.setProperty('--pass-sheen', clamp(sheen.value, 0, 1).toFixed(3));
    renderCord();
  }

  /**
   * The lanyard stays anchored at the top of the hero area and bends to
   * the clip on the badge's top edge, through carry, throw, sway, tilt
   * and flip. Two woven tapes (edge, tape, clay ticks share one path per
   * side); the curve sags when slack and pulls taut carried away.
   */
  function renderCord(): void {
    if (!cordPaths || !geo.cardW) return;
    const swayRad = (totalSway() * Math.PI) / 180;
    const tiltRad = (tiltX.value * Math.PI) / 180;
    const halfH = (geo.cardH / 2 + geo.clipRise) * lift.value;
    /* Clip centre in wrap coordinates: card centre + carry offset + the
       top-edge point rotated by sway (rotateZ) and tilt (rotateX).
       Flip (rotateY) leaves the centred clip in place. */
    const clipX =
      geo.cardLeft + geo.cardW / 2 + offsetX + halfH * Math.cos(tiltRad) * Math.sin(swayRad);
    const clipY =
      geo.cardTop +
      geo.cardH / 2 +
      offsetY -
      halfH * Math.cos(tiltRad) * Math.cos(swayRad);
    const centreX = geo.cardLeft + geo.cardW / 2;
    const anchorY = geo.ceiling;
    const spread = Math.min(22, geo.cardW * 0.09);
    const restDist = Math.hypot(spread, geo.cardTop - geo.clipRise - anchorY);

    for (const side of [-1, 1] as const) {
      const ax = centreX + side * spread;
      const dist = Math.hypot(clipX - ax, clipY - anchorY);
      const slack = clamp(restDist - dist, 0, 70);
      const sag = 3 + slack * 0.4;
      const ctrlX = (ax + clipX) / 2 + side * 5;
      const ctrlY = (anchorY + clipY) / 2 + sag;
      const d =
        `M ${ax.toFixed(1)} ${anchorY.toFixed(1)} ` +
        `Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${clipX.toFixed(1)} ${clipY.toFixed(1)}`;
      const paths = side < 0 ? cordPaths.left : cordPaths.right;
      paths.forEach((path) => path.setAttribute('d', d));
    }
  }

  /* ---- Face state: aria-pressed, inert, announcements ---- */
  function setShown(face: Face): void {
    flipButton?.setAttribute('aria-pressed', String(face === 'back'));
  }

  /* A face is interactive only while the badge rests on it, at home. */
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

  /* Settle once the badge is home, still, and on a readable face. */
  function maybeSettle(): void {
    if (motion !== 'idle' || flipping) return;
    setSettled(isBack(flipTarget) ? 'back' : 'front');
    scheduleNudge();
  }

  /* ---- Idle invitation: a small sway after a quiet spell ---- */
  function scheduleNudge(): void {
    window.clearTimeout(idleTimer);
    if (reduced()) return;
    idleTimer = window.setTimeout(() => {
      if (motion !== 'idle' || flipping || hovering || focused || !visible || document.hidden) {
        return;
      }
      swayVel += 16; // a gentle pendulum nudge, then it settles again
      startLoop();
    }, NUDGE_MS);
  }

  function interacted(): void {
    window.clearTimeout(idleTimer);
  }

  /* ---- Loop ---- */
  function step(now: number): void {
    raf = 0;
    if (!visible || document.hidden || reduced()) return;
    const dt = clamp((now - lastTime) / 1000, 0, 1 / 30);
    lastTime = now;

    /* Idle sway: a whisper at rest, stilled by hover/focus for reading,
       none in hand. The flip angle itself never moves on its own. */
    const ampTarget = motion === 'idle' && !hovering && !focused ? IDLE_SWAY : 0;
    idleAmp += (ampTarget - idleAmp) * Math.min(1, dt * 2.5);
    idlePhase += dt * 1.4;

    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      if (flipping) {
        const accel =
          (-FLIP_SPRING.stiffness * (angle - flipTarget) - FLIP_SPRING.damping * flipVelocity) /
          FLIP_SPRING.mass;
        flipVelocity += accel * h;
        angle += flipVelocity * h;
      }
      if (motion === 'carry') {
        /* Pendulum sway chases an angle set by offset and hand speed. */
        const swayTarget = clamp(offsetX * 0.03 - offsetVelX * 0.006, -14, 14);
        swayVel += ((swayTarget - sway) * 90 - swayVel * 9) * h;
        sway += swayVel * h;
      } else if (motion === 'return') {
        offsetVelX += (-HOME_SPRING.stiffness * offsetX - HOME_SPRING.damping * offsetVelX) * h;
        offsetVelY += (-HOME_SPRING.stiffness * offsetY - HOME_SPRING.damping * offsetVelY) * h;
        offsetX += offsetVelX * h;
        offsetY += offsetVelY * h;
        /* Pendulum: sway chases the offset, so overshoot home reads as
           a proper swing on the cord, not a slide. */
        const swayTarget = clamp(offsetX * 0.045, -16, 16);
        swayVel +=
          ((swayTarget - sway) * SWAY_SPRING.stiffness - SWAY_SPRING.damping * swayVel) * h;
        sway += swayVel * h;
      } else if (Math.abs(sway) > 0.001 || Math.abs(swayVel) > 0.001) {
        /* Leftover sway (nudge, arrow push) decays on the same spring. */
        swayVel += (-SWAY_SPRING.stiffness * sway - SWAY_SPRING.damping * swayVel) * h;
        sway += swayVel * h;
      }
      for (const s of auxSprings) stepSpring(s, h);
    }

    if (flipping && Math.abs(angle - flipTarget) < 0.05 && Math.abs(flipVelocity) < 2) {
      angle = ((flipTarget % 360) + 360) % 360;
      flipTarget = angle;
      flipVelocity = 0;
      flipping = false;
      maybeSettle();
    }
    if (
      motion === 'return' &&
      Math.abs(offsetX) < 0.4 &&
      Math.abs(offsetY) < 0.4 &&
      Math.abs(offsetVelX) < 6 &&
      Math.abs(offsetVelY) < 6 &&
      Math.abs(sway) < 0.15 &&
      Math.abs(swayVel) < 1.5
    ) {
      offsetX = offsetY = offsetVelX = offsetVelY = sway = swayVel = 0;
      motion = 'idle';
      maybeSettle();
    }

    render();
    /* The idle sway keeps the loop alive while the badge is on screen;
       in hand, pointermove renders and the loop eases the springs. */
    raf = requestAnimationFrame(step);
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

  /* ---- FlipCard actions ---- */
  function flip(direction = 1): void {
    interacted();
    if (reduced()) {
      angle = settledFace === 'front' ? 180 : 0;
      flipTarget = angle;
      flipVelocity = 0;
      flipping = false;
      render();
      setSettled(settledFace === 'front' ? 'back' : 'front');
      return;
    }
    /* The component flips from its target face, back toward the front;
       arrow keys force the direction instead. */
    const base = flipTarget;
    flipTarget = direction === 0 ? (isBack(base) ? base - 180 : base + 180) : base + 180 * direction;
    flipping = true;
    setMoving();
    setShown(isBack(flipTarget) ? 'back' : 'front');
    startLoop();
  }

  function rest(): void {
    tiltX.target = 0;
    tiltY.target = 0;
    sheen.target = 0;
    lift.target = 1;
    startLoop();
  }

  /* ---- Pointer: drag carries, a press without movement flips ---- */
  interface Grip {
    id: number;
    x: number;
    y: number;
    baseX: number;
    baseY: number;
    moved: boolean;
    slop: number;
    hist: { t: number; x: number; y: number }[];
  }
  let grip: Grip | null = null;

  pass.addEventListener('pointerdown', (event) => {
    /* Back-face controls keep their own clicks while the badge rests there. */
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (event.button !== 0 || grip) return;
    interacted();
    try {
      pass.setPointerCapture(event.pointerId);
    } catch {
      /* capture is best-effort */
    }
    grip = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      baseX: offsetX,
      baseY: offsetY,
      moved: false,
      slop: event.pointerType === 'touch' ? SLOP.coarse : SLOP.fine,
      hist: [{ t: performance.now(), x: offsetX, y: offsetY }],
    };
    if (!reduced()) lift.target = PRESS_SCALE;
    startLoop();
  });

  pass.addEventListener('pointermove', (event) => {
    if (grip && grip.id === event.pointerId) {
      const dx = event.clientX - grip.x;
      const dy = event.clientY - grip.y;
      if (!grip.moved) {
        if (reduced()) return;
        /* Touch: a mostly-vertical move is a scroll (pan-y takes it and
           cancels us); horizontal/diagonal movement picks the badge up. */
        if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.2) return;
        if (Math.hypot(dx, dy) < grip.slop) return;
        grip.moved = true;
        motion = 'carry';
        offsetVelX = 0;
        offsetVelY = 0;
        lift.target = HOVER_SCALE;
        tiltX.target = 0;
        tiltY.target = 0;
        sheen.target = 0;
        setMoving();
        pass.setAttribute('data-dragging', '');
        pass.dataset.cursor = 'drag';
      }
      /* Carry within the hero's reach; the cord stretches with it. */
      offsetX = clamp(grip.baseX + dx, geo.limitL, geo.limitR);
      offsetY = clamp(grip.baseY + dy, -geo.cardTop * 0.55, geo.cardH * 0.55);
      const now = performance.now();
      grip.hist.push({ t: now, x: offsetX, y: offsetY });
      while (grip.hist.length > 2 && now - grip.hist[0].t > HISTORY_MS) grip.hist.shift();
      const first = grip.hist[0];
      const last = grip.hist[grip.hist.length - 1];
      if (last.t > first.t) {
        offsetVelX = ((last.x - first.x) / (last.t - first.t)) * 1000;
        offsetVelY = ((last.y - first.y) / (last.t - first.t)) * 1000;
      }
      render(); // cord follows the hand in the same frame
      startLoop();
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
      /* A press without movement flips (flipOnClick); a cancelled press
         (scroll took over) does nothing. */
      if (!cancelled) flip(0);
      return;
    }

    /* Throw: release velocity rides into the pendulum spring home. */
    let throwX = 0;
    let throwY = 0;
    const first = held.hist[0];
    const last = held.hist[held.hist.length - 1];
    if (!cancelled && first && last && last.t > first.t && performance.now() - last.t < 60) {
      throwX = clamp(((last.x - first.x) / (last.t - first.t)) * 1000, -MAX_THROW, MAX_THROW);
      throwY = clamp(((last.y - first.y) / (last.t - first.t)) * 1000, -MAX_THROW, MAX_THROW);
    }
    offsetVelX = throwX;
    offsetVelY = throwY;
    swayVel += throwX * 0.02;
    motion = 'return';
    startLoop();
  }

  pass.addEventListener('pointerup', (event) => release(event, false));
  pass.addEventListener('pointercancel', (event) => release(event, true));
  pass.addEventListener('lostpointercapture', (event) => release(event, true));

  flipButton?.addEventListener('click', () => flip(0));

  pass.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hovering = true;
    if (!reduced() && !grip) lift.target = HOVER_SCALE;
    startLoop();
  });
  pass.addEventListener('pointerleave', () => {
    hovering = false;
    if (!grip) rest();
  });
  pass.addEventListener('focusin', () => {
    focused = true;
  });
  pass.addEventListener('focusout', (event) => {
    if (pass.contains(event.relatedTarget as Node)) return;
    focused = false;
  });

  flipButton?.addEventListener('focus', () => {
    focused = true;
  });
  flipButton?.addEventListener('blur', () => {
    focused = false;
  });

  /* ---- Keyboard: Enter and Space are the button's own; arrows push and turn ---- */
  flipButton?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      if (event.repeat) return;
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      flip(direction);
      if (!reduced() && motion === 'idle') {
        /* The push also swings the badge on its cord. */
        offsetVelX = 300 * direction;
        swayVel += 10 * direction;
        motion = 'return';
        setMoving();
        startLoop();
      }
    }
  });

  /* ---- Pause off screen, resume on return ---- */
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) startLoop();
      else {
        stopLoop();
        window.clearTimeout(idleTimer);
      }
    },
    { threshold: 0.15 },
  );
  observer.observe(pass);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
      window.clearTimeout(idleTimer);
    } else if (visible) {
      startLoop();
    }
  });

  if (wrap && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      measure();
      render();
    }).observe(wrap);
  }

  reducedMotionQuery.addEventListener('change', () => {
    stopLoop();
    window.clearTimeout(idleTimer);
    grip = null;
    flipping = false;
    flipVelocity = 0;
    motion = 'idle';
    angle = settledFace === 'back' ? 180 : 0;
    flipTarget = angle;
    offsetX = offsetY = offsetVelX = offsetVelY = sway = swayVel = idleAmp = 0;
    for (const s of auxSprings) {
      s.value = s.target = s === lift ? 1 : s === glareX || s === glareY ? 50 : 0;
      s.velocity = 0;
    }
    measure();
    render();
    setSettled(settledFace);
    startLoop();
    scheduleNudge();
  });

  measure();
  render();
  setSettled('front');
  startLoop();
  scheduleNudge();
}
