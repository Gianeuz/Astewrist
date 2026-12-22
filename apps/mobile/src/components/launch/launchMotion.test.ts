import { describe, expect, it } from 'vitest';
import { logoTransform } from './launchMotion';

describe('launch logo handoff', () => {
  it.each([
    { x: 16, y: 16, width: 34, height: 34 },
    { x: 16, y: 63, width: 34, height: 34 },
    { x: 327, y: 33, width: 34, height: 34 },
    { x: 64, y: 19, width: 28, height: 28 },
  ])('lands at the measured header rectangle $x, $y', (to) => {
    const from = { x: 131, y: 333, width: 128, height: 128 };
    const { x, y, scale } = logoTransform(from, to);
    expect(from.width * scale).toBe(to.width);
    expect(from.x + x + from.width * (1 - scale) / 2).toBe(to.x);
    expect(from.y + y + from.height * (1 - scale) / 2).toBe(to.y);
  });
});
