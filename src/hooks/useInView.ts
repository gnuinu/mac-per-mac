import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * 요소가 한 번이라도 화면에 들어왔는지. 들어온 뒤로는 다시 false가 되지 않는다 —
 * 막대가 자라는 연출을 스크롤을 오르내릴 때마다 반복하면 눈이 피곤하다.
 */
export function useInView<T extends HTMLElement>(
  threshold = 0.25,
): [RefObject<T>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [seen, threshold]);

  return [ref, seen];
}
