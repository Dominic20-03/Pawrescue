import React, { useLayoutEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';

interface PageTransitionProps {
  children: ReactNode;
  pageKey: string;
}

export default function PageTransition({ children, pageKey }: PageTransitionProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    // Kill any existing animations on this element to prevent conflicts
    gsap.killTweensOf(el);
    gsap.killTweensOf(el.children);

    // GSAP page entrance transition
    const ctx = gsap.context(() => {
      // Main page container fade + slide up
      gsap.fromTo(
        el,
        {
          opacity: 0,
          y: 16,
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: 'power2.out',
        }
      );

      // Stagger immediate direct children if there are multiple sections
      const directChildren = el.children;
      if (directChildren.length > 1) {
        gsap.fromTo(
          directChildren,
          {
            opacity: 0,
            y: 12,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.45,
            stagger: 0.06,
            ease: 'power2.out',
            delay: 0.05,
          }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, [pageKey]);

  return (
    <div ref={containerRef} className="w-full">
      {children}
    </div>
  );
}
