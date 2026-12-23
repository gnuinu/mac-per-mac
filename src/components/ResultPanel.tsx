import { SCALE_LABELS } from '../domain/bigmac';
import {
  formatCalories,
  formatCaloriesAnalogy,
  formatCount,
  formatHeight,
  formatKoreanNumber,
  formatWon,
  formatWorkTime,
} from '../domain/format';
import type { BigMacResult } from '../domain/types';
import type { PriceLookupResult } from '../services/priceLookup';
import { PileStage } from '../pile/PileStage';
import { TowerView } from '../tower/TowerView';
import { RollingNumber } from './RollingNumber';
import styles from './ResultPanel.module.css';

interface Props {
  subject: string;
  priceKRW: number;
  bigMacPriceKRW: number;
  result: BigMacResult;
  lookup: PriceLookupResult | null;
}

const SOURCE_BADGE: Record<PriceLookupResult['source'], string | null> = {
  catalog: null,
  shopping: '쇼핑몰 최저가 기준',
  estimate: '추정치',
};

/** "22만 2,807"처럼 길어지면 "개"가 밀려나지 않게 한 단계씩 줄인다. */
function countSize(text: string): string {
  if (text.length > 11) return styles.countSmall ?? '';
  if (text.length > 7) return styles.countMedium ?? '';
  return '';
}

export function ResultPanel({
  subject,
  priceKRW,
  bigMacPriceKRW,
  result,
  lookup,
}: Props) {
  const height = formatHeight(result.stackHeightCm);
  const work = formatWorkTime(result.workHours);
  const badge = lookup ? SOURCE_BADGE[lookup.source] : null;
  const uncertain = lookup?.confidence === 'estimated';

  return (
    <section
      className={styles.wrap}
      aria-label="환산 결과"
    >
      <div className={styles.head}>
        <p className={styles.subject}>
          <span className={styles.name}>{subject}</span>
          <span className={`${styles.price} tnum`}>{formatWon(priceKRW)}</span>
        </p>
        {badge ? (
          <div className={styles.badges}>
            <span className={styles.badge}>{badge}</span>
          </div>
        ) : null}
      </div>

      <div className={styles.lead}>
        <p className={styles.headline}>
          {/* 값이 바뀔 때마다 바뀐 자리만 굴러간다. 무엇이 달라졌는지가 눈에 보인다. */}
          <RollingNumber
            className={`${styles.count} ${countSize(formatKoreanNumber(result.wholeCount))}`}
            text={formatKoreanNumber(result.wholeCount)}
          />
          <span className={styles.countUnit}>개</span>
        </p>
        <p className={styles.scale}>{SCALE_LABELS[result.scale]}</p>
      </div>

      <PileStage count={result.count} />

      {result.remainderKRW > 0 && result.wholeCount > 0 ? (
        <p className={styles.remainder}>
          그리고 <strong className="tnum">{formatWon(result.remainderKRW)}</strong>이
          남아요.
        </p>
      ) : null}

      {result.wholeCount === 0 ? (
        <p className={styles.remainder}>
          한 개까지{' '}
          <strong className="tnum">{formatWon(bigMacPriceKRW - priceKRW)}</strong>{' '}
          모자라요.
        </p>
      ) : null}

      {result.wholeCount >= 2 ? (
        <TowerView
          stackCm={result.stackHeightCm}
          burgerCm={result.stackHeightCm / result.count}
          value={height.value}
          analogy={height.analogy}
        />
      ) : null}

      <dl className={styles.facts}>
        <div>
          <dt>다 먹으면</dt>
          <dd className="tnum">{formatCalories(result.calories)}</dd>
          <dd className={styles.sub}>{formatCaloriesAnalogy(result.calories)}</dd>
        </div>
        <div>
          <dt>벌려면</dt>
          <dd className="tnum">{work.text}</dd>
          <dd className={styles.sub}>
            {work.note ? `${work.note}, 최저시급으로` : '최저시급으로 일해서'}
          </dd>
        </div>
      </dl>

      {lookup?.note || lookup?.sourceUrl ? (
        <p className={styles.note}>
          {lookup.note ? <span>{lookup.note}</span> : null}
          {lookup.sourceUrl ? (
            <a
              className={styles.source}
              href={lookup.sourceUrl}
              target="_blank"
              rel="noreferrer noopener"
            >
              출처
            </a>
          ) : null}
        </p>
      ) : null}

      <p className="visually-hidden">
        빅맥 {formatCount(result.wholeCount)}, 총 열량{' '}
        {formatCalories(result.calories)}, 쌓은 높이 {height.value} ({height.analogy}),
        필요 노동시간 {work.text}
        {uncertain ? ', 가격은 추정치입니다' : ''}
      </p>
    </section>
  );
}
