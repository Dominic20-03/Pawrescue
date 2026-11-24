import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: (event?: any) => void;
  setTheme: (newTheme: Theme, event?: any) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'light',
  isDark: false,
  toggleTheme: () => {},
  setTheme: () => {}
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    try {
      const stored = localStorage.getItem('paw_theme') as Theme | null;
      if (stored === 'light' || stored === 'dark') return stored;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
    } catch {
      return 'light';
    }
  });

  const isDark = theme === 'dark';

  // Keep DOM class and localStorage synchronized
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('paw_theme', theme);
    } catch {}
  }, [theme]);

  function toggleTheme(event?: any) {
    const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';

    // Fallback if View Transitions API is unsupported or user prefers reduced motion
    const doc = document as any;
    if (
      typeof document === 'undefined' ||
      !doc.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const root = document.documentElement;
      root.classList.add('theme-transition');
      setThemeState(nextTheme);
      setTimeout(() => {
        root.classList.remove('theme-transition');
      }, 700);
      return;
    }

    // Determine ripple origin from button click coordinates
    let x = window.innerWidth / 2;
    let y = 0;
    if (event?.clientX !== undefined && event?.clientY !== undefined) {
      x = event.clientX;
      y = event.clientY;
    } else if (event?.currentTarget?.getBoundingClientRect) {
      const rect = event.currentTarget.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const transition = doc.startViewTransition(() => {
      const root = document.documentElement;
      if (nextTheme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      setThemeState(nextTheme);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 750,
          easing: 'cubic-bezier(0.25, 1, 0.35, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    });
  }

  function setTheme(newTheme: Theme, event?: any) {
    if (newTheme === theme) return;
    toggleTheme(event);
  }

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
