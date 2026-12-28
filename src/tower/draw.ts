import { drawBitten } from '../pile/drawPile';
import type { BurgerSprite } from '../pile/sprite';
import { ALTITUDES, EARTH_RADIUS_CM, LANDMARK_ART, MOON } from './landmarks';
import { landmarkSprite } from './sprites';
import { t } from '../i18n';

export interface TowerScene {
  /** 쌓은 높이(cm)와 버거 하나의 높이. */
  stackCm: number;
  burgerCm: number;
  /** 밤이면 검은 장면에 섞이게 그린다. */
  night: boolean;
}

export interface Camera {
  /** 1cm가 몇 px인지. */
  scale: number;
  /** 탑이 서는 가로 위치와 땅의 세로 위치(px). */
  x: number;
  ground: number;
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** 다 물러났을 때의 배율. 탑 꼭대기와 바로 아래 비교 대상이 함께 들어와야 한다. */
export function finalScale(stackCm: number, w: number, h: number): number {
  const x = towerX(w);
  let scale = (h * 0.72) / Math.max(stackCm, 1);
  const beside = [...LANDMARK_ART].reverse().find((a) => a.cm <= stackCm * 1.001);
  if (beside && stackCm < 5_000_000) {
    scale = Math.min(scale, (w * 0.98 - x) / (beside.x + (beside.keep ?? beside.width / 2)));
  }
  return scale;
}

/** 탑의 가로 위치. 버거가 크게 보일 때는 왼쪽으로 잘리지 않게 밀어 준다. */
const towerX = (w: number, burgerPx = 0) => Math.max(46, Math.min(w * 0.2, 170), burgerPx * 0.56 + 14);

/** 1, 2, 5, 10, 20 …으로 올림. 읽기 쉬운 수로 묶는다. */
function niceCeil(n: number): number {
  const base = 10 ** Math.floor(Math.log10(n));
  for (const step of [1, 2, 5]) if (n <= base * step) return base * step;
  return base * 10;
}

/** t가 0이면 버거 코앞, 1이면 탑 전체. 그 사이는 배율이 같은 비로 줄어든다. */
export function cameraAt(t: number, stackCm: number, burgerCm: number, w: number, h: number): Camera {
  const end = finalScale(stackCm, w, h);
  const near = Math.max(end, Math.min(h / 5.2, 92) / burgerCm);
  const k = ease(clamp(t));
  const scale = Math.exp(mix(Math.log(near), Math.log(end), k));
  return {
    scale,
    x: towerX(w, burgerCm * scale),
    ground: h * 0.88,
  };
}

/** 화면에 들어온 높이에 따라 낮 하늘에서 우주로 넘어간다. */
function sky(ctx: CanvasRenderingContext2D, w: number, h: number, seenCm: number, night: boolean) {
  const space = clamp((Math.log10(seenCm) - 5.9) / 1.5);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  if (night) {
    g.addColorStop(0, '#000000');
    g.addColorStop(0.75, `rgb(${mix(16, 3, space)},${mix(20, 5, space)},${mix(38, 14, space)})`);
    g.addColorStop(1, `rgb(${mix(34, 6, space)},${mix(36, 10, space)},${mix(58, 26, space)})`);
  } else {
    const top = [mix(126, 5, space), mix(190, 8, space), mix(236, 24, space)];
    const low = [mix(226, 30, space), mix(241, 62, space), mix(250, 122, space)];
    g.addColorStop(0, `rgb(${top})`);
    g.addColorStop(1, `rgb(${low})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const stars = night ? 0.55 + space * 0.45 : space;
  if (stars > 0.02) {
    for (let i = 0; i < 90; i++) {
      const x = ((i * 7919) % 997) / 997;
      const y = ((i * 6101) % 983) / 983;
      ctx.globalAlpha = stars * (0.25 + ((i * 37) % 10) / 14) * (1 - y * 0.75);
      ctx.fillStyle = '#fff';
      ctx.fillRect(x * w, y * h, i % 9 === 0 ? 2 : 1.2, i % 9 === 0 ? 2 : 1.2);
    }
    ctx.globalAlpha = 1;
  }
  return space;
}

function tag(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, light: boolean, alpha: number, w: number, from = 0) {
  ctx.globalAlpha = alpha;
  const half = ctx.measureText(text).width / 2;
  const cx = clamp(x, from + half + 10, w - half - 10);
  ctx.fillStyle = light ? 'rgba(255,255,255,.82)' : 'rgba(29,29,31,.82)';
  // 뒤에 설산이 있어도 읽히게 하늘빛 테두리를 두른다.
  if (!light) {
    ctx.strokeStyle = 'rgba(226,241,250,.72)';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, cx, y);
  }
  ctx.fillText(text, cx, y);
  ctx.globalAlpha = 1;
}

let shade: HTMLCanvasElement | null = null;

/** 땅에 닿는 자리의 그림자. 없으면 떠 있는 것처럼 보인다. 한 번 만들어 늘려 쓴다. */
function contact(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, alpha: number) {
  if (!shade) {
    shade = document.createElement('canvas');
    shade.width = shade.height = 64;
    const c = shade.getContext('2d')!;
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.62)');
    g.addColorStop(0.45, 'rgba(0,0,0,.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(shade, x - width / 2, y - height / 2, width, height);
  ctx.globalAlpha = 1;
}

/** 묶음을 그릴 때 버거 하나의 최소 세로 크기. */
const MIN_TILE = 9;

export interface TowerInfo {
  /** 그림의 버거 하나가 대신하는 개수. */
  per: number;
  topY: number;
}

export function drawTower(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: TowerScene,
  cam: Camera,
  sprite: BurgerSprite,
  font: string,
  labels = 1,
  /** 오른쪽 위에 글 상자가 덮는 자리. 이름표가 그 밑에 깔리지 않게 왼쪽으로 민다. */
  cover: { left: number; bottom: number } | null = null,
): TowerInfo {
  const { scale, x, ground } = cam;
  const seen = ground / scale;
  const space = sky(ctx, w, h, seen, scene.night);
  const light = scene.night || space > 0.45;

  ctx.font = `600 13px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 높이 경계선. 이미 그어진 선과 너무 붙으면 건너뛴다.
  let lastLine = ground;
  for (const line of ALTITUDES) {
    const y = ground - line.cm * scale;
    const gap = lastLine - y;
    if (y < 30 || gap < 30) continue;
    lastLine = y;
    const alpha = clamp((gap - 30) / 30) * clamp((y - 30) / 30) * 0.9;
    ctx.globalAlpha = alpha * 0.45;
    ctx.strokeStyle = light ? '#fff' : '#1d1d1f';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.moveTo(x + 34, y + 0.5);
    ctx.lineTo(w, y + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'right';
    ctx.globalAlpha = alpha * labels;
    ctx.fillStyle = light ? 'rgba(255,255,255,.8)' : 'rgba(29,29,31,.8)';
    ctx.fillText(line.name, w - 14, y - 7);
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1;
  }

  const moonY = ground - MOON.cm * scale;
  if (moonY > -60) {
    const r = Math.max(9, MOON.radius * scale);
    const mx = Math.min(x + 96, w * 0.6);
    ctx.fillStyle = '#ece6d4';
    ctx.beginPath();
    ctx.arc(mx, moonY, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,112,92,.35)';
    for (const [dx, dy, q] of [[-0.3, -0.2, 0.26], [0.32, 0.12, 0.2], [-0.05, 0.42, 0.16]] as const) {
      ctx.beginPath();
      ctx.arc(mx + dx * r, moonY + dy * r, q * r, 0, Math.PI * 2);
      ctx.fill();
    }
    tag(ctx, t('달'), mx + r + 16, moonY + 5, true, labels, w);
  }

  // 땅. 멀리서 보면 지구의 둥근 가장자리가 된다.
  const earth = EARTH_RADIUS_CM * scale;
  const soil = scene.night
    ? space > 0.45 ? '#1f4f8c' : '#23262f'
    : space > 0.45 ? '#2f7fc4' : '#b9cf9c';
  ctx.fillStyle = soil;
  if (earth > w * 40) {
    if (space < 0.45) {
      const g = ctx.createLinearGradient(0, ground, 0, h);
      g.addColorStop(0, scene.night ? '#2b2e39' : '#c4d6a8');
      g.addColorStop(1, scene.night ? '#000000' : '#a3bd84');
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, ground, w, h - ground);
  } else {
    const r = Math.max(earth, 7);
    ctx.beginPath();
    ctx.arc(x, ground + r, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,205,255,.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  // 이름표가 탑 뒤로 숨지 않게 탑의 폭을 먼저 안다.
  const burgerWide = Math.max(scene.burgerCm * scale, MIN_TILE) / sprite.ratio;
  // 큰 것부터 뒤에 세운다. 배율이 맞지 않는 것은 그리지 않는다.
  for (let i = LANDMARK_ART.length - 1; i >= 0; i--) {
    const art = LANDMARK_ART[i]!;
    const px = art.cm * scale;
    if (px < 5 || (art.x - art.width / 2) * scale + x > w) continue;
    const picture = landmarkSprite(art, scene.night);
    if (!picture) continue;
    // 탑보다 높은 산은 멀리 있는 배경이라 하늘에 묻는다.
    const far = art.cm > 100_000 && art.cm > scene.stackCm ? 0.5 : 1;
    const alpha = clamp((px - 5) / 9) * far;
    const wide = px * picture.ratio;
    const cx = x + art.x * scale;
    // 산은 땅에서 솟은 것이라 그림자가 없다.
    if (art.cm < 100_000) contact(ctx, cx, ground, wide * 1.12, Math.min(wide * 0.16, 14), alpha);
    ctx.globalAlpha = alpha;
    ctx.drawImage(picture.pick(px * dpr), cx - wide / 2, ground - px, wide, px);
    ctx.globalAlpha = 1;
    const labelY = ground - px - 10;
    const shown = x + art.x * scale > w - 12 ? 0 : clamp((px - 58) / 8) * clamp((labelY - 16) / 26);
    const right = cover && labelY - 14 < cover.bottom ? cover.left : w;
    if (shown > 0) tag(ctx, `${art.name} ${art.tall}`, x + art.x * scale, labelY, light, shown * labels, right, x + burgerWide / 2);
  }

  // 탑
  const real = scene.burgerCm * scale;
  const group = real >= MIN_TILE ? 1 : niceCeil(MIN_TILE / real);
  const tile = real * group;
  const width = tile / sprite.ratio;
  const top = ground - scene.stackCm * scale;
  const img = sprite.pick(width * dpr);
  const step = tile;
  const first = Math.max(0, Math.floor((ground - h - 20) / step));
  const total = scene.stackCm / (scene.burgerCm * group);
  // 크게 보일 때는 남은 한 조각을 베어 문 버거로, 작을 때는 높이에 맞춰 자른다.
  const bitten = group === 1 && tile > 26;
  if (total > 0) contact(ctx, x, ground, width * 1.5, Math.min(width * 0.3, 26), 1);
  ctx.save();
  if (!bitten) {
    ctx.beginPath();
    ctx.rect(0, Math.max(top - 1, -tile), w, h);
    ctx.clip();
  }
  for (let i = first; i < Math.ceil(total - 0.02); i++) {
    const y = ground - (i + 1) * step;
    if (y > h) continue;
    if (y < -tile * 2) break;
    // 반듯하면 기둥으로 보인다. 층마다 살짝 어긋나게.
    const sway = Math.sin(i * 2.399) * width * 0.045;
    const left = total - i;
    if (bitten && left < 0.98) {
      drawBitten(ctx, img, x - width / 2 + sway, y - tile * 0.04, width, tile * 1.1, left, 0);
    } else ctx.drawImage(img, x - width / 2 + sway, y - tile * 0.04, width, tile * 1.1);
  }
  ctx.restore();
  return { per: group, topY: top };
}
