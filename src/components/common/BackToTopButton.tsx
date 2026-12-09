import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';

export interface BackToTopButtonProps {
  isFa?: boolean;
  bottomOffsetClass?: string;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

export const BackToTopButton: React.FC<BackToTopButtonProps> = ({
  isFa = true,
  bottomOffsetClass = 'bottom-20 sm:bottom-24',
  scrollContainerRef,
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const container = scrollContainerRef?.current;

    const handleScroll = () => {
      const containerScroll = container ? container.scrollTop : 0;
      const winScroll = typeof window !== 'undefined' ? window.scrollY : 0;
      const scrollPos = Math.max(containerScroll, winScroll);
      setIsVisible(scrollPos > 260);
    };

    handleScroll();
    if (container) {
      container.addEventListener('scroll', handleScroll, { passive: true });
    }
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
      window.removeEventListener('scroll', handleScroll);
    };
  }, [scrollContainerRef]);

  const scrollToTop = () => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
    const container = scrollContainerRef?.current;
    if (container && container.scrollTop > 0) {
      container.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } else {
      window.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    }
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      dir={isFa ? 'rtl' : 'ltr'}
      className={`fixed left-4 sm:left-6 z-40 h-11 px-3.5 rounded-full bg-slate-900/95 hover:bg-slate-800 active:scale-95 border border-amber-500/40 text-amber-300 hover:text-white shadow-xl shadow-black/60 backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold transition-all duration-200 animate-in fade-in cursor-pointer ${bottomOffsetClass}`}
      title={isFa ? 'بازگشت به ابتدای صفحه' : 'Back to top'}
    >
      <ArrowUp className="w-4 h-4 text-amber-400 shrink-0" />
      <span className="hidden xs:inline text-[11px]">{isFa ? 'بالای صفحه' : 'Top'}</span>
    </button>
  );
};
