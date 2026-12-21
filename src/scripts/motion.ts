/**
 * Motion foundations (stage 3). One language for every interaction:
 * the --ease curve and the one spring, both defined in src/styles/tokens.css.
 * Scripts read the tokens so the values live in exactly one place.
 */

export const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export function prefersReducedMotion(): boolean {
  return reducedMotionQuery.matches;
}

export interface Spring {
  stiffness: number;
  damping: number;
  mass: number;
}

/** The physical spring from tokens.css, with the documented values as fallback. */
export function readSpring(): Spring {
  const styles = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: number) => {
    const value = Number.parseFloat(styles.getPropertyValue(name));
    return Number.isFinite(value) && value > 0 ? value : fallback;
  };
  return {
    stiffness: read('--spring-stiffness', 170),
    damping: read('--spring-damping', 18),
    mass: read('--spring-mass', 1),
  };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
