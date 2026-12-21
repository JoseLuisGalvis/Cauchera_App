import { describe, it, expect, beforeEach } from 'vitest';
import i18n, { LANGUAGE_STORAGE_KEY } from '../src/i18n/index.js';

describe('i18n configuration and D2 terminology', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await i18n.changeLanguage('es');
  });

  it('defaults to Spanish with "Cauchos" terminology and updates <html lang>', () => {
    expect(i18n.t('nav.products')).toBe('Cauchos');
    expect(document.documentElement.lang).toBe('es');
  });

  it('switches to English with "Tires" terminology and persists choice', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('nav.products')).toBe('Tires');
    expect(document.documentElement.lang).toBe('en');
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en');
  });
});
