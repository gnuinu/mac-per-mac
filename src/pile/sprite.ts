import assembled from '../assets/burger/assembled.webp';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const LEVELS = [320, 160, 80, 40, 20];

export interface BurgerSprite {
  /** 그릴 크기에 알맞은 그림을 고른다. 큰 사진을 바로 작게 줄이면 자글거린다. */
  pick(px: number): HTMLCanvasElement;
  /** 가로 1에 대한 세로. */
  ratio: number;
}

let loading: Promise<BurgerSprite> | null = null;

export function loadBurger(): Promise<BurgerSprite> {
  loading ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(cut(img));
    img.onerror = () => {
      loading = null;
      reject(new Error('버거 사진을 불러오지 못했습니다'));
    };
    img.src = assembled;
  });
  return loading;
}

function cut(img: HTMLImageElement): BurgerSprite {
  const box = findBox(img);
  const ratio = box.h / box.w;
  let source: CanvasImageSource = img;
  let from = box;
  const levels = LEVELS.map((w) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = Math.round(w * ratio);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, from.x, from.y, from.w, from.h, 0, 0, canvas.width, canvas.height);
    // 다음 단계는 방금 만든 것을 반으로 줄인다.
    source = canvas;
    from = { x: 0, y: 0, w: canvas.width, h: canvas.height };
    return canvas;
  });
  return {
    ratio,
    pick(px) {
      let best = levels[0]!;
      for (const level of levels) if (level.width >= px * 0.9) best = level;
      return best;
    },
  };
}

/** 투명한 여백을 뺀 테두리. */
function findBox(img: HTMLImageElement): Box {
  const w = 120;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! < 60) continue;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x + 1);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y + 1);
    }
  }
  const k = img.naturalWidth / w;
  return { x: x0 * k, y: y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k };
}
