import {
  formatCalories,
  formatHeight,
  formatKoreanNumber,
  formatWon,
  formatWorkTime,
} from '../domain/format';
import type { BigMacResult } from '../domain/types';
import { drawBitten } from '../pile/drawPile';
import { burgerSize, planPile } from '../pile/plan';
import { loadBurger } from '../pile/sprite';
import { PileWorld } from '../pile/world';
import { t } from '../i18n';

/**
 * 공유 카드 Canvas 렌더러. React를 모르고, DOM에서는 canvas만 만진다.
 *
 * 웹폰트를 쓰지 않기 때문에 폰트 로딩을 기다릴 필요가 없다 —
 * 시스템 스택으로 바로 그린다.
 */

export interface CardInput {
  subject: string;
  priceKRW: number;
  bigMacPriceKRW: number;
  /** 기준 나라 이름. 기본 나라면 생략된다. */
  marketName?: string;
  result: BigMacResult;
  /** "추정치" 같은 꼬리표. 없으면 생략. */
  badge?: string;
}

const WIDTH = 1080;
const HEIGHT = 1350;
const PAD = 84;
/** 버거 더미가 차지하는 아래쪽 높이. */
const PILE_HEIGHT = 560;
/** 카드를 만드는 동안 화면이 멈칫하지 않을 만큼만 그린다. */
const CARD_MAX = 100;

const PAPER = '#ffffff';
const INK = '#1d1d1f';
const MUTED = '#6e6e73';

const SANS =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

/** 폭을 넘으면 글자를 줄여서라도 한 줄에 넣는다. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, max: number): number {
  let px = size;
  do {
    ctx.font = `${weight} ${px}px ${SANS}`;
    if (ctx.measureText(text).width <= max) break;
    px -= 2;
  } while (px > 24);
  return px;
}

export async function renderCard(input: CardInput): Promise<HTMLCanvasElement> {
  const sprite = await loadBurger();
  const { result } = input;
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d 컨텍스트를 만들 수 없습니다');

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.imageSmoothingQuality = 'high';
  ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = '-0.03em';

  const inner = WIDTH - PAD * 2;

  // 무엇을 얼마에
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fit(ctx, input.subject, 700, 60, inner);
  ctx.fillText(input.subject, PAD, 142);
  ctx.fillStyle = MUTED;
  ctx.font = `400 38px ${SANS}`;
  ctx.fillText(input.badge ? `${formatWon(input.priceKRW)}, ${input.badge}` : formatWon(input.priceKRW), PAD, 200);

  // 주인공: 큰 숫자. 첫 화면 제목과 같은 구운 빵 색이다.
  const whole = result.wholeCount;
  const headline = whole > 0 ? t('빅맥 {0}개', formatKoreanNumber(whole)) : t('빅맥 한 개도 안 돼요');
  const size = fit(ctx, headline, 800, 190, inner);
  const toast = ctx.createLinearGradient(PAD, 0, PAD + ctx.measureText(headline).width, 0);
  toast.addColorStop(0, '#c26a16');
  toast.addColorStop(0.55, '#e59a2f');
  toast.addColorStop(1, '#f3b63c');
  ctx.fillStyle = toast;
  ctx.fillText(headline, PAD - size * 0.04, 270 + size * 0.86);

  // 쌓고, 먹고, 버는 이야기
  const height = formatHeight(result.stackHeightCm);
  const work = formatWorkTime(result.workHours);
  const facts: readonly (readonly [string, string])[] = [
    [t('쌓으면'), `${height.value}, ${height.analogy}`],
    [t('다 먹으면'), formatCalories(result.calories)],
    [t('벌려면'), t('최저시급으로 {0}', work.text)],
  ];
  let y = 540;
  for (const [label, value] of facts) {
    ctx.fillStyle = MUTED;
    ctx.font = `400 34px ${SANS}`;
    ctx.fillText(label, PAD, y);
    ctx.fillStyle = INK;
    fit(ctx, value, 600, 40, inner - 190);
    ctx.fillText(value, PAD + 190, y);
    y += 66;
  }

  // 버거 더미. 화면의 더미와 같은 물리로 쌓아 카드 바닥에 깐다.
  const { shown, per } = planPile(whole, CARD_MAX);
  const floor = HEIGHT - 86;
  if (shown > 0) {
    const px = burgerSize(shown, WIDTH, PILE_HEIGHT);
    const world = new PileWorld(shown, WIDTH / px, PILE_HEIGHT / px, shown * 31 + 7, 1.8);
    while (world.step());
    const w = px * 1.05;
    const h = w * sprite.ratio;
    const img = sprite.pick(w);
    for (let i = 0; i < shown; i++) {
      ctx.save();
      ctx.translate(world.pose[i * 3]! * px, floor - world.pose[i * 3 + 1]! * px);
      ctx.rotate(-world.pose[i * 3 + 2]!);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      ctx.restore();
    }
  } else if (result.count > 0) {
    const w = 460;
    drawBitten(ctx, sprite.pick(w), WIDTH / 2 - w / 2, floor - w * sprite.ratio, w, w * sprite.ratio, result.count);
  }

  // 나라를 바꾼 채로 공유한 이미지가 한국 기준처럼 보이면 안 된다.
  ctx.fillStyle = INK;
  ctx.fillRect(0, floor, WIDTH, HEIGHT - floor);
  ctx.letterSpacing = '0px';
  ctx.font = `600 28px ${SANS}`;
  ctx.fillStyle = '#fff';
  ctx.fillText(t('빅맥계산기'), PAD, floor + 54);
  ctx.textAlign = 'right';
  ctx.font = `400 26px ${SANS}`;
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  const basis = t('{0}한 개 {1}', input.marketName ? t('{0} 기준 ', input.marketName) : '', formatWon(input.bigMacPriceKRW));
  ctx.fillText(
    per > 1 ? t('그림의 하나가 {0}개, {1}', formatKoreanNumber(per), basis) : basis,
    WIDTH - PAD,
    floor + 54,
  );

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('이미지를 만들지 못했습니다'));
    }, 'image/png');
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
