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
import { WageNote } from './WageNote';
import { RollingNumber } from './RollingNumber';
import styles from './ResultPanel.module.css';
import { t } from '../i18n';

interface Props {
  subject: string;
  priceKRW: number;
  bigMacPriceKRW: number;
  result: BigMacResult;
  lookup: PriceLookupResult | null;
  /** 내 시급. 없으면 고른 기준의 최저시급으로 센다. */
  wageKRW: number | null;
  onWage: (wageKRW: number | null) => void;
  kept: boolean;
  onKeep: () => void;
}

const SOURCE_BADGE: Record<PriceLookupResult['source'], string | null> = {
  catalog: null,
  shopping: t('쇼핑몰 최저가 기준'),
  estimate: t('추정치'),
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
  wageKRW,
  onWage,
  kept,
  onKeep,
}: Props) {
  const height = formatHeight(result.stackHeightCm);
  const work = formatWorkTime(wageKRW === null ? result.workHours : priceKRW / wageKRW);
  const badge = lookup ? SOURCE_BADGE[lookup.source] : null;
  const uncertain = lookup?.confidence === 'estimated';

  return (
    <section
      className={styles.wrap}
      aria-label={t('환산 결과')}
    >
      <div className={styles.head}>
        <p className={styles.subject}>
          <span className={styles.name}>{subject}</span>
          <span className={`${styles.price} tnum`}>{formatWon(priceKRW)}</span>
        </p>
        <button type="button" className={styles.keep} aria-pressed={kept} onClick={onKeep}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <path d={kept ? 'M2.500 7.500l3 3 6-7' : 'M7 2v10M2 7h10'} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {kept ? t('담았어요') : t('담아 두고 견주기')}
        </button>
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
          <span className={styles.countUnit}>{t('개#결과')}</span>
        </p>
        <p className={styles.scale}>{SCALE_LABELS[result.scale]}</p>
      </div>

      <PileStage count={result.count} />

      {result.remainderKRW > 0 && result.wholeCount > 0 ? (
        <p className={styles.remainder}>
          {t('그리고')}{' '}<strong className="tnum">{formatWon(result.remainderKRW)}</strong>{t('이 남아요.')}
        </p>
      ) : null}

      {result.wholeCount === 0 ? (
        <p className={styles.remainder}>
          {t('한 개까지')}{' '}
          <strong className="tnum">{formatWon(bigMacPriceKRW - priceKRW)}</strong>{' '}{t('모자라요.')}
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
          <dt>{t('다 먹으면')}</dt>
          <dd className="tnum">{formatCalories(result.calories)}</dd>
          <dd className={styles.sub}>{formatCaloriesAnalogy(result.calories)}</dd>
        </div>
        <div>
          <dt>{t('벌려면')}</dt>
          <dd className="tnum">{work.text}</dd>
          <dd className={styles.sub}>
            <WageNote note={work.note} wageKRW={wageKRW} onChange={onWage} />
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
              {t('출처')}
            </a>
          ) : null}
        </p>
      ) : null}

      <p className="visually-hidden">
        {t('빅맥 {0}, 총 열량 {1}, 쌓은 높이 {2} ({3}), 필요 노동시간 {4}{5}', formatCount(result.wholeCount), formatCalories(result.calories), height.value, height.analogy, work.text, uncertain ? t(', 가격은 추정치입니다') : '')}
      </p>
    </section>
  );
}
