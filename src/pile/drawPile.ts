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
  ctx.save();
  if (ghost > 0) {
    ctx.globalAlpha = ghost;
    ctx.drawImage(img, x, y, w, h);
    ctx.globalAlpha = 1;
  }
  const edge = x + w * left;
  const bites = 4;
  const r = h / bites / 2;
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 4);
  ctx.lineTo(edge, y - 4);
  for (let i = 0; i < bites; i++) {
    ctx.arc(edge + r * 0.35, y + r * (2 * i + 1), r * 1.06, -Math.PI / 2, Math.PI / 2, true);
  }
  ctx.lineTo(edge, y + h + 4);
  ctx.lineTo(x - 4, y + h + 4);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, x, y, w, h);
  ctx.restore();
}
