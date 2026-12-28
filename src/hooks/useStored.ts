import { useCallback, useState } from 'react';

/** 이 브라우저에만 남는 값. 저장이 막혀 있으면 화면에서만 유지된다. */
export function useStored<T>(key: string, parse: (raw: string | null) => T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      return parse(localStorage.getItem(key));
    } catch {
      return parse(null);
    }
  });
  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // 저장하지 못해도 이번 화면에서는 그대로 쓴다
      }
    },
    [key],
  );
  return [value, save];
}
