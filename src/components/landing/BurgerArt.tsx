import type { CSSProperties, ReactNode } from 'react';
import styles from './BurgerArt.module.css';

/**
 * 히어로의 분해도. 빅맥 한 개를 여덟 겹으로 그려 두고, 스크롤에 따라 위아래로
 * 벌린다. 겹마다 `--i`(가운데에서 몇 칸 떨어졌는지)를 주고, 벌어지는 정도
 * `--e`는 부모가 정한다. 그래서 이 컴포넌트는 상태도 효과도 없다.
 *
 * 브랜드 색이나 로고는 쓰지 않는다. 재료 색만 쓴다.
 */

const CX = 320;
const W = 300;
const L = CX - W / 2;
const R = CX + W / 2;

interface Layer {
  name: string;
  /** 이름표를 어느 쪽에 달지. 번갈아 달아야 좁은 화면에서 안 겹친다. */
  side: 'left' | 'right';
  /** 이름표 선이 닿을 높이. */
  y: number;
  art: ReactNode;
}

function lettuce(y: number) {
  // 물결 모양 잎. 가장자리가 빵 밖으로 살짝 삐져나온다.
  const left = L - 10;
  const right = R + 10;
  const waves = 10;
  const step = (right - left) / waves;
  let d = `M${left} ${y}`;
  for (let i = 0; i < waves; i += 1) {
    const x = left + i * step;
    d += ` Q${x + step / 2} ${y + (i % 2 === 0 ? 14 : 2)} ${x + step} ${y + 6}`;
  }
  d += ` L${right - 6} ${y - 6} L${left + 6} ${y - 6} Z`;
  return <path d={d} fill="var(--lettuce)" />;
}

function patty(y: number) {
  return (
    <g>
      <rect x={L + 4} y={y} width={W - 8} height={30} rx={15} fill="var(--patty)" />
      {/* 그릴 자국 */}
      <path
        d={`M${L + 40} ${y + 10}h40M${L + 120} ${y + 18}h50M${L + 200} ${y + 11}h44`}
        stroke="rgb(255 255 255 / 0.12)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </g>
  );
}

const LAYERS: Layer[] = [
  {
    name: '참깨빵',
    side: 'left',
    y: 270,
    art: (
      <g>
        <path
          d={`M${L} 322 C${L} 250 ${CX - 90} 214 ${CX} 214 C${CX + 90} 214 ${R} 250 ${R} 322 Q${R} 330 ${R - 10} 330 L${L + 10} 330 Q${L} 330 ${L} 322 Z`}
          fill="var(--bun)"
        />
        <path
          d={`M${L + 16} 300 C${L + 30} 256 ${CX - 60} 232 ${CX} 230`}
          stroke="rgb(255 255 255 / 0.28)"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        {[
          [240, 262, -20],
          [282, 244, 10],
          [330, 238, -6],
          [372, 250, 24],
          [410, 274, -14],
          [262, 290, 18],
          [312, 270, -28],
          [356, 284, 6],
          [400, 302, 30],
          [222, 306, -8],
        ].map(([x, y, a]) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx={6}
            ry={3.2}
            fill="var(--sesame)"
            transform={`rotate(${a} ${x} ${y})`}
          />
        ))}
      </g>
    ),
  },
  { name: '양상추', side: 'right', y: 336, art: lettuce(334) },
  {
    name: '치즈',
    side: 'left',
    y: 346,
    art: (
      <path
        d={`M${L + 6} 340 H${R - 6} V350 L${R - 40} 350 L${R - 56} 372 L${R - 72} 350 L${CX + 20} 350 L${CX} 366 L${CX - 20} 350 L${L + 70} 350 L${L + 52} 376 L${L + 36} 350 L${L + 6} 350 Z`}
        fill="var(--cheese)"
      />
    ),
  },
  { name: '패티', side: 'right', y: 368, art: patty(352) },
  {
    name: '가운데 빵',
    side: 'left',
    y: 396,
    art: <rect x={L + 2} y={384} width={W - 4} height={26} rx={12} fill="var(--bun)" />,
  },
  { name: '양상추', side: 'right', y: 414, art: lettuce(414) },
  { name: '패티', side: 'left', y: 436, art: patty(420) },
  {
    name: '아랫빵',
    side: 'right',
    y: 470,
    art: (
      <path
        d={`M${L + 4} 452 H${R - 4} Q${R} 452 ${R - 2} 460 C${R - 10} 486 ${CX + 90} 494 ${CX} 494 C${CX - 90} 494 ${L + 10} 486 ${L + 2} 460 Q${L} 452 ${L + 4} 452 Z`}
        fill="var(--bun-deep)"
      />
    ),
  },
];

const MIDDLE = (LAYERS.length - 1) / 2;

export function BurgerArt({ className }: { className?: string }) {
  return (
    <svg
      className={`${styles.svg} ${className ?? ''}`}
      viewBox="0 0 640 700"
      role="img"
      aria-label="여덟 겹으로 벌어지는 빅맥 그림"
    >
      <ellipse className={styles.shadow} cx={CX} cy={520} rx={170} ry={18} />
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
                {layer.art}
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
    </svg>
  );
}
