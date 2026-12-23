/**
 * 한 입 베어 문 버거. 사진의 오른쪽을 이빨 자국대로 들어내고 드러난 속을 보인다.
 *
 * 가장자리만 오려 내면 종이를 자른 것처럼 보인다. 앞쪽 껍질이 끊긴 선과 그 너머
 * 단면을 따로 두어야 베어 문 것으로 읽힌다. 단면의 고기와 채소는 사진을 그대로 잇고
 * 빵만 하얀 속살로 바꾼다.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(0, 1, x - ix);
  const fy = smooth(0, 1, y - iy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * fx;
  const low = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * fx;
  return top + (low - top) * fy;
}

/** 이빨 하나하나가 남긴 오목한 자국. 간격이 조금씩 다르고 사이가 살짝 솟는다. */
function teeth(y: number, count: number, phase: number): number {
  const at = y * count + phase + Math.sin(y * 5.1 + phase * 3) * 0.3;
  return Math.sqrt(Math.sin(at * Math.PI) ** 2 + 0.02);
}

/** 사진 속 윗빵의 윤곽. 가로 x에서 빵이 시작하는 높이. */
const dome = (x: number) => 0.012 + 0.29 * (1 - Math.sqrt(Math.max(0, 1 - ((x - 0.5) / 0.475) ** 2)));

/** 모서리를 둥글리는 정도. t는 끝에서 잰 거리로 0이면 끝, 1이면 둥근 구간을 벗어난다. */
const round = (t: number) => 1 - Math.sqrt(1 - (1 - clamp(t)) ** 2);

export interface Bite {
  /** 높이 y(0은 꼭대기, 1은 바닥)에서 남은 폭의 끝. */
  outer(y: number): number;
  /** 앞쪽 껍질이 끊기는 자리. 여기부터 outer까지가 드러난 속이다. */
  inner(y: number): number;
}

/** left는 남은 폭의 비율. 높이마다 들쭉날쭉해도 평균은 left와 거의 같다. */
export function biteShape(left: number): Bite {
  const gone = 1 - left;
  const depth = Math.min(0.17, left * 0.5, gone * 1.2);
  const mark = Math.min(0.036, gone * 0.25, left * 0.16);
  const curve = (y: number) => depth * (2 * y - 0.94) ** 2 - mark * teeth(y, 4.7, 0.25);
  let sum = 0;
  for (let i = 0; i < 100; i++) sum += curve((i + 0.5) / 100);
  const base = left - sum / 100;
  let top = 0;
  while (top < 0.4 && dome(base + curve(top)) > top) top += 0.004;
  const corner = Math.min(0.055, left * 0.25);
  const outer = (y: number) =>
    base + curve(y) - corner * (round((y - top) / 0.075) + 0.8 * round((0.985 - y) / 0.05));
  const face = 0.13 * clamp(left / 0.4) * clamp(gone / 0.25);
  return {
    outer,
    inner: (y) => outer(y) - face * (0.62 + 0.38 * (1 - (2 * y - 1) ** 2)) + mark * (teeth(y, 5.6, 0.7) - 0.6),
  };
}

type Rgb = readonly [number, number, number];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const CRUMB: Rgb = [252, 236, 200];
const PORE: Rgb = [226, 190, 132];
const CRUST: Rgb = [190, 108, 40];

/** 이 자리가 빵이면 1, 고기나 채소면 0. 높이는 사진 속 재료의 자리다. */
function breadAt(x: number, y: number): number {
  const v = y + (noise(x * 26, y * 12) - 0.5) * 0.02;
  const middle = smooth(0.572, 0.584, v) * (1 - smooth(0.668, 0.676, v));
  return Math.max(1 - smooth(0.362, 0.37, v), middle, smooth(0.868, 0.88, v));
}

/** 빵 속살. 큰 구멍과 잔 구멍이 섞이고 겉은 얇게 구워져 있다. */
function crumb(x: number, y: number): Rgb {
  const pores =
    smooth(0.58, 0.82, noise(x * 38 + 5, y * 44)) * 0.55 +
    smooth(0.5, 0.85, noise(x * 85 + 7, y * 95)) * 0.4 +
    (noise(x * 190, y * 190) - 0.5) * 0.24;
  const crust = Math.max(1 - smooth(0.008, 0.024, y - dome(x)), smooth(0.962, 0.982, y));
  return mix(mix(CRUMB, PORE, clamp(pores)), CRUST, crust);
}

const cache = new WeakMap<HTMLCanvasElement, Map<number, HTMLCanvasElement>>();

/** 이 그림을 left만큼 남기고 베어 문 그림. 같은 크기와 같은 몫이면 다시 만들지 않는다. */
export function bitten(img: HTMLCanvasElement, left: number): HTMLCanvasElement {
  const key = Math.round(clamp(left, 0.06, 0.96) * 50) / 50;
  let made = cache.get(img);
  if (!made) cache.set(img, (made = new Map()));
  let canvas = made.get(key);
  if (!canvas) made.set(key, (canvas = carve(img, key)));
  return canvas;
}

function carve(img: HTMLCanvasElement, left: number): HTMLCanvasElement {
  const { width: w, height: h } = img;
  const shape = biteShape(left);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const image = ctx.getImageData(0, 0, w, h);
  const { data } = image;
  for (let py = 0; py < h; py++) {
    const y = (py + 0.5) / h;
    const from = shape.inner(y);
    const to = shape.outer(y);
    for (let px = Math.max(0, Math.floor((from - 0.02) * w)); px < w; px++) {
      const x = (px + 0.5) / w;
      const at = (py * w + px) * 4;
      const cut = clamp((to - x) * w + 0.5);
      if (cut === 0 || data[at + 3] === 0) {
        data[at + 3] = 0;
        continue;
      }
      const open = clamp((x - from) * w + 0.5);
      if (open > 0) {
        const photo: Rgb = [data[at]!, data[at + 1]!, data[at + 2]!];
        const bread = breadAt(x, y);
        const color = mix(photo, crumb(x, y), bread);
        const deep = clamp((x - from) / Math.max(0.001, to - from));
        // 껍질 바로 뒤는 그늘지고 바깥으로 나올수록 밝다. 끝은 다시 살짝 돌아 어둡다.
        const shade = 0.2 + 0.18 * bread;
        const light = 1.02 - shade * (1 - smooth(0, 0.4, deep)) - 0.14 * smooth(0.78, 1, deep);
        for (let c = 0; c < 3; c++) data[at + c] = data[at + c]! + (color[c]! * light - data[at + c]!) * open;
      } else {
        // 끊긴 껍질의 모서리에 가는 빛을 준다.
        const lip = 1 + 0.16 * smooth(0.02, 0.002, from - x);
        for (let c = 0; c < 3; c++) data[at + c] = data[at + c]! * lip;
      }
      data[at + 3] = data[at + 3]! * cut;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
