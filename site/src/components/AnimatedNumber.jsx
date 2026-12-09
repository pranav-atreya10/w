import { useEffect, useLayoutEffect, useRef } from 'react';
import { animate } from 'animejs';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A number that rolls to its new value with anime.js and flashes the direction it moved. */
export default function AnimatedNumber({ value, className = '', duration = 700, format = v => Math.round(v) }) {
  const ref = useRef(null);
  const state = useRef({ v: value });
  const anim = useRef(null);
  const first = useRef(true);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (first.current || reduced()) {
      first.current = false;
      state.current.v = value;
      el.textContent = format(value);
      return;
    }
    const from = state.current.v;
    if (from === value) return;
    el.dataset.dir = value > from ? 'up' : 'down';
    anim.current?.pause();
    anim.current = animate(state.current, {
      v: value,
      duration,
      ease: 'outExpo',
      onUpdate: () => {
        el.textContent = format(state.current.v);
      },
      onComplete: () => {
        delete el.dataset.dir;
      }
    });
  }, [value, duration, format]);

  useEffect(() => () => anim.current?.pause(), []);

  return (
    // React never renders the digits itself, so anime.js can own the text node.
    <span ref={ref} className={`num ${className}`} />
  );
}
