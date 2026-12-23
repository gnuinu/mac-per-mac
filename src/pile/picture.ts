/** 캔버스에 바로 그릴 수 있게 다 풀린 그림. */
export interface Picture {
  source: CanvasImageSource;
  width: number;
  height: number;
}

/**
 * 캔버스에 쓸 그림을 불러온다.
 *
 * `new Image()`의 onload만 기다리면 안 된다. 같은 사진을 페이지의 <img>가 `decode()`로
 * 푸는 중이면 사파리는 오류 없이 빈 그림을 그려 준다. 그래서 페이지와 따로 풀고,
 * 정말 무언가 그려지는지까지 확인한 뒤에 넘긴다.
 */
export async function loadPicture(src: string): Promise<Picture> {
  for (const open of [fromFile, fromImage, fromImage]) {
    const picture = await open(src).catch(() => null);
    if (picture && !isBlank(picture)) return picture;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('그림을 불러오지 못했습니다');
}

async function fromFile(src: string): Promise<Picture> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(String(response.status));
  const bitmap = await createImageBitmap(await response.blob());
  return { source: bitmap, width: bitmap.width, height: bitmap.height };
}

async function fromImage(src: string): Promise<Picture> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return { source: img, width: img.naturalWidth, height: img.naturalHeight };
}

function isBlank({ source }: Picture): boolean {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 16;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, 16, 16);
  const { data } = ctx.getImageData(0, 0, 16, 16);
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 60) return false;
  return true;
}
