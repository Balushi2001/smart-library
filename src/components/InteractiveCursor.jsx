import { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], select, label, .stat-card, .filter-pill, .cover-preset-btn, .sidebar__link, .data-table tbody tr';
const TEXT_INPUT_SELECTOR =
  'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="date"]), textarea';

/**
 * مؤشر فأرة تفاعلي سلس يتجاوب فوراً مع الحركة والسرعة والعناصر التفاعلية والنقر.
 */
export function InteractiveCursor() {
  const rootRef = useRef(null);
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const pulseRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const rootEl = rootRef.current;
    const ringEl = ringRef.current;
    const dotEl = dotRef.current;
    const pulseEl = pulseRef.current;
    if (!rootEl || !ringEl || !dotEl || !pulseEl) return undefined;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let dotX = -100;
    let dotY = -100;
    let isVisible = false;
    let rafId = 0;

    const enableCursor = () => {
      if (!document.documentElement.classList.contains('custom-cursor-enabled')) {
        document.documentElement.classList.add('custom-cursor-enabled');
      }
    };

    const setModeClass = (target) => {
      if (!(target instanceof Element)) return;

      const isText = Boolean(target.closest(TEXT_INPUT_SELECTOR));
      const isInteractive = !isText && Boolean(target.closest(INTERACTIVE_SELECTOR));

      rootEl.classList.toggle('custom-cursor--text', isText);
      rootEl.classList.toggle('custom-cursor--hover', isInteractive);
    };

    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch') return;

      enableCursor();
      targetX = event.clientX;
      targetY = event.clientY;

      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
        dotX = targetX;
        dotY = targetY;
        isVisible = true;
        rootEl.classList.add('custom-cursor--visible');
      }

      setModeClass(event.target);
    };

    const handleMouseMove = (event) => {
      enableCursor();
      targetX = event.clientX;
      targetY = event.clientY;

      if (!isVisible) {
        ringX = targetX;
        ringY = targetY;
        dotX = targetX;
        dotY = targetY;
        isVisible = true;
        rootEl.classList.add('custom-cursor--visible');
      }

      setModeClass(event.target);
    };

    const handleMouseLeave = () => {
      isVisible = false;
      rootEl.classList.remove(
        'custom-cursor--visible',
        'custom-cursor--hover',
        'custom-cursor--text',
        'custom-cursor--pressed'
      );
    };

    const handleMouseDown = (event) => {
      if (event.pointerType === 'touch') return;
      rootEl.classList.add('custom-cursor--pressed');

      pulseEl.style.left = `${event.clientX}px`;
      pulseEl.style.top = `${event.clientY}px`;
      pulseEl.classList.remove('custom-cursor__pulse--active');
      void pulseEl.offsetWidth;
      pulseEl.classList.add('custom-cursor__pulse--active');
    };

    const handleMouseUp = () => {
      rootEl.classList.remove('custom-cursor--pressed');
    };

    const tick = () => {
      if (isVisible) {
        ringX += (targetX - ringX) * 0.2;
        ringY += (targetY - ringY) * 0.2;
        dotX += (targetX - dotX) * 0.78;
        dotY += (targetY - dotY) * 0.78;

        const dx = targetX - ringX;
        const dy = targetY - ringY;
        const speed = Math.min(Math.hypot(dx, dy), 40);
        const stretch = 1 + (speed / 40) * 0.26;
        const squeeze = 1 - (speed / 40) * 0.16;
        const angle = speed > 1.2 ? (Math.atan2(dy, dx) * 180) / Math.PI : 0;

        ringEl.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(1)}deg) scale(${stretch.toFixed(3)}, ${squeeze.toFixed(3)})`;
        dotEl.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('blur', handleMouseLeave);
    window.addEventListener('pointerdown', handleMouseDown, { passive: true });
    window.addEventListener('pointerup', handleMouseUp, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove('custom-cursor-enabled');
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('blur', handleMouseLeave);
      window.removeEventListener('pointerdown', handleMouseDown);
      window.removeEventListener('pointerup', handleMouseUp);
    };
  }, []);

  return (
    <div ref={rootRef} className="custom-cursor" aria-hidden="true">
      <div ref={pulseRef} className="custom-cursor__pulse" />
      <div ref={ringRef} className="custom-cursor__ring" />
      <div ref={dotRef} className="custom-cursor__dot" />
    </div>
  );
}
