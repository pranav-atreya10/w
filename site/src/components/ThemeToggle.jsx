import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

// The page's theme is set before first paint by a small script in the HTML head
// (saved choice, else the system setting). This button flips it and saves it.
const COLORS = { dark: '#05070d', light: '#f6f8fc' };

export default function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  const next = theme === 'dark' ? 'light' : 'dark';

  const flip = () => {
    document.documentElement.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[next]);
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* private mode: the switch still works for this visit */
    }
    setTheme(next);
  };

  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}
