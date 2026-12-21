import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const CORE_ROUTES = [
  { name: 'Home', path: '/' },
  { name: 'Catalog', path: '/productos' },
  { name: 'ProductDetail', path: '/cauchos/bridgestone-turanza-er300-205-55-r16-91v' },
  { name: 'Checkout', path: '/checkout' },
  { name: 'Withdrawal', path: '/arrepentimiento' },
  { name: 'Terms', path: '/terminos' },
];

test.describe('Mi Caucho — E2E Storefront, Keyboard, Persistence & WCAG 2.1 AA', () => {
  test('Scenario 9: Theme, language and cart persist across reload + CookieBanner persists', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    // Demo banner and Withdrawal button visible from Home (Gate E10)
    await expect(page.locator('.demo-banner')).toBeVisible();
    await expect(page.locator('a[href="/arrepentimiento"]').first()).toBeVisible();

    // Cookie banner shown on first visit and persists dismissal
    const cookieBanner = page.locator('aside[role="region"]');
    await expect(cookieBanner).toBeVisible();
    await cookieBanner.getByRole('button').click();
    await expect(cookieBanner).toBeHidden();

    // Navigate to catalog with tolerant search and add a tire to cart
    await page.goto('/productos?q=205%2055%2016');
    await expect(page.locator('a[href^="/cauchos/"]').first()).toBeVisible();
    await page.locator('a[href^="/cauchos/"]').first().click();
    await expect(page).toHaveURL(/\/cauchos\//);

    // Add to cart (first visible button — works on both mobile and desktop)
    const addBtn = page.getByRole('button', { name: /Agregar al carrito|Add to cart/i }).first();
    await expect(addBtn).toBeVisible();
    await addBtn.click();

    // Close cart offcanvas if open
    const closeCartBtn = page.locator('.offcanvas .btn-close');
    if (await closeCartBtn.isVisible()) {
      await closeCartBtn.click();
    }

    // Switch language (ES <-> EN) and toggle theme (light <-> dark)
    const initialLang = await page.locator('html').getAttribute('lang');
    const expectedLang = initialLang === 'en' ? 'es' : 'en';
    const initialTheme = await page.locator('html').getAttribute('data-bs-theme');
    const expectedTheme = initialTheme === 'dark' ? 'light' : 'dark';

    await page.locator('header button', { hasText: /^(es|en)$/i }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);

    await page
      .locator('header button[aria-label*="mode"], header button[aria-label*="tema"]')
      .first()
      .click();
    await expect(page.locator('html')).toHaveAttribute('data-bs-theme', expectedTheme);

    // Reload and verify cart, language, theme & cookie banner state all persisted
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', expectedLang);
    await expect(page.locator('html')).toHaveAttribute('data-bs-theme', expectedTheme);
    await expect(page.locator('aside[role="region"]')).toBeHidden();
    await expect(page.locator('header .cart-badge-pulse')).toHaveText('1');

    // Navigate to Checkout and verify form & pickup card without horizontal overflow
    await page.goto('/checkout');
    await expect(page.locator('input[name="firstName"]')).toBeVisible();
    await expect(page.locator('input[name="dni"]')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(overflow).toBe(false);
  });

  test('Scenario 10: Keyboard-only navigation reaches interactive links and buttons cleanly', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const focusedTags = [];
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab');
      const info = await page.evaluate(() => {
        const el = document.activeElement;
        return el ? { tag: el.tagName, text: (el.textContent || '').trim().slice(0, 30) } : null;
      });
      if (info) focusedTags.push(info.tag);
    }

    expect(focusedTags.some((t) => t === 'A' || t === 'BUTTON')).toBe(true);

    // Navigate to Withdrawal page via keyboard Enter after focusing link
    const withdrawalLink = page.locator('main a[href="/arrepentimiento"]').first();
    await withdrawalLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/arrepentimiento/);
    await expect(page.locator('#withdrawal-order-code')).toBeVisible();
  });

  test('WCAG 2.1 AA accessibility audit (axe-core): 0 serious or critical violations in Light and Dark themes', async ({
    page,
  }) => {
    for (const theme of ['light', 'dark']) {
      await page.goto('/');
      await page.evaluate((t) => {
        window.localStorage.setItem('micaucho_theme', t);
        window.localStorage.setItem('mi_caucho_cookies_ack', '1');
      }, theme);
      await page.reload();
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);

      for (const route of CORE_ROUTES) {
        await page.goto(route.path);
        await page.waitForLoadState('networkidle');

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
          .analyze();

        const severe = results.violations.filter(
          (v) => v.impact === 'critical' || v.impact === 'serious'
        );

        expect(
          severe,
          `${route.name} (${theme}) axe serious/critical violations: ${JSON.stringify(
            severe.map((v) => ({
              id: v.id,
              impact: v.impact,
              help: v.help,
              nodes: v.nodes.map((n) => n.html),
            }))
          )}`
        ).toEqual([]);
      }
    }
  });
});
