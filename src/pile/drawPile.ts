import { bitten } from './bite';
import type { BurgerSprite } from './sprite';

/** 버거 하나를 가운데 좌표와 기울기로 그린다. 기울기는 반시계가 +다. */
export function drawBurger(
  ctx: CanvasRenderingContext2D,
  sprite: BurgerSprite,
  x: number,
  y: number,
  size: number,
  angle: number,
) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // 맞닿은 자리에 틈이 보이지 않게 사진을 아주 조금 크게 놓는다.
  const w = size * 1.05;
  const h = w * sprite.ratio;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  ctx.setTransform(dpr * c, -dpr * s, dpr * s, dpr * c, dpr * x, dpr * y);
  ctx.drawImage(sprite.pick(w * dpr), -w / 2, -h / 2, w, h);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/** 한 입 베어 문 버거. left는 남은 폭의 비율이고, 먹은 자리는 옅게 남긴다. */
export function drawBitten(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  left: number,
  ghost = 0.16,
) {
  if (ghost > 0) {
    ctx.save();
    ctx.globalAlpha *= ghost;
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
  }
  ctx.drawImage(bitten(img, left), x, y, w, h);
}
