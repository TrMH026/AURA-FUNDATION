import React, { useEffect, useRef, useState } from 'react';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface ScrollRevealNumberProps {
  value: number;
  formatter?: (n: number) => string;
  className?: string;
}

export function ScrollRevealNumber({ value, formatter, className = '' }: ScrollRevealNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const target = Math.max(0, Number(value) || 0);
  const [display, setDisplay] = useState<number>(() => (prefersReducedMotion() ? target : target === 0 ? 0 : target));

  useEffect(() => {
    if (prefersReducedMotion() || target === 0 || typeof IntersectionObserver === 'undefined') {
      setDisplay(target);
      return;
    }

    const el = ref.current;
    if (!el) return;
    let started = false;
    let rafId = 0;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !started) {
          started = true;
          const duration = 650;
          const start = performance.now();
          const tick = (now: number) => {
            const elapsed = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - elapsed, 3);
            setDisplay(target * eased);
            if (elapsed < 1) {
              rafId = requestAnimationFrame(tick);
            } else {
              setDisplay(target);
            }
          };
          rafId = requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target]);

  const text = formatter ? formatter(Math.round(display)) : String(Math.round(display));
  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {text}
    </span>
  );
}

interface ScrollRevealProgressProps {
  percent: number;
  barClassName?: string;
  trackClassName?: string;
  ariaLabel?: string;
}

export function ScrollRevealProgress({
  percent,
  barClassName = 'bg-[#007F78]',
  trackClassName = 'bg-[#DCE8E2]',
  ariaLabel,
}: ScrollRevealProgressProps) {
  const ref = useRef<HTMLDivElement>(null);
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  const [visibleWidth, setVisibleWidth] = useState<number>(() => (prefersReducedMotion() ? clamped : 0));

  useEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setVisibleWidth(clamped);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleWidth(clamped);
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [clamped]);

  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={ariaLabel}
      className={`w-full h-2.5 rounded-full overflow-hidden ${trackClassName}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${barClassName}`}
        style={{ width: `${visibleWidth}%` }}
      />
    </div>
  );
}
