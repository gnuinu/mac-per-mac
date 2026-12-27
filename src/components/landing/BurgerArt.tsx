import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import assembledBurger from '../../assets/burger/assembled.webp';
import bottomBun from '../../assets/burger/bottom-bun.webp';
import cheese from '../../assets/burger/cheese.webp';
import lettuce1 from '../../assets/burger/lettuce-1.webp';
import lettuce2 from '../../assets/burger/lettuce-2.webp';
import middleBun from '../../assets/burger/middle-bun.webp';
import onions from '../../assets/burger/onions.webp';
import patty1 from '../../assets/burger/patty-1.webp';
import patty2 from '../../assets/burger/patty-2.webp';
import pickles from '../../assets/burger/pickles.webp';
import specialSauce from '../../assets/burger/special-sauce.webp';
import topBun from '../../assets/burger/top-bun.webp';
import styles from './BurgerArt.module.css';
import { t } from '../../i18n';

/** 그림판 크기. 아래 좌표는 모두 이 안에서의 값이다. */
const BOARD = { w: 640, h: 880, top: -90 };
const CX = 320;
const LAYER_GAP = 28;

interface Layer {
  name: string;
  /** 이름표를 어느 쪽에 달지. 번갈아 달아야 좁은 화면에서 안 겹친다. */
  side: 'left' | 'right';
  /** 겹의 중심이자 이름표 선이 닿는 높이. */
  y: number;
  width: number;
  /** WebP 원본의 가로 / 세로. */
  aspectRatio: number;
  src: string;
}

const LAYERS: Layer[] = [
  { name: t('참깨빵'), side: 'left', y: 264, width: 318, aspectRatio: 557 / 255, src: topBun },
  { name: t('순쇠고기 패티'), side: 'right', y: 331, width: 321, aspectRatio: 565 / 206, src: patty1 },
  { name: t('피클'), side: 'left', y: 354, width: 240, aspectRatio: 576 / 221, src: pickles },
  { name: t('양상추'), side: 'right', y: 369, width: 344, aspectRatio: 554 / 229, src: lettuce1 },
  { name: t('다진 양파'), side: 'left', y: 377, width: 246, aspectRatio: 584 / 168, src: onions },
  { name: t('특별한 소스'), side: 'right', y: 377, width: 270, aspectRatio: 599 / 234, src: specialSauce },
  { name: t('가운데 빵'), side: 'left', y: 393, width: 314, aspectRatio: 561 / 211, src: middleBun },
  { name: t('순쇠고기 패티'), side: 'right', y: 424, width: 325, aspectRatio: 556 / 199, src: patty2 },
  { name: t('치즈'), side: 'left', y: 447, width: 334, aspectRatio: 563 / 212, src: cheese },
  { name: t('양상추'), side: 'right', y: 461, width: 340, aspectRatio: 562 / 221, src: lettuce2 },
  { name: t('다진 양파'), side: 'left', y: 467, width: 241, aspectRatio: 584 / 168, src: onions },
  { name: t('특별한 소스'), side: 'right', y: 467, width: 268, aspectRatio: 599 / 234, src: specialSauce },
  { name: t('아랫빵'), side: 'left', y: 487, width: 316, aspectRatio: 569 / 238, src: bottomBun },
];

// 앞 재료의 아래쪽이 다음 재료의 위쪽을 벗어나면 다음 겹도 같은 속도로 들어 올린다.
function layoutLayers() {
  let previousBottom = 0;
  let start = 0;
  return LAYERS.map((layer, index) => {
    const height = layer.width / layer.aspectRatio;
    const top = layer.y - height / 2;
    if (index > 0) start += Math.max(0, previousBottom + LAYER_GAP - top);
    previousBottom = top + height;
    return { ...layer, height, start, index };
  });
}

const layers = layoutLayers();
const lastStart = layers[layers.length - 1]!.start;
const drawingOrder = [...layers].reverse();

export interface BurgerArtHandle {
  /** open은 완성 버거에서 재료로 바뀌는 정도, peel은 재료가 다 걷히기까지의 진행. */
  paint: (open: number, peel: number) => void;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** 좌표를 화면 크기에 맞춘 길이로. --u는 좌표 1의 px이다. */
const u = (n: number) => `calc(var(--u) * ${n.toFixed(2)}px)`;

/**
 * 재료마다 이미지 한 장을 겹쳐 놓고, 스크롤에 따라 transform과 opacity만 바꾼다.
 * SVG 안에서 움직이면 사파리가 매번 그림 전체를 다시 칠한다.
 */
export const BurgerArt = forwardRef<BurgerArtHandle>(function BurgerArt(_props, handle) {
  const box = useRef<HTMLDivElement>(null);
  const assembled = useRef<HTMLDivElement>(null);
  const exploded = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const parts = useRef<(HTMLDivElement | null)[]>([]);
  const tags = useRef<(HTMLDivElement | null)[]>([]);
  const now = useRef({ unit: 1, open: 0, peel: 0 });

  const draw = () => {
    const { unit, open, peel } = now.current;
    if (!assembled.current || !exploded.current || !shadow.current) return;
    assembled.current.style.opacity = String(clamp((0.16 - open) * 12));
    exploded.current.style.opacity = String(clamp(open * 9));
    shadow.current.style.opacity = String(1 - open);
    shadow.current.style.transform = `scaleX(${1 - open * 0.4})`;
    layers.forEach((layer, i) => {
      const lift = Math.max(0, peel * lastStart - layer.start);
      const part = parts.current[i];
      const tag = tags.current[i];
      if (part) part.style.transform = `translate3d(0, ${(-lift * unit).toFixed(1)}px, 0)`;
      // 이름표는 충분히 벌어진 뒤에야 보인다. 붙어 있을 땐 가리킬 틈이 없다.
      if (tag) tag.style.opacity = String(clamp((lift - 22) / 50));
    });
  };

  useImperativeHandle(handle, () => ({
    paint(open, peel) {
      now.current.open = open;
      now.current.peel = peel;
      draw();
    },
  }));

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const unit = Math.min(el.clientWidth / BOARD.w, el.clientHeight / BOARD.h);
      now.current.unit = unit;
      el.style.setProperty('--u', unit.toFixed(4));
      draw();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    // 처음 벌어지는 순간에 사진을 푸느라 멈칫하지 않게 미리 풀어 둔다.
    for (const img of el.querySelectorAll('img')) img.decode().catch(() => undefined);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={box}
      className={styles.box}
      role="img"
      aria-label={t('빅맥 재료 분해도. 참깨빵, 순쇠고기 패티 두 장, 특별한 소스, 양상추, 치즈 한 장, 피클, 다진 양파.')}
    >
      <div className={styles.board} style={{ width: u(BOARD.w), height: u(BOARD.h) }}>
        <div
          ref={shadow}
          className={styles.shadow}
          style={place(CX - 195, 498, 390, 64)}
        />
        <div ref={assembled} className={styles.part} style={place(131, 212, 378, 315)}>
          <img className={`${styles.image} ${styles.photo}`} src={assembledBurger} alt="" />
        </div>
        <div ref={exploded} className={styles.exploded}>
          {/* 아래 겹부터 그린다. 위 겹이 아래 겹을 덮어야 입체로 읽힌다. */}
          {drawingOrder.map((layer) => (
            <div
              key={layer.index}
              ref={(el) => {
                parts.current[layer.index] = el;
              }}
              className={styles.part}
              style={place(CX - layer.width / 2, layer.y - layer.height / 2, layer.width, layer.height)}
            >
              <img className={styles.image} src={layer.src} alt="" />
              <div
                ref={(el) => {
                  tags.current[layer.index] = el;
                }}
                className={styles.tag}
                data-side={layer.side}
                style={{ [layer.side === 'left' ? 'right' : 'left']: u(layer.width - 19) }}
              >
                {layer.name}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

function place(x: number, y: number, w: number, h: number): CSSProperties {
  return { left: u(x), top: u(y - BOARD.top), width: u(w), height: u(h) };
}
