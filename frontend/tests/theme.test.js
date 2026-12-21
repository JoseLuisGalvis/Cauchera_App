import { describe, it, expect, beforeEach } from 'vitest';
import { THEME_STORAGE_KEY, resolveInitialTheme } from '../src/context/ThemeContext.jsx';

describe('ThemeContext persistence and system preference', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('uses persisted theme from localStorage when valid', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    expect(resolveInitialTheme()).toBe('dark');

    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    expect(resolveInitialTheme()).toBe('light');
  });

  it('falls back to prefers-color-scheme when localStorage is empty', () => {
    window.matchMedia = () => ({ matches: true });
    expect(resolveInitialTheme()).toBe('dark');

    window.matchMedia = () => ({ matches: false });
    expect(resolveInitialTheme()).toBe('light');
  });
});
