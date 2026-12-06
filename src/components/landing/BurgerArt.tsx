import type { CSSProperties } from 'react';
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

/**
 * 첫 화면의 실사풍 버거에서 스크롤에 따라 재료 분해도로 전환한다.
 * 부모의 스크롤 진행도(--e)에 따라 겹의 중심 위치와 배율을 보간한다.
 */

const CX = 320;
const OPEN_TOP = -40;
const OPEN_HEIGHT = 800;
const LAYER_GAP = 7;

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
  { name: '참깨빵', side: 'left', y: 264, width: 318, aspectRatio: 557 / 255, src: topBun },
  { name: '순쇠고기 패티', side: 'right', y: 331, width: 321, aspectRatio: 565 / 206, src: patty1 },
  { name: '피클', side: 'left', y: 354, width: 240, aspectRatio: 576 / 221, src: pickles },
  { name: '양상추', side: 'right', y: 369, width: 344, aspectRatio: 554 / 229, src: lettuce1 },
  { name: '다진 양파', side: 'left', y: 377, width: 246, aspectRatio: 584 / 168, src: onions },
  { name: '특별한 소스', side: 'right', y: 377, width: 270, aspectRatio: 599 / 234, src: specialSauce },
  { name: '가운데 빵', side: 'left', y: 393, width: 314, aspectRatio: 561 / 211, src: middleBun },
  { name: '순쇠고기 패티', side: 'right', y: 424, width: 325, aspectRatio: 556 / 199, src: patty2 },
  { name: '치즈', side: 'left', y: 447, width: 334, aspectRatio: 563 / 212, src: cheese },
  { name: '양상추', side: 'right', y: 461, width: 340, aspectRatio: 562 / 221, src: lettuce2 },
  { name: '다진 양파', side: 'left', y: 467, width: 241, aspectRatio: 584 / 168, src: onions },
  { name: '특별한 소스', side: 'right', y: 467, width: 268, aspectRatio: 599 / 234, src: specialSauce },
  { name: '아랫빵', side: 'left', y: 487, width: 316, aspectRatio: 569 / 238, src: bottomBun },
];

// 펼쳐진 열에서 간격을 먼저 확보하고, 모든 재료를 같은 배율로 맞춘다.
const totalHeight = LAYERS.reduce((sum, layer) => sum + layer.width / layer.aspectRatio, 0);
const openScale = (OPEN_HEIGHT - (LAYERS.length - 1) * LAYER_GAP) / totalHeight;
const labelOffset = Math.max(...LAYERS.map(layer => layer.width)) * openScale / 2 + 14;

function layoutLayers() {
  let top = OPEN_TOP;
  return LAYERS.map((layer, index) => {
    const height = layer.width / layer.aspectRatio;
    const openHeight = height * openScale;
    const travel = top + openHeight / 2 - layer.y;
    top += openHeight + LAYER_GAP;
    return { ...layer, height, travel, index };
  }).reverse();
}

const drawingOrder = layoutLayers();

export function BurgerArt({ className }: { className?: string }) {
  return (
    <svg
      className={`${styles.svg} ${className ?? ''}`}
      viewBox="0 -90 640 880"
      role="img"
      aria-label="빅맥 재료 분해도. 참깨빵, 순쇠고기 패티 두 장, 특별한 소스, 양상추, 치즈 한 장, 피클, 다진 양파."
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
      <g className={styles.exploded} style={{ '--open-scale': openScale } as CSSProperties}>
        {/* 아래 겹부터 그린다. 위 겹이 아래 겹을 덮어야 입체로 읽힌다. */}
        {drawingOrder.map(layer => {
          const direction = layer.side === 'left' ? -1 : 1;
          const tagX = CX + direction * labelOffset;
          const lineFrom = CX + direction * (layer.width / 2 - 16) * openScale;
          return (
            <g
              key={layer.index}
              className={styles.layer}
              style={{
                '--travel': `${layer.travel}px`,
                '--side': direction,
                '--tag-anchor': `${lineFrom - CX}px`,
              } as CSSProperties}
            >
              <g
                className={styles.drop}
                style={{ '--drop-order': LAYERS.length - 1 - layer.index } as CSSProperties}
              >
                <image
                  className={styles.ingredient}
                  href={layer.src}
                  x={CX - layer.width / 2}
                  y={layer.y - layer.height / 2}
                  width={layer.width}
                  height={layer.height}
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
