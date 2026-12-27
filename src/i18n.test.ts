import { describe, expect, it } from 'vitest';
import prices from '../public/data/prices.json';
import { WORDS } from './words';

const files = import.meta.glob(['./**/*.ts', './**/*.tsx', '!./**/*.test.*'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const used = new Set<string>();
for (const text of Object.values(files))
  for (const m of text.matchAll(/\b(?:t|tr)\(\s*'((?:[^'\\]|\\.)*)'/g)) used.add(m[1]!.replace(/\\n/g, '\n').replace(/\\(.)/g, '$1'));

describe('번역', () => {
  it('화면의 모든 말에 세 언어가 있다', () => {
    expect([...used].filter((k) => WORDS[k]?.length !== 3 || WORDS[k].some((v) => v === undefined))).toEqual([]);
  });
  it('값이 들어갈 자리가 원문과 같다', () => {
    const slots = (s: string) => [...new Set(s.match(/\{\d\}/g) ?? [])].sort().join();
    expect(Object.entries(WORDS).filter(([k, v]) => v.some((x) => slots(x) !== slots(k))).map(([k]) => k)).toEqual([]);
  });
  it('번역에 한글이 남지 않았고, 안 쓰는 말이 없다', () => {
    expect(Object.entries(WORDS).filter(([k, v]) => !used.has(k) || v.some((x) => /[가-힣]/.test(x))).map(([k]) => k)).toEqual([]);
  });
  it('물건과 나라의 이름, 메모에도 세 언어가 있다', () => {
    const rows: { id: string; note?: string; i18n?: Record<string, string[]> }[] = [...prices.catalog, ...prices.markets];
    const short = rows.filter((r) => ['en', 'ja', 'zh'].some((l) => {
      const v = r.i18n?.[l] ?? [];
      return v.length < (r.note ? 3 : 2) || v.some((x) => !x || /[가-힣]/.test(x));
    }));
    expect(short.map((r) => r.id)).toEqual([]);
  });
});
