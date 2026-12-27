import type { CSSProperties } from 'react';
import { toBigMacs } from '../../domain/bigmac';
import { formatKoreanNumber, formatWon } from '../../domain/format';
import { bigMacPriceKRW, formatMarketPrice, groupMarkets } from '../../domain/market';
import type { Market } from '../../domain/types';
import { useInView } from '../../hooks/useInView';
import { planPile } from '../../pile/plan';
import burger from '../../assets/burger/assembled.webp';
import styles from './WorldBars.module.css';
import { t } from '../../i18n';

/**
 * 열 개가 안 되면 소수 한 자리까지 적는다. 버거 줄 길이는 다른데 전부 "0개"라고
 * 적혀 있으면 그림이 거짓말하는 것처럼 보인다.
 */
function formatShare(count: number): string {
  if (count < 10) return (Math.floor(count * 10) / 10).toFixed(1).replace(/\.0$/, '');
  return formatKoreanNumber(Math.floor(count));
}

interface Props {
  markets: readonly Market[];
  selected: Market;
  subject: string;
  priceKRW: number;
  onSelect: (market: Market) => void;
}

/**
 * 같은 금액을 나라·시절마다 빅맥으로 세어 버거로 늘어놓는다. 줄을 누르면
 * 그 나라가 기준이 되어 위의 계산이 전부 다시 된다. 헤더의 나라 고르기와 같은
 * 일을 하지만, 여기서는 고르기 전에 차이가 먼저 눈에 들어온다.
 */
export function WorldBars({ markets, selected, subject, priceKRW, onSelect }: Props) {
  const [ref, seen] = useInView<HTMLElement>(0.2);
  const { places, eras } = groupMarkets(markets);

  const groups = [
    { key: 'places', title: t('지금, 다른 나라에서'), rows: places },
    { key: 'eras', title: t('그때, 한국에서'), rows: eras },
  ].filter((g) => g.rows.length > 0);

  return (
    <section
      ref={ref}
      id="world"
      className={styles.wrap}
      data-seen={seen}
      aria-labelledby="world-title"
    >
      <h2 id="world-title" className={styles.title}>
        {t('같은 돈, 다른 빅맥.')}
      </h2>
      <p className={styles.lede}>
        {t('{0} {1}이 어디서, 언제 쓰이느냐에 따라 이만큼 달라집니다. 누르면 그곳이 기준이 됩니다.', subject, formatWon(priceKRW))}
      </p>

      <div className={styles.groups}>
        {groups.map((group) => {
          const rows = group.rows
            .map((market) => ({
              market,
              count: toBigMacs(priceKRW, bigMacPriceKRW(market)).count,
            }))
            .sort((a, b) => b.count - a.count);
          const max = Math.max(...rows.map((r) => r.count), 0.1);
          const { per } = planPile(max, 6);

          return (
            <div key={group.key} className={styles.group}>
              <h3 className={styles.groupTitle}>{group.title}</h3>
              <ul className={styles.list}>
                {rows.map(({ market, count }, index) => {
                  const active = market.id === selected.id;
                  return (
                    <li key={market.id}>
                      <button
                        type="button"
                        className={styles.row}
                        aria-pressed={active}
                        onClick={() => onSelect(market)}
                        style={
                          {
                            '--units': count / per,
                            '--most': Math.ceil(max / per),
                            '--n': index,
                            '--burger': `url(${burger})`,
                          } as CSSProperties
                        }
                      >
                        <span className={styles.name}>
                          {market.name}
                          <span className={`${styles.unitPrice} tnum`}>
                            {formatMarketPrice(market)}
                          </span>
                        </span>
                        <span className={styles.bar} aria-hidden="true">
                          <span className={styles.fill} />
                        </span>
                        <span className={`${styles.count} tnum`}>
                          {t('{0}개', formatShare(count))}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {per > 1 ? (
                <p className={styles.legend}>{t('그림의 버거 하나가 {0}개', formatKoreanNumber(per))}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
