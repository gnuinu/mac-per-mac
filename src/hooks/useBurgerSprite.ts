import { useEffect, useState } from 'react';
import { loadBurger, type BurgerSprite } from '../pile/sprite';

export function useBurgerSprite(): BurgerSprite | null {
  const [sprite, setSprite] = useState<BurgerSprite | null>(null);
  useEffect(() => {
    let gone = false;
    loadBurger().then(
      (loaded) => gone || setSprite(loaded),
      () => undefined, // 사진이 없어도 숫자는 그대로 읽힌다.
    );
    return () => {
      gone = true;
    };
  }, []);
  return sprite;
}
