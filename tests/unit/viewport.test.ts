import { describe, expect, it } from 'vitest';
import { FIELD, fitField, screenToField } from '../../src/core/viewport';

describe('fitField', () => {
  it('wypełnia ekran 16:10 bez marginesów', () => {
    expect(fitField(1280, 800)).toEqual({ scale: 0.8, offsetX: 0, offsetY: 0 });
  });

  it('wyśrodkowuje boisko na szerszym ekranie', () => {
    expect(fitField(2000, 1000)).toEqual({ scale: 1, offsetX: 200, offsetY: 0 });
  });
});

describe('screenToField', () => {
  it('zamienia środek ekranu na środek boiska', () => {
    const point = screenToField(fitField(1920, 1080), 960, 540);
    expect(point.x).toBeCloseTo(FIELD.width / 2);
    expect(point.y).toBeCloseTo(FIELD.height / 2);
  });
});
