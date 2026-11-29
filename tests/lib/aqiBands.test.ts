import { describe, expect, it } from 'vitest';
import { getAqiBand, normalizeAqiValue } from '../../src/lib/aqiBands.ts';

describe('aqiBands', () => {
  it('maps every official CPCB boundary accurately', () => {
    expect(getAqiBand(0).id).toBe('good');
    expect(getAqiBand(50).id).toBe('good');
    expect(getAqiBand(51).id).toBe('satisfactory');
    expect(getAqiBand(100).id).toBe('satisfactory');
    expect(getAqiBand(101).id).toBe('moderate');
    expect(getAqiBand(200).id).toBe('moderate');
    expect(getAqiBand(201).id).toBe('poor');
    expect(getAqiBand(300).id).toBe('poor');
    expect(getAqiBand(301).id).toBe('very_poor');
    expect(getAqiBand(400).id).toBe('very_poor');
    expect(getAqiBand(401).id).toBe('severe');
    expect(getAqiBand(500).id).toBe('severe');
    expect(getAqiBand(501).id).toBe('severe');
  });

  it('handles negative, NaN, and non-finite inputs safely', () => {
    expect(normalizeAqiValue(-1)).toBe(0);
    expect(normalizeAqiValue(Number.NaN)).toBe(0);
    expect(normalizeAqiValue(Number.POSITIVE_INFINITY)).toBe(0);
    expect(getAqiBand(-1).id).toBe('good');
    expect(getAqiBand(Number.NaN).id).toBe('good');
  });

  it('pairs every band with an explicit non-color icon', () => {
    expect(getAqiBand(25).icon).toBe('leaf');
    expect(getAqiBand(75).icon).toBe('check');
    expect(getAqiBand(150).icon).toBe('alert');
    expect(getAqiBand(250).icon).toBe('mask');
    expect(getAqiBand(350).icon).toBe('shield');
    expect(getAqiBand(450).icon).toBe('hazard');
  });
});
