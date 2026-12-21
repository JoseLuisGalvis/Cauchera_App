import { describe, it, expect } from 'vitest';
import { computeMovementDelta } from '../src/modules/inventory/inventory.service.js';
import { createMovementSchema } from '../src/modules/inventory/inventory.schemas.js';

describe('Inventory movement unit rules', () => {
  it('computes signed delta correctly for IN, OUT and ADJUST', () => {
    expect(computeMovementDelta('IN', 5)).toBe(5);
    expect(computeMovementDelta('OUT', 3)).toBe(-3);
    expect(computeMovementDelta('ADJUST', -2)).toBe(-2);
    expect(computeMovementDelta('ADJUST', 4)).toBe(4);
  });

  it('rejects unknown fields, zero quantities and negative IN/OUT', () => {
    expect(() =>
      createMovementSchema.parse({ type: 'IN', quantity: 0, reason: 'Restock' })
    ).toThrow();
    expect(() =>
      createMovementSchema.parse({ type: 'OUT', quantity: -2, reason: 'Damaged' })
    ).toThrow();
    expect(() =>
      createMovementSchema.parse({ type: 'IN', quantity: 2, reason: 'Restock', extra: true })
    ).toThrow();

    const parsed = createMovementSchema.parse({
      type: 'ADJUST',
      quantity: -1,
      reason: 'Cycle count adjustment',
    });
    expect(parsed).toEqual({ type: 'ADJUST', quantity: -1, reason: 'Cycle count adjustment' });
  });
});
