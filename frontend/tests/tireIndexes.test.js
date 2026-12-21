import { describe, it, expect } from 'vitest';
import { getLoadIndexKg, getSpeedIndexKmh } from '../src/utils/tireIndexes.js';

describe('Standard tire load and speed index lookups', () => {
  it('resolves all Anexo A load indexes to exact kg values', () => {
    expect(getLoadIndexKg('82')).toBe(475);
    expect(getLoadIndexKg('84')).toBe(500);
    expect(getLoadIndexKg('88')).toBe(560);
    expect(getLoadIndexKg('91')).toBe(615);
    expect(getLoadIndexKg('92')).toBe(630);
    expect(getLoadIndexKg('94')).toBe(670);
    expect(getLoadIndexKg('98')).toBe(750);
    expect(getLoadIndexKg('102')).toBe(850);
    expect(getLoadIndexKg('104')).toBe(900);
  });

  it('resolves all Anexo A speed symbols to exact km/h values', () => {
    expect(getSpeedIndexKmh('S')).toBe(180);
    expect(getSpeedIndexKmh('T')).toBe(190);
    expect(getSpeedIndexKmh('H')).toBe(210);
    expect(getSpeedIndexKmh('V')).toBe(240);
    expect(getSpeedIndexKmh('W')).toBe(270);
    expect(getSpeedIndexKmh('Y')).toBe(300);
    expect(getSpeedIndexKmh('unknown')).toBeNull();
  });
});
