import { useEffect, useRef, type RefObject } from 'react';

export type ProgressMode =
  /** 키 큰 구간이 화면에 꽂혀(sticky) 지나가는 동안 0→1. */
  | 'pinned'
  /** 요소 꼭대기가 화면 맨 위에 닿았을 때 0, 요소가 화면 위로 다 빠져나가면 1. */
  | 'leave';

/**
 * 스크롤 위치를 0~1로 바꿔 알려 준다. 받는 쪽은 움직일 요소의 transform과 opacity만
 * 직접 고친다.
 *
 * CSS 변수로 흘려보내면 사파리가 구간 전체의 스타일을 매번 다시 계산하고, 스크롤마다
 * 요소 위치를 물으면 그 계산을 그 자리에서 끝내야 한다. 그래서 변수는 쓰지 않고,
 * 위치는 배치가 바뀔 때만 잰다.
 */
export function useScrollProgress<T extends HTMLElement>(
  mode: ProgressMode,
  onProgress: (p: number) => void,
): RefObject<T> {
  const ref = useRef<T>(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    let last = -1;
    let top = 0;
    let span = 1;

    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, (window.scrollY - top) / span));
      if (p === last) return;
      last = p;
      callback.current(p);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      const rect = el.getBoundingClientRect();
      top = rect.top + window.scrollY;
      span = Math.max(1, mode === 'pinned' ? rect.height - window.innerHeight : rect.height);
      last = -1;
      schedule();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
    };
  }, [mode]);

  return ref;
}
