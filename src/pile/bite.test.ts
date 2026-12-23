import { describe, expect, it } from 'vitest';
import { biteShape } from './bite';

const heights = Array.from({ length: 100 }, (_, i) => (i + 0.5) / 100);

describe('biteShape', () => {
  it.each([0.1, 0.3, 0.5, 0.63, 0.8, 0.95])('%f만큼 남긴 폭의 평균이 그 몫과 거의 같다', (left) => {
    const { outer } = biteShape(left);
    const mean = heights.reduce((sum, y) => sum + outer(y), 0) / heights.length;
    expect(Math.abs(mean - left)).toBeLessThan(0.03);
  });

  it.each([0.1, 0.5, 0.95])('%f에서 껍질이 끊긴 선은 베어 문 끝보다 안쪽이다', (left) => {
    const { inner, outer } = biteShape(left);
    for (const y of heights) expect(inner(y)).toBeLessThan(outer(y) + 0.02);
  });

  it('옆으로 가시처럼 튀어나오지 않는다', () => {
    const { outer } = biteShape(0.63);
    for (const y of heights.slice(1)) expect(Math.abs(outer(y) - outer(y - 0.01))).toBeLessThan(0.05);
  });
});
