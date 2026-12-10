import { Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const THEME_KEY = 'discipler-appearance';

export function useAppearance() {
  const [preference, setPreference] = useState<Theme | null>(() => {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  });
  const [system, setSystem] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  );
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setSystem(media.matches ? 'dark' : 'light');
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const theme = preference ?? system;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return {
    theme,
    toggle: () => {
      const next = theme === 'dark' ? 'light' : 'dark';
      setPreference(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // The appearance still changes when the browser restricts storage.
      }
    },
  };
}

export function ThemeButton({ theme, toggle }: ReturnType<typeof useAppearance>) {
  const label = theme === 'dark' ? 'Use light mode' : 'Use dark mode';
  return (
    <button className="brand-icon-button" type="button" onClick={toggle} aria-label={label} title={label}>
      {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}

export function BrandLockup() {
  return (
    <span className="brand-lockup">
      <span className="brand-crook" aria-hidden="true" />
      <span>Discipler</span>
    </span>
  );
}

export function ProductCredits() {
  return (
    <footer className="product-credits">
      <span><strong>Founder</strong> Edozie Onyeanusi</span>
      <span><strong>Product developers</strong> Edozie Onyeanusi and Max Oti Favour</span>
      <span><strong>Product designer</strong> King David Nwaeze</span>
    </footer>
  );
}
