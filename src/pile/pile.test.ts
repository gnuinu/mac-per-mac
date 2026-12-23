import { describe, expect, it } from 'vitest';
import { BURGER_RATIO, burgerSize, planPile } from './plan';
import { PileWorld, recordPile } from './world';

describe('planPile', () => {
  it('적으면 실제 개수 그대로 그린다', () => {
    expect(planPile(2.6)).toEqual({ shown: 2, per: 1 });
    expect(planPile(156)).toEqual({ shown: 156, per: 1 });
    expect(planPile(0.8)).toEqual({ shown: 0, per: 1 });
  });

  it('많으면 읽기 쉬운 수로 묶고 상한을 넘지 않는다', () => {
    for (const n of [161, 999, 12_345, 6_666_666, 1.28e11]) {
      const { shown, per } = planPile(n);
      expect(shown).toBeLessThanOrEqual(160);
      expect(shown).toBeGreaterThan(50);
      expect([1, 2, 5]).toContain(per / 10 ** Math.floor(Math.log10(per)));
      expect(Math.abs(shown * per - n) / n).toBeLessThan(0.01);
    }
  });
});

function settle(count: number, w: number, h: number) {
  const size = burgerSize(count, w, h);
  const world = new PileWorld(count, w / size, h / size, 7);
  let frames = 0;
  while (world.step() && frames < 900) frames++;
  return { world, frames, size };
}

describe('PileWorld', () => {
  it.each([1, 3, 24, 156])('%i개가 그림판 안에 쌓여 멈춘다', (count) => {
    const { world, frames, size } = settle(count, 340, 300);
    expect(frames).toBeLessThan(600);
    for (let i = 0; i < count; i++) {
      const x = world.pose[i * 3]!;
      const y = world.pose[i * 3 + 1]!;
      expect(x).toBeGreaterThan(0.2);
      expect(x).toBeLessThan(world.width - 0.2);
      expect(y).toBeGreaterThan(BURGER_RATIO / 2 - 0.15);
      expect(y * size).toBeLessThan(300);
    }
  });

  it('쌓인 버거가 서로 깊이 겹치지 않는다', () => {
    const { world } = settle(120, 340, 300);
    let deep = 0;
    for (let a = 0; a < 120; a++) {
      for (let b = a + 1; b < 120; b++) {
        const d = Math.hypot(
          world.pose[a * 3]! - world.pose[b * 3]!,
          world.pose[a * 3 + 1]! - world.pose[b * 3 + 1]!,
        );
        if (d < 0.6) deep++;
      }
    }
    expect(deep).toBe(0);
  });

  it('바닥이 열리면 전부 빠진다', () => {
    const { world } = settle(20, 340, 300);
    world.open = true;
    for (let i = 0; i < 90; i++) world.step();
    for (let i = 0; i < 20; i++) expect(world.pose[i * 3 + 1]!).toBeLessThan(0);
  });

  it('같은 씨앗이면 녹화가 같다', () => {
    const film = () => {
      const it = recordPile(new PileWorld(30, 8, 7, 3));
      for (;;) {
        const r = it.next();
        if (r.done) return r.value;
      }
    };
    expect(film().data).toEqual(film().data);
  });
});
