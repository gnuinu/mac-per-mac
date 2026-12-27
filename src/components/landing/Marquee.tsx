import type { CSSProperties } from 'react';
import { formatWon } from '../../domain/format';
import type { CatalogItem } from '../../domain/types';
import { ItemIcon } from '../item/ItemIcon';
import styles from './Marquee.module.css';
import { t } from '../../i18n';

interface Props {
  items: readonly CatalogItem[];
  onPick: (item: CatalogItem) => void;
}

/**
 * 카탈로그 전체가 두 줄로 흘러간다. 무엇을 넣어 볼 수 있는지 목록 대신
 * 보여 주는 장치이고, 하나하나가 누르면 계산되는 버튼이다.
 *
 * 띠를 두 번 이어 붙여 놓고 정확히 절반만큼 미는 방식이라 이음매가 보이지 않는다.
 * 손을 올리거나 초점이 들어오면 멈춘다 — 움직이는 걸 누르게 하면 안 된다.
 */
export function Marquee({ items, onPick }: Props) {
  const half = Math.ceil(items.length / 2);
  const rows = [items.slice(0, half), items.slice(half)];

  return (
    <section className={styles.wrap} aria-labelledby="marquee-title">
      <h2 id="marquee-title" className={styles.title}>
        {t('무엇이든 눌러 보세요.')}
      </h2>
      <p className={styles.lede}>
        {t('커피 한 잔부터 나라 예산까지, {0}가지를 바로 바꿔 볼 수 있습니다.', items.length)}
      </p>

      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className={styles.track}
          style={{ '--dur': `${row.length * 3.2}s` } as CSSProperties}
          data-reverse={rowIndex === 1}
        >
          <ul className={styles.belt}>
            {[...row, ...row].map((item, index) => {
              const clone = index >= row.length;
              return (
                <li key={`${item.id}-${index}`} aria-hidden={clone || undefined}>
                  <button
                    type="button"
                    className={styles.chip}
                    tabIndex={clone ? -1 : 0}
                    onClick={() => onPick(item)}
                  >
                    <ItemIcon item={item} size={28} className={styles.glyph} />
                    <span className={styles.name}>{item.name}</span>
                    <span className={`${styles.price} tnum`}>{formatWon(item.priceKRW)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
