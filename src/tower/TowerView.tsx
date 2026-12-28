import { useEffect, useRef, useState } from 'react';
import { formatKoreanNumber } from '../domain/format';
import { useBurgerSprite } from '../hooks/useBurgerSprite';
import { canvasFont, useCanvasSize } from '../hooks/useCanvasSize';
import { useLandmarks } from '../hooks/useLandmarks';
import { useInView } from '../hooks/useInView';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { cameraAt, drawTower } from './draw';
import styles from './TowerView.module.css';
import { t } from '../i18n';

interface Props {
  stackCm: number;
  burgerCm: number;
  /** 그림 위에 얹는 높이와 비유. */
  value: string;
  analogy: string;
}

/** 버거 한 개 앞에서 출발해 탑 전체가 보일 때까지 물러난다. 옆의 것들은 전부 실제 비율이다. */
export function TowerView({ stackCm, burgerCm, value, analogy }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLElement>(null);
  const size = useCanvasSize(ref);
  const sprite = useBurgerSprite();
  const landmarks = useLandmarks(stackCm, false);
  const reduced = useReducedMotion();
  const [wrap, seen] = useInView<HTMLElement>(0.35);
  const [take, setTake] = useState(0);
  const [per, setPer] = useState(1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!size || !sprite || !landmarks) return;
    const { ctx, w, h } = size;
    const font = canvasFont();
    const scene = { stackCm, burgerCm, night: false };
    const el = box.current;
    const cover = el && { left: el.offsetLeft, bottom: el.offsetTop + el.offsetHeight };
    const show = (t: number) =>
      drawTower(ctx, w, h, scene, cameraAt(t, stackCm, burgerCm, w, h), sprite, font, 1, cover);

    setDone(false);
    if (!seen && !reduced) {
      show(0);
      return;
    }
    if (reduced) {
      setPer(show(1).per);
      setDone(true);
      return;
    }
    const zoom = cameraAt(0, stackCm, burgerCm, w, h).scale / cameraAt(1, stackCm, burgerCm, w, h).scale;
    // 멀리 물러날수록 길게. 달까지 가도 9초를 넘기지 않는다.
    const seconds = Math.min(9, 1.2 + Math.log10(zoom) * 1.15);
    let frame = 0;
    let begin = 0;
    const tick = (now: number) => {
      begin ||= now + 350;
      const t = Math.min(1, Math.max(0, (now - begin) / 1000 / seconds));
      const info = show(t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else {
        setPer(info.per);
        setDone(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [size, sprite, landmarks, seen, reduced, stackCm, burgerCm, take]);

  return (
    <figure ref={wrap} className={styles.wrap}>
      <canvas ref={ref} className={styles.canvas} role="img" aria-label={t('한 줄로 쌓으면 {0}. {1}', value, analogy)} />
      <figcaption ref={box} className={styles.caption} data-done={done}>
        <span className={styles.label}>{t('한 줄로 쌓으면')}</span>
        <strong className="tnum">{value}</strong>
        <span>{analogy}</span>
      </figcaption>
      {done && per > 1 ? (
        <p className={styles.legend}>{t('그림의 버거 하나가 빅맥 {0}개 높이', formatKoreanNumber(per))}</p>
      ) : null}
      {done && !reduced ? (
        <button type="button" className={styles.again} onClick={() => setTake((n) => n + 1)}>
          {t('다시 보기')}
        </button>
      ) : null}
    </figure>
  );
}
