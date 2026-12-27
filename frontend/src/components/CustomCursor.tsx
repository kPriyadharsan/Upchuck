import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const ring = ringRef.current;
    if (!ring) return;

    let mouseX = -100;
    let mouseY = -100;
    let currX = -100;
    let currY = -100;
    let rafId = 0;
    let visible = false;
    let active = false;

    const render = () => {
      currX += (mouseX - currX) * 0.18;
      currY += (mouseY - currY) * 0.18;
      const scale = active ? 1.7 : 1;
      ring.style.transform = `translate3d(${currX - 16}px, ${currY - 16}px, 0) scale(${scale})`;
      ring.style.opacity = visible ? '1' : '0';
      rafId = window.requestAnimationFrame(render);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      mouseX = event.clientX;
      mouseY = event.clientY;
      visible = true;
      const target = event.target as HTMLElement | null;
      active = Boolean(
        target?.closest('a, button, [role="button"], input, select, [data-cursor="active"]'),
      );
      ring.dataset.active = active ? 'true' : 'false';
    };

    const onLeave = () => {
      visible = false;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    rafId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div
      className="custom-cursor-layer pointer-events-none fixed inset-0 z-[100] hidden md:block"
      aria-hidden="true"
    >
      <div
        ref={ringRef}
        data-active="false"
        className="h-8 w-8 rounded-full border border-[#7ED321]/75 opacity-0 transition-[background-color,border-color] duration-200 data-[active=true]:border-[#F4B829] data-[active=true]:bg-[#F4B829]/12"
        style={{ willChange: 'transform, opacity' }}
      />
    </div>
  );
}
