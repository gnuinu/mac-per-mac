import { useEffect, useRef, type PointerEvent } from 'react';
import { formatKoreanNumber } from '../domain/format';
import { useBurgerSprite } from '../hooks/useBurgerSprite';
import { useCanvasSize } from '../hooks/useCanvasSize';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { drawBitten, drawBurger } from './drawPile';
import { burgerSize, MAX_SHOWN, planPile } from './plan';
import { PileWorld } from './world';
import styles from './PileStage.module.css';
import { t } from '../i18n';

interface Props {
  /** 빅맥 개수. 소수면 한 개가 안 되는 몫도 안다. */
  count: number;
}

interface Pile {
  world: PileWorld;
  size: number;
}

/** 금액을 치는 동안 숫자마다 쏟아지지 않게 손이 멈추기를 기다린다. */
const TYPING_MS = 260;

/** 개수만큼 버거가 쏟아져 쌓인다. 더미를 누르면 튀어 오른다. */
export function PileStage({ count }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(ref);
  const sprite = useBurgerSprite();
  const reduced = useReducedMotion();
  const piles = useRef<Pile[]>([]);
  const wake = useRef<() => void>(() => undefined);
  // 움직임을 줄인 사람에게는 쌓인 모습만 바로 보인다. 한 번에 계산하므로 적게 그린다.
  const plan = planPile(count, reduced ? 60 : MAX_SHOWN);
  const { shown } = plan;
  // 한 개도 못 사면 살 수 있는 만큼만 남은 버거를 놓는다.
  const bite = shown === 0 && count > 0 ? count : 0;

  useEffect(() => {
    if (!size || !sprite) return;
    const { ctx, w, h } = size;
    let frame = 0;
    let onScreen = true;
    let before = 0;
    let owed = 0;

    const paint = () => {
      ctx.clearRect(0, 0, w, h);
      for (const { world, size: px } of piles.current) {
        const { pose } = world;
        for (let i = 0; i < world.count; i++) {
          if (world.startAt[i]! > world.time) break;
          const y = h - 6 - pose[i * 3 + 1]! * px;
          if (y < -px || y > h + px) continue;
          drawBurger(ctx, sprite, pose[i * 3]! * px, y, px, pose[i * 3 + 2]!);
        }
      }
      if (bite > 0) paintBite(ctx, w, h, bite);
    };

    const paintBite = (c: CanvasRenderingContext2D, cw: number, ch: number, left: number) => {
      const px = Math.min(ch * 0.62, cw * 0.5);
      const img = sprite.pick(px * 2);
      const bh = px * sprite.ratio;
      drawBitten(c, img, cw / 2 - px / 2, ch - bh - 8, px, bh, left);
    };

    const tick = (now: number) => {
      frame = 0;
      if (!onScreen) return;
      owed = Math.min(owed + (before ? now - before : 16.7), 50);
      before = now;
      while (owed >= 16) {
        owed = Math.max(0, owed - 16.67);
        for (const { world } of piles.current) if (world.moving) world.step();
      }
      piles.current = piles.current.filter(({ world }) => {
        if (!world.open) return true;
        for (let i = 0; i < world.count; i++) if (world.pose[i * 3 + 1]! > -1) return true;
        return false;
      });
      paint();
      if (piles.current.some(({ world }) => world.moving)) frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame || !onScreen) return;
      before = 0;
      owed = 16.7;
      frame = requestAnimationFrame(tick);
    };
    wake.current = start;

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      if (onScreen) start();
    });
    observer.observe(ctx.canvas);

    const pour = () => {
      for (const { world } of piles.current) world.open = true;
      if (shown > 0) {
        const px = burgerSize(shown, w, h);
        const world = new PileWorld(shown, w / px, h / px, shown * 31 + 7);
        if (reduced) {
          piles.current = [];
          while (world.step());
        }
        piles.current.push({ world, size: px });
      }
      paint();
      start();
    };
    start();
    const timer = window.setTimeout(pour, piles.current.length > 0 ? TYPING_MS : 0);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      observer.disconnect();
      wake.current = () => undefined;
    };
  }, [size, sprite, shown, plan.per, bite, reduced]);

  function poke(event: PointerEvent<HTMLCanvasElement>) {
    if (!size) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    for (const { world, size: px } of piles.current) {
      if (!world.open) world.poke(x / px, (size.h - 6 - y) / px);
    }
    wake.current();
  }

  return (
    <figure className={styles.wrap}>
      <canvas
        ref={ref}
        className={styles.canvas}
        role="img"
        aria-label={t('빅맥 {0}개가 쌓인 그림', formatKoreanNumber(Math.floor(count)))}
        onPointerDown={poke}
      />
      <span className={styles.veil} />
      {plan.per > 1 ? (
        <figcaption className={styles.legend}>
          {t('그림의 버거 하나가 빅맥 {0}개', formatKoreanNumber(plan.per))}
        </figcaption>
      ) : null}
    </figure>
  );
}
