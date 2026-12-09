import { useEffect, useRef } from 'react';

interface SwipeGestureOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  isFa?: boolean;
  minDeltaX?: number;
  maxDeltaY?: number;
  enabled?: boolean;
}

export function useSwipeGesture({
  onSwipeLeft,
  onSwipeRight,
  isFa = true,
  minDeltaX = 55,
  maxDeltaY = 50,
  enabled = true,
}: SwipeGestureOptions) {
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const isIgnoredTargetRef = useRef<boolean>(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;

    function handleTouchStart(e: TouchEvent) {
      if (e.touches.length !== 1) return;

      const target = e.target as HTMLElement;
      // Do not trigger swipe on sliders, text inputs, selects, or charts
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.closest('input[type="range"]') ||
        target.closest('.recharts-wrapper') ||
        target.closest('canvas') ||
        target.closest('[data-no-swipe="true"]') ||
        target.closest('.no-swipe')
      ) {
        isIgnoredTargetRef.current = true;
        return;
      }

      isIgnoredTargetRef.current = false;
      touchStartXRef.current = e.touches[0].clientX;
      touchStartYRef.current = e.touches[0].clientY;
    }

    function handleTouchEnd(e: TouchEvent) {
      if (
        isIgnoredTargetRef.current ||
        touchStartXRef.current === null ||
        touchStartYRef.current === null
      ) {
        touchStartXRef.current = null;
        touchStartYRef.current = null;
        return;
      }

      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;

      const deltaX = touchEndX - touchStartXRef.current;
      const deltaY = touchEndY - touchStartYRef.current;

      touchStartXRef.current = null;
      touchStartYRef.current = null;

      // Check if it's primarily a horizontal swipe
      if (Math.abs(deltaX) >= minDeltaX && Math.abs(deltaY) <= maxDeltaY) {
        // Haptic feedback
        if ('vibrate' in navigator) {
          try {
            navigator.vibrate(10);
          } catch {}
        }

        if (deltaX < 0) {
          // Swipe to the left
          onSwipeLeft?.();
        } else {
          // Swipe to the right
          onSwipeRight?.();
        }
      }
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [enabled, onSwipeLeft, onSwipeRight, isFa, minDeltaX, maxDeltaY]);
}
