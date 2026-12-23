import type { LandmarkArt } from './landmarks';

/** 가장 작게 줄여 둘 세로 px. 이보다 작으면 거의 보이지 않는다. */
const SMALLEST = 24;

export interface ArtSprite {
  /** 세로 1에 대한 가로. */
  ratio: number;
  /** 그릴 세로 크기에 알맞은 그림을 고른다. */
  pick(px: number): HTMLCanvasElement;
}

const ready = new Map<string, ArtSprite>();
const loading = new Map<string, Promise<void>>();
const keyOf = (art: LandmarkArt, night: boolean) => `${art.id}${night && art.night ? ':night' : ''}`;

/** 이미 불러온 그림. 아직이면 undefined고, 그리는 쪽은 그것만 빼고 그린다. */
export const landmarkSprite = (art: LandmarkArt, night: boolean) => ready.get(keyOf(art, night));

/** 실패해도 거절하지 않는다. 비교 대상이 하나 빠져도 탑과 숫자는 그대로 읽힌다. */
export function loadLandmark(art: LandmarkArt, night: boolean): Promise<void> {
  const key = keyOf(art, night);
  let job = loading.get(key);
  if (!job) {
    job = new Promise((resolve) => {
      const dim = night && art.night === 'dim';
      const img = new Image();
      img.onload = () => {
        ready.set(key, cut(img, dim));
        resolve();
      };
      img.onerror = () => {
        loading.delete(key);
        resolve();
      };
      img.src = night && art.night && !dim ? art.night : art.image;
    });
    loading.set(key, job);
  }
  return job;
}

/** 절반씩 줄인 그림을 미리 만들어 둔다. 물러나는 동안 매번 큰 그림을 줄이지 않아도 된다. */
function cut(img: HTMLImageElement, dim: boolean): ArtSprite {
  const ratio = img.naturalWidth / img.naturalHeight;
  const levels: HTMLCanvasElement[] = [];
  let source: CanvasImageSource = img;
  for (let h = img.naturalHeight; h >= SMALLEST; h = Math.round(h / 2)) {
    const canvas = document.createElement('canvas');
    canvas.height = h;
    canvas.width = Math.max(1, Math.round(h * ratio));
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    if (dim && levels.length === 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = 'rgba(12,18,44,.55)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    levels.push(canvas);
    source = canvas;
  }
  return {
    ratio,
    pick(px) {
      let best = levels[0]!;
      for (const level of levels) if (level.height >= px * 0.9) best = level;
      return best;
    },
  };
}
