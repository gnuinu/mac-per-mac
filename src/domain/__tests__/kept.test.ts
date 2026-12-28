import { describe, expect, it } from 'vitest';
import type { CatalogItem } from '../types';
import { KEPT_LIMIT, isKept, parseKept, refreshKept, toggleKept, type Kept } from '../kept';

const item = (id: string | null, name: string, priceKRW: number): Kept => ({ id, name, priceKRW });

describe('담아 두기', () => {
  it('누르면 담고 다시 누르면 뺀다', () => {
    const coffee = item('americano', '아메리카노', 4700);
    const once = toggleKept([], coffee);
    expect(isKept(once, coffee)).toBe(true);
    // 값이 바뀌어도 같은 항목이면 같은 것으로 본다
    expect(toggleKept(once, item('americano', '아메리카노', 5000))).toEqual([]);
  });
  it('직접 넣은 금액은 이름과 값이 모두 같아야 같은 것이다', () => {
    const a = item(null, '입력한 금액', 1000);
    expect(isKept([a], item(null, '입력한 금액', 2000))).toBe(false);
    expect(isKept([a], { ...a })).toBe(true);
  });
  it('가득 차면 먼저 담은 것부터 밀려난다', () => {
    let list: Kept[] = [];
    for (let i = 1; i <= KEPT_LIMIT + 2; i += 1) list = toggleKept(list, item(null, 'x', i));
    expect(list).toHaveLength(KEPT_LIMIT);
    expect(list[0]!.priceKRW).toBe(3);
  });
  it('저장된 글이 망가져도 견딘다', () => {
    expect(parseKept(null)).toEqual([]);
    expect(parseKept('{')).toEqual([]);
    expect(parseKept('{"a":1}')).toEqual([]);
    expect(parseKept('[null,{"name":"a"},{"name":"b","priceKRW":-1},{"name":"c","priceKRW":5}]')).toEqual([item(null, 'c', 5)]);
  });
  it('카탈로그 항목은 지금 이름과 값을 따른다', () => {
    const catalog = [{ id: 'a', name: 'New', priceKRW: 9 }] as CatalogItem[];
    expect(refreshKept([item('a', '옛 이름', 5), item('gone', '없어진 것', 7)], catalog)).toEqual([item('a', 'New', 9), item('gone', '없어진 것', 7)]);
  });
});
