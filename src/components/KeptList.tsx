import { formatKoreanNumber, formatWon } from '../domain/format';
import type { Kept } from '../domain/kept';
import type { CatalogItem } from '../domain/types';
import { ItemIcon } from './item/ItemIcon';
import styles from './KeptList.module.css';
import { t } from '../i18n';

interface Props {
  items: Kept[];
  catalog: readonly CatalogItem[];
  bigMacPriceKRW: number;
  /** 지금 결과로 보고 있는 것. */
  isShown: (item: Kept) => boolean;
  onPick: (item: Kept) => void;
  onRemove: (item: Kept) => void;
  onClear: () => void;
}

const count = (value: number) =>
  value >= 1 ? formatKoreanNumber(Math.floor(value)) : value.toLocaleString('en-US', { maximumFractionDigits: 2 });

/** 담아 둔 것들을 빅맥 개수로 견준다. 막대 길이는 가장 비싼 것이 기준이다. */
export function KeptList({ items, catalog, bigMacPriceKRW, isShown, onPick, onRemove, onClear }: Props) {
  if (items.length === 0) return null;
  const top = Math.max(...items.map((item) => item.priceKRW));
  const total = items.reduce((sum, item) => sum + item.priceKRW, 0);

  return (
    <section className={styles.wrap} aria-label={t('담아 둔 것')}>
      <div className={styles.head}>
        <p className={styles.label}>{t('담아 둔 것')}</p>
        <button type="button" className={styles.clear} onClick={onClear}>
          {t('모두 빼기')}
        </button>
      </div>
      <ul className={styles.list}>
        {items.map((item) => {
          const art = item.id === null ? undefined : catalog.find((entry) => entry.id === item.id);
          return (
            <li key={`${item.id}-${item.name}-${item.priceKRW}`} className={styles.item}>
              <button type="button" className={styles.row} aria-pressed={isShown(item)} onClick={() => onPick(item)}>
                <span className={styles.name}>
                  {art ? <ItemIcon item={art} size={18} className={styles.glyph} /> : null}
                  <span className={styles.text}>{art ? item.name : `${item.name} ${formatWon(item.priceKRW)}`}</span>
                </span>
                <span className={`${styles.count} tnum`}>
                  {t('{0}개#막대', count(item.priceKRW / bigMacPriceKRW))}
                </span>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.bar} style={{ width: `${(item.priceKRW / top) * 100}%` }} />
                </span>
              </button>
              <button type="button" className={styles.remove} aria-label={t('{0} 빼기', item.name)} onClick={() => onRemove(item)}>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
      <p className={styles.foot}>
        {items.length === 1 ? (
          t('하나 더 담으면 막대로 견줄 수 있어요.')
        ) : (
          <>
            {t('모두 합치면')}{' '}
            <strong className="tnum">{t('{0}개#합계', count(total / bigMacPriceKRW))}</strong>{' '}
            <span className="tnum">({formatWon(total)})</span>
          </>
        )}
      </p>
    </section>
  );
}
