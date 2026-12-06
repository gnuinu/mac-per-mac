import { useEffect, useRef, type RefObject } from 'react';

export type ProgressMode =
  /** 키 큰 구간이 화면에 꽂혀(sticky) 지나가는 동안 0→1. */
  | 'pinned'
  /** 요소 꼭대기가 화면 맨 위에 닿았을 때 0, 요소가 화면 위로 다 빠져나가면 1. */
  | 'leave';

/**
 * 스크롤 위치를 0~1로 바꿔 요소의 CSS 변수 `--p`에 적는다.
 *
 * 리렌더 없이 CSS가 직접 읽게 하는 것이 요점이다. 스크롤마다 React 상태를 바꾸면
 * 프레임마다 트리 전체를 다시 그리게 된다. 단계가 바뀔 때처럼 정말 상태가 필요한
 * 쪽만 `onProgress`를 받아 스스로 걸러 쓴다.
 *
 * CSS의 scroll-driven animation이 있지만 사파리 지원이 아직 고르지 않아서,
 * rAF 한 번으로 똑같은 일을 한다.
 */
export function useScrollProgress<T extends HTMLElement>(
  mode: ProgressMode,
  onProgress?: (p: number) => void,
): RefObject<T> {
  const ref = useRef<T>(null);
  const callback = useRef(onProgress);
  callback.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let frame = 0;
    let last = -1;

    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const span = mode === 'pinned' ? rect.height - vh : rect.height;
      const raw = span <= 0 ? 0 : -rect.top / span;
      const p = Math.min(1, Math.max(0, raw));
      if (Math.abs(p - last) < 0.0005) return;
      last = p;
      el.style.setProperty('--p', p.toFixed(4));
      callback.current?.(p);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [mode]);

  return ref;
}
