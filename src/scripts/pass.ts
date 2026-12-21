/**
 * The spinning pass (endoff.md section 6).
 *
 * A small requestAnimationFrame integrator, no 3D library.
 * Gestures (batch UI 3): dragging carries the badge with the pointer,
 * swinging like a pendulum on its lanyard; release springs it back home
 * with a sway. Flip stays on double click/tap, Enter/Space and arrow
 * pushes, which spin it with inertia and park it on the nearest face.
 * It never rests edge-on.
 *
 * Reduced motion: no inertia, no idle wiggle, faces crossfade.
 * The loop pauses while the card is off screen.
 */
import { clamp, prefersReducedMotion, readSpring, reducedMotionQuery } from './motion';

type Mode = 'idle' | 'carry' | 'return' | 'inertia' | 'spring' | 'nudge' | 'tilt';

const MAX_VELOCITY = 1900; // deg/s; with the friction below a hard flick stays under three turns
const FRICTION = 2.3; // 1/s exponential decay: a strong flick is slow after about a second
const SPRING_HANDOVER = 150; // deg/s below which the spring takes over from inertia
const IDLE_MS = 6000; // invitation wiggle after this much inactivity

export function initPass(): void {
  const pass = document.querySelector<HTMLElement>('[data-pass]');
  const card = pass?.querySelector<HTMLElement>('[data-pass-card]');
  const front = pass?.querySelector<HTMLElement>('[data-pass-front]');
  const back = pass?.querySelector<HTMLElement>('[data-pass-back]');
  if (!pass || !card || !front || !back) return;

  const status = document.querySelector<HTMLElement>('[data-pass-status]');
  const spring = readSpring();
  const wrap = pass.parentElement;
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
  // Cached layout geometry for the cord, refreshed on resize only.
  let geo = { wrapW: 0, wrapH: 0, cardLeft: 0, cardTop: 0, cardW: 0, cardH: 0 };

  function measure() {
    if (!wrap) return;
    geo = {
      wrapW: wrap.clientWidth,
      wrapH: wrap.clientHeight,
      cardLeft: pass!.offsetLeft,
      cardTop: pass!.offsetTop,
      cardW: pass!.clientWidth,
      cardH: pass!.clientHeight,
    };
    cord?.setAttribute('viewBox', `0 0 ${geo.wrapW} ${geo.wrapH}`);
  }

  let angle = 0; // degrees, unbounded; faces sit on multiples of 180
  let velocity = 0; // deg/s
  let target = 0; // spring destination, always a multiple of 180
  let mode: Mode = 'idle';
  let raf = 0;
  let lastTime = 0;
  let visible = true;
  let idleTimer: number | undefined;
  let nudgeStart = 0;
  let settledFace: 'front' | 'back' = 'front';
  // Resting tilt: the card leans a few degrees toward the pointer while
  // idle, like a physical object; it decays away the moment physics runs.
  let tiltX = 0;
  let tiltY = 0;
  let tiltTargetX = 0;
  let tiltTargetY = 0;
  // Carry drag: offset from home, its velocity, and pendulum sway (deg).
  let offsetX = 0;
  let offsetY = 0;
  let offsetVelX = 0;
  let offsetVelY = 0;
  let sway = 0;
  let swayVel = 0;

  const reduced = () => prefersReducedMotion();

  /* ---- Rendering: transform and opacity only ---- */
  function render() {
    const rad = (angle * Math.PI) / 180;
    const facing = Math.abs(Math.cos(rad)); // 1 face-on, 0 edge-on
    const yaw = clamp(offsetVelX * 0.012, -16, 16);
    card!.style.transform =
      `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0) ` +
      `rotateZ(${sway.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg) ` +
      `rotateY(${(angle + tiltY + yaw).toFixed(2)}deg)`;
    pass!.style.setProperty('--pass-shadow-x', `${(offsetX * 0.55).toFixed(1)}px`);
    // Sheen sweeps across while turning; shadow narrows edge-on.
    pass!.style.setProperty('--pass-sheen', (Math.sin(rad) ** 2 * 0.9).toFixed(3));
    pass!.style.setProperty('--pass-sheen-x', `${(-60 + 120 * ((angle % 180) / 180)).toFixed(1)}%`);
    pass!.style.setProperty('--pass-shadow-scale', (0.25 + 0.75 * facing).toFixed(3));
    renderCord();
  }

  /**
   * The lanyard stays anchored above the hero and bends to the clip on the
   * badge's top edge, through carry, sway, tilt and flip. Two measuring
   * tapes (edge, tape, clay ticks share one path per side); the curve sags
   * when slack and pulls taut as the badge is carried away.
   */
  function renderCord() {
    if (!cordPaths || !geo.cardW) return;
    const swayRad = (sway * Math.PI) / 180;
    const tiltRad = (tiltX * Math.PI) / 180;
    const halfH = geo.cardH / 2;
    // Clip centre in wrap coordinates: card centre + carry offset + the
    // top-edge point rotated by sway (rotateZ) and tilt (rotateX).
    // Flip (rotateY) leaves the centred clip in place.
    const clipX =
      geo.cardLeft + geo.cardW / 2 + offsetX + halfH * Math.cos(tiltRad) * Math.sin(swayRad);
    const clipY =
      geo.cardTop + halfH + offsetY - halfH * Math.cos(tiltRad) * Math.cos(swayRad) - 2;
    const centreX = geo.cardLeft + geo.cardW / 2;
    // Fixed anchor point above the hero; the tapes hang from there.
    const anchorY = -Math.max(64, geo.cardTop * 1.4);
    const spread = geo.cardW * 0.085;
    const restDist = Math.hypot(spread, geo.cardTop - 2 - anchorY);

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

  /* Back controls are live only while the card rests on the back face. */
  function setSettled(face: 'front' | 'back') {
    settledFace = face;
    pass!.dataset.face = face;
    const onBack = face === 'back';
    back!.toggleAttribute('inert', !onBack);
    back!.setAttribute('aria-hidden', String(!onBack));
    front!.setAttribute('aria-hidden', String(onBack));
    if (status) status.textContent = (onBack ? status.dataset.back : status.dataset.front) ?? '';
  }

  function setMoving() {
    // While turning, neither face is interactive or announced.
    back!.setAttribute('inert', '');
    back!.setAttribute('aria-hidden', 'true');
    front!.setAttribute('aria-hidden', 'true');
    delete pass!.dataset.face;
  }

  /* ---- Loop ---- */
  function step(now: number) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = clamp((now - lastTime) / 1000, 0, 1 / 30);
    lastTime = now;

    if (mode === 'carry') {
      // Pendulum: sway chases an angle set by offset and horizontal speed.
      const swayTarget = clamp(offsetX * 0.035 - offsetVelX * 0.008, -15, 15);
      swayVel += ((swayTarget - sway) * 90 - swayVel * 9) * dt;
      sway += swayVel * dt;
      render();
    } else if (mode === 'return') {
      // Spring home with a sway: under-damped on purpose, slight overshoot.
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        offsetVelX += (-95 * offsetX - 11 * offsetVelX) * h;
        offsetVelY += (-95 * offsetY - 11 * offsetVelY) * h;
        offsetX += offsetVelX * h;
        offsetY += offsetVelY * h;
        swayVel += (-70 * sway - 6.5 * swayVel) * h;
        sway += swayVel * h;
      }
      render();
      if (
        Math.abs(offsetX) < 0.4 && Math.abs(offsetY) < 0.4 &&
        Math.abs(offsetVelX) < 6 && Math.abs(offsetVelY) < 6 &&
        Math.abs(sway) < 0.15 && Math.abs(swayVel) < 1.5
      ) {
        offsetX = offsetY = offsetVelX = offsetVelY = sway = swayVel = 0;
        mode = 'idle';
        render();
        setSettled(settledFace);
        scheduleIdle();
        return;
      }
    } else if (mode === 'inertia') {
      angle += velocity * dt;
      velocity *= Math.exp(-FRICTION * dt);
      if (Math.abs(velocity) < SPRING_HANDOVER) {
        target = Math.round(angle / 180) * 180;
        mode = 'spring';
      }
    } else if (mode === 'spring') {
      // Sub-step the spring so a dropped frame cannot make it explode.
      const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const accel = (-spring.stiffness * (angle - target) - spring.damping * velocity) / spring.mass;
        velocity += accel * h;
        angle += velocity * h;
      }
      if (Math.abs(angle - target) < 0.05 && Math.abs(velocity) < 2) {
        angle = target;
        velocity = 0;
        mode = 'idle';
        render();
        setSettled(((target / 180) % 2 + 2) % 2 === 1 ? 'back' : 'front');
        scheduleIdle();
        return;
      }
    } else if (mode === 'nudge') {
      const t = (now - nudgeStart) / 900;
      if (t >= 1) {
        angle = target;
        velocity = 0;
        mode = 'idle';
        render();
        setSettled(settledFace);
        return;
      }
      angle = target + Math.sin(t * Math.PI * 2) * 6 * (1 - t);
    } else if (mode === 'tilt') {
      tiltX += (tiltTargetX - tiltX) * 0.12;
      tiltY += (tiltTargetY - tiltY) * 0.12;
      render();
      if (Math.abs(tiltTargetX - tiltX) < 0.05 && Math.abs(tiltTargetY - tiltY) < 0.05) {
        tiltX = tiltTargetX;
        tiltY = tiltTargetY;
        mode = 'idle';
        render();
        return;
      }
    } else {
      return; // idle or dragging: nothing to integrate
    }

    render();
    raf = requestAnimationFrame(step);
  }

  function startLoop() {
    if (!raf && visible && !document.hidden) {
      lastTime = performance.now();
      raf = requestAnimationFrame(step);
    }
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  /* ---- Idle invitation ---- */
  function scheduleIdle() {
    window.clearTimeout(idleTimer);
    if (reduced()) return;
    idleTimer = window.setTimeout(() => {
      if (mode !== 'idle' || !visible || document.hidden) return;
      target = Math.round(angle / 180) * 180;
      nudgeStart = performance.now();
      mode = 'nudge';
      startLoop();
    }, IDLE_MS);
  }

  function interacted() {
    window.clearTimeout(idleTimer);
  }

  /* ---- Actions ---- */
  function flip(direction = 1) {
    interacted();
    tiltTargetX = 0;
    tiltTargetY = 0;
    tiltX = 0;
    tiltY = 0;
    if (reduced()) {
      angle = settledFace === 'front' ? 180 : 0;
      velocity = 0;
      mode = 'idle';
      setSettled(settledFace === 'front' ? 'back' : 'front');
      scheduleIdle();
      return;
    }
    const base = Math.round(angle / 180) * 180;
    target = base + 180 * direction;
    if (Math.abs(velocity) < 240) velocity = 240 * direction;
    mode = 'spring';
    setMoving();
    startLoop();
  }

  function push(direction: number) {
    interacted();
    tiltTargetX = 0;
    tiltTargetY = 0;
    tiltX = 0;
    tiltY = 0;
    if (reduced()) return;
    velocity = clamp(velocity + 280 * direction, -MAX_VELOCITY, MAX_VELOCITY);
    mode = 'inertia';
    setMoving();
    startLoop();
  }

  /* ---- Pointer drag: carry the badge, release and it swings home ---- */
  let dragId: number | null = null;
  let carrying = false;
  let startPointerX = 0;
  let startPointerY = 0;
  let startOffsetX = 0;
  let startOffsetY = 0;
  let samples: { x: number; y: number; t: number }[] = [];
  let suppressClick = false;
  let lastTapAt = 0;
  let tapFlipAt = 0;

  function carryLimits() {
    return {
      x: Math.min(230, window.innerWidth * 0.36),
      up: 90,
      down: 190,
    };
  }

  pass.addEventListener('pointerdown', (event) => {
    // Back-face controls keep their own clicks while the card rests there.
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (event.button !== undefined && event.button !== 0) return;
    interacted();
    dragId = event.pointerId;
    carrying = false;
    startPointerX = event.clientX;
    startPointerY = event.clientY;
    startOffsetX = offsetX;
    startOffsetY = offsetY;
    samples = [{ x: event.clientX, y: event.clientY, t: performance.now() }];
    tiltTargetX = 0;
    tiltTargetY = 0;
    tiltX = 0;
    tiltY = 0;
    pass.setPointerCapture(event.pointerId);
  });

  pass.addEventListener('pointermove', (event) => {
    if (event.pointerId !== dragId) return;
    const now = performance.now();
    samples.push({ x: event.clientX, y: event.clientY, t: now });
    samples = samples.filter((s) => now - s.t <= 120);
    if (reduced()) return;

    const dx = event.clientX - startPointerX;
    const dy = event.clientY - startPointerY;
    if (!carrying) {
      // Threshold, and on touch mostly-vertical moves belong to scroll
      // (touch-action: pan-y also hands those to the browser).
      if (Math.hypot(dx, dy) < 7) return;
      if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx) * 1.6) return;
      carrying = true;
      mode = 'carry';
      velocity = 0;
      setMoving();
      pass.setAttribute('data-dragging', '');
      pass.dataset.cursor = 'drag';
      startLoop();
    }

    const limits = carryLimits();
    const nextX = clamp(startOffsetX + dx, -limits.x, limits.x);
    const nextY = clamp(startOffsetY + dy, -limits.up, limits.down);
    const first = samples[0];
    const last = samples[samples.length - 1];
    if (first && last && last.t > first.t) {
      offsetVelX = ((last.x - first.x) * 1000) / (last.t - first.t);
      offsetVelY = ((last.y - first.y) * 1000) / (last.t - first.t);
    }
    offsetX = nextX;
    offsetY = nextY;
    render();
  });

  function endDrag(event: PointerEvent) {
    if (event.pointerId !== dragId) return;
    dragId = null;
    pass!.removeAttribute('data-dragging');
    pass!.dataset.cursor = 'flip';

    if (reduced()) {
      // A clear horizontal swipe turns the card over, with a fade.
      const first = samples[0];
      const last = samples[samples.length - 1];
      if (first && last && Math.abs(last.x - first.x) > 48) flip(last.x > first.x ? 1 : -1);
      else scheduleIdle();
      samples = [];
      return;
    }

    if (!carrying) {
      samples = [];
      // Pointer capture swallows the native dblclick, so a double tap is
      // detected here: two quick taps flip the card.
      const now = performance.now();
      if (now - lastTapAt < 400) {
        lastTapAt = 0;
        tapFlipAt = now;
        flip(1);
      } else {
        lastTapAt = now;
        scheduleIdle();
      }
      return;
    }
    carrying = false;
    suppressClick = true;
    // Release velocity feeds the swing home; cap it so it stays playful.
    offsetVelX = clamp(offsetVelX, -900, 900);
    offsetVelY = clamp(offsetVelY, -700, 700);
    swayVel += clamp(-offsetVelX * 0.045, -55, 55);
    samples = [];
    mode = 'return';
    startLoop();
  }

  pass.addEventListener('pointerup', endDrag);
  pass.addEventListener('pointercancel', endDrag);
  // A carry must not turn into a click on whatever sits under the badge.
  pass.addEventListener('click', (event) => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  pass.addEventListener('dblclick', (event) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (performance.now() - tapFlipAt < 600) return; // already flipped by tap detection
    flip(1);
  });

  /* ---- Resting tilt toward the pointer (fine hover, idle only) ---- */
  const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  pass.addEventListener('pointermove', (event) => {
    if (dragId !== null || reduced() || !fineHover.matches) return;
    if (mode !== 'idle' && mode !== 'tilt') return;
    const rect = pass.getBoundingClientRect();
    const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1) - 0.5;
    const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1) - 0.5;
    tiltTargetY = nx * 14; // ±7deg
    tiltTargetX = ny * -10; // ±5deg
    mode = 'tilt';
    startLoop();
  });
  pass.addEventListener('pointerleave', () => {
    if (mode !== 'idle' && mode !== 'tilt') return;
    tiltTargetX = 0;
    tiltTargetY = 0;
    mode = 'tilt';
    startLoop();
  });

  /* ---- Keyboard ---- */
  pass.addEventListener('keydown', (event) => {
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      flip(1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      push(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      push(-1);
    }
  });

  /* ---- Pause off screen, resume on return ---- */
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) {
        if (mode === 'inertia' || mode === 'spring' || mode === 'nudge' || mode === 'return' || mode === 'carry') startLoop();
        else scheduleIdle();
      } else {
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
      if (mode === 'inertia' || mode === 'spring' || mode === 'nudge' || mode === 'return' || mode === 'carry') startLoop();
      else scheduleIdle();
    }
  });

  reducedMotionQuery.addEventListener('change', () => {
    stopLoop();
    velocity = 0;
    mode = 'idle';
    angle = settledFace === 'back' ? 180 : 0;
    offsetX = offsetY = offsetVelX = offsetVelY = sway = swayVel = 0;
    render();
    setSettled(settledFace);
    scheduleIdle();
  });

  if (wrap && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      measure();
      render();
    }).observe(wrap);
  }
  measure();
  render();
  setSettled('front');
  scheduleIdle();
}
