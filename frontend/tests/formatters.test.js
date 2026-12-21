import { describe, it, expect } from 'vitest';
import { formatPrice } from '../src/utils/formatPrice.js';
import { formatTireSize } from '../src/utils/formatTireSize.js';

describe('Price and tire size formatters', () => {
  it('formats ARS currency using es-AR locale', () => {
    const formatted = formatPrice(198000);
    expect(formatted).toContain('198.000');
    expect(formatted).toContain('$');
  });

  it('formats standard metric tire size designations', () => {
    expect(
      formatTireSize({
        width: 205,
        profile: 55,
        rimDiameter: 16,
        construction: 'R',
        loadIndex: '91',
        speedIndex: 'V',
      })
    ).toBe('205/55 R16 91V');
  });
});
