import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates a number from its previous value to `target` whenever
 * `target` changes. Used to make the receipt totals "roll up" satisfyingly.
 */
export function useCountUp(target: number, duration = 600): number {
  const [display, setDisplay] = useState(target);
  // Tracks the latest animated value. Only ever written inside the effect/raf
  // (never during render), so the animation can resume from where it left off.
  const fromRef = useRef(target);

  useEffect(() => {
    const from = fromRef.current;
    const delta = target - from;
    if (delta === 0) return;

    let raf = 0;
    let start: number | null = null;

    const tick = (now: number) => {
      if (start === null) start = now;
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
      const value = from + delta * eased;
      fromRef.current = value;
      setDisplay(value);
      if (progress < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}
