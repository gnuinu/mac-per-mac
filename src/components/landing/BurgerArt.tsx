import type { CSSProperties } from 'react';
import assembledBurger from '../../assets/burger/assembled.webp';
import bottomBun from '../../assets/burger/bottom-bun.webp';
import cheese from '../../assets/burger/cheese.webp';
import lettuce1 from '../../assets/burger/lettuce-1.webp';
import lettuce2 from '../../assets/burger/lettuce-2.webp';
import middleBun from '../../assets/burger/middle-bun.webp';
import patty1 from '../../assets/burger/patty-1.webp';
import patty2 from '../../assets/burger/patty-2.webp';
import topBun from '../../assets/burger/top-bun.webp';
import styles from './BurgerArt.module.css';

/**
 * 첫 화면의 실사풍 버거에서 스크롤에 따라 여덟 겹 분해도로 전환한다.
 * 겹마다 가운데에서 몇 칸 떨어졌는지 `--i`를 주고, 부모가 `--e`로 벌어지는 정도를 정한다.
 *
 * 브랜드 색이나 로고는 쓰지 않는다. 어느 가게의 것도 아닌 평범한 두 겹 버거다.
 */

const CX = 320;
const W = 300;
const L = CX - W / 2;
const R = CX + W / 2;

interface Layer {
  name: string;
  /** 이름표를 어느 쪽에 달지. 번갈아 달아야 좁은 화면에서 안 겹친다. */
  side: 'left' | 'right';
  /** 겹의 중심이자 이름표 선이 닿는 높이. */
  y: number;
  width: number;
  height: number;
  src: string;
}

const LAYERS: Layer[] = [
  { name: '참깨빵', side: 'left', y: 268, width: 318, height: 137, src: topBun },
  { name: '양상추', side: 'right', y: 324, width: 344, height: 68, src: lettuce1 },
  { name: '치즈', side: 'left', y: 336, width: 334, height: 59, src: cheese },
  { name: '패티', side: 'right', y: 360, width: 321, height: 72, src: patty1 },
  { name: '가운데 빵', side: 'left', y: 390, width: 314, height: 65, src: middleBun },
  { name: '양상추', side: 'right', y: 404, width: 340, height: 68, src: lettuce2 },
  { name: '패티', side: 'left', y: 430, width: 325, height: 73, src: patty2 },
  { name: '아랫빵', side: 'right', y: 474, width: 316, height: 80, src: bottomBun },
];

const MIDDLE = (LAYERS.length - 1) / 2;

export function BurgerArt({ className }: { className?: string }) {
  return (
    <svg
      className={`${styles.svg} ${className ?? ''}`}
      viewBox="0 -90 640 880"
      role="img"
      aria-label="참깨빵과 두 장의 패티가 쌓인 버거, 스크롤하면 여덟 겹으로 펼쳐지는 그림"
    >
      <ellipse className={styles.shadow} cx={CX} cy={530} rx={175} ry={20} />
      <g className={styles.assembled}>
        <image
          className={styles.photo}
          href={assembledBurger}
          x={131}
          y={212}
          width={378}
          height={315}
        />
      </g>
      <g className={styles.exploded}>
        {/* 아래 겹부터 그린다. 위 겹이 아래 겹을 덮어야 입체로 읽힌다. */}
        {LAYERS.map((layer, index) => ({ layer, index }))
          .reverse()
          .map(({ layer, index }) => {
            const tagX = layer.side === 'left' ? L - 34 : R + 34;
            const lineFrom = layer.side === 'left' ? L + 10 : R - 10;
            return (
              <g
                key={index}
                className={styles.layer}
                style={{ '--i': index - MIDDLE } as CSSProperties}
              >
                <g className={styles.drop} style={{ '--n': index } as CSSProperties}>
                  <image
                    href={layer.src}
                    x={CX - layer.width / 2}
                    y={layer.y - layer.height / 2}
                    width={layer.width}
                    height={layer.height}
                    preserveAspectRatio="none"
                  />
                  <g className={styles.tag}>
                    <path
                      d={`M${lineFrom} ${layer.y} H${tagX}`}
                      className={styles.tagLine}
                    />
                    <circle cx={lineFrom} cy={layer.y} r={3} className={styles.tagDot} />
                    <text
                      x={layer.side === 'left' ? tagX - 10 : tagX + 10}
                      y={layer.y + 6}
                      textAnchor={layer.side === 'left' ? 'end' : 'start'}
                      className={styles.tagText}
                    >
                      {layer.name}
                    </text>
                  </g>
                </g>
              </g>
            );
          })}
      </g>
    </svg>
  );
}
