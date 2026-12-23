import { describe, expect, it } from 'vitest';
import { LANDMARK_ART, landmarksNear } from '../landmarks';

describe('비교 대상', () => {
  it('낮은 것부터 서고, 이웃한 산 밑자락 말고는 서로 겹치지 않는다', () => {
    for (let i = 1; i < LANDMARK_ART.length; i++) {
      const a = LANDMARK_ART[i - 1]!;
      const b = LANDMARK_ART[i]!;
      expect(b.cm).toBeGreaterThan(a.cm);
      if (b.id !== 'everest') expect(b.x - b.width / 2).toBeGreaterThan(a.x + a.width / 2);
    }
  });

  it('탑 옆에 보일 것만 고른다. 바로 위의 하나까지다', () => {
    const ids = (cm: number) => landmarksNear(cm).map((art) => art.id);
    expect(ids(100)).toEqual(['person']);
    expect(ids(1_330)).toEqual(['person', 'giraffe', 'apartment']);
    expect(ids(50_000_000)).toHaveLength(LANDMARK_ART.length);
  });
});
