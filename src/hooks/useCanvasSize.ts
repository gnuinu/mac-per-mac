import { useEffect, useState, type RefObject } from 'react';

export interface CanvasSize {
  w: number;
  h: number;
  ctx: CanvasRenderingContext2D;
}

/** 캔버스를 놓인 자리 크기에 맞추고, 좌표를 CSS px로 쓰게 해 준다. */
export function useCanvasSize(ref: RefObject<HTMLCanvasElement>): CanvasSize | null {
  const [size, setSize] = useState<CanvasSize | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const fit = () => {
      const w = Math.round(canvas.clientWidth);
      const h = Math.round(canvas.clientHeight);
      if (w === 0 || h === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingQuality = 'high';
      setSize({ w, h, ctx });
    };
    fit();
    const observer = new ResizeObserver(() => {
      if (canvas.clientWidth * Math.min(window.devicePixelRatio || 1, 2) !== canvas.width ||
          canvas.clientHeight * Math.min(window.devicePixelRatio || 1, 2) !== canvas.height) fit();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [ref]);

  return size;
}

export const canvasFont = () => getComputedStyle(document.body).fontFamily;
