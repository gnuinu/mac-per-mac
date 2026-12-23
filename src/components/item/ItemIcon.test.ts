import { describe, expect, it } from 'vitest';
import { FALLBACK_PRICE_DATA } from '../../domain/fallback';
import { artNameFor } from './ItemIcon';

describe('artNameFor', () => {
  it('카탈로그의 모든 항목에 그림이 있다', () => {
    for (const item of FALLBACK_PRICE_DATA.catalog) expect(artNameFor(item)).toBeTruthy();
  });
  it('모르는 항목은 갈래의 그림을 쓴다', () => {
    expect(artNameFor({ id: 'new-thing', category: '탈것' })).toBe('car');
  });
});
