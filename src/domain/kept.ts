import type { CatalogItem } from './types';

/** 견주려고 담아 둔 것. 카탈로그 항목이면 id 를 함께 적어 이름과 값이 데이터를 따라간다. */
export interface Kept {
  id: string | null;
  name: string;
  priceKRW: number;
}

/** 이보다 많으면 막대가 견주는 그림이 아니라 긴 목록이 된다. */
export const KEPT_LIMIT = 8;

const same = (a: Kept, b: Kept) => (a.id !== null || b.id !== null ? a.id === b.id : a.name === b.name && a.priceKRW === b.priceKRW);

export function isKept(list: readonly Kept[], item: Kept): boolean {
  return list.some((entry) => same(entry, item));
}

/** 담겨 있으면 빼고, 없으면 끝에 담는다. 가득 차면 가장 먼저 담은 것이 밀려난다. */
export function toggleKept(list: readonly Kept[], item: Kept): Kept[] {
  if (isKept(list, item)) return list.filter((entry) => !same(entry, item));
  return [...list, item].slice(-KEPT_LIMIT);
}

/** 저장해 둔 글을 읽는다. 모양이 틀린 것은 조용히 버린다. */
export function parseKept(raw: string | null): Kept[] {
  try {
    const list: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(list)) return [];
    return list
      .filter((v): v is Kept => typeof v === 'object' && v !== null && typeof v.name === 'string' && v.name !== '' && Number.isFinite(v.priceKRW) && v.priceKRW > 0)
      .map((v) => ({ id: typeof v.id === 'string' ? v.id : null, name: v.name, priceKRW: v.priceKRW }))
      .slice(-KEPT_LIMIT);
  } catch {
    return [];
  }
}

/** 카탈로그에 있는 항목은 지금 이름과 값으로 바꾼다. */
export function refreshKept(list: readonly Kept[], catalog: readonly CatalogItem[]): Kept[] {
  return list.map((entry) => {
    const item = entry.id === null ? undefined : catalog.find((c) => c.id === entry.id);
    return item ? { id: item.id, name: item.name, priceKRW: item.priceKRW } : entry;
  });
}
