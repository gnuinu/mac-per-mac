import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  formatHeight,
  formatKoreanNumber,
  formatWon,
  formatWorkTime,
} from '../../domain/format';
import type { BigMacResult, CatalogItem } from '../../domain/types';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { HeightCompare } from '../HeightCompare';
import { RollingNumber } from '../RollingNumber';
import { Glyph } from '../pixel/Glyph';
import styles from './Story.module.css';

interface Props {
  item: CatalogItem;
  result: BigMacResult;
  bigMacPriceKRW: number;
  wageKRW: number;
}

/** 점 하나가 빅맥 몇 개인지 정할 때 넘지 않을 점 개수. */
const MAX_DOTS = 240;
const MAX_BLOCKS = 48;
const HOURS_PER_DAY = 8;

interface Step {
  heading: string;
  body: string;
  value: string;
  visual: ReactNode;
}

/**
 * 계산 한 번을 네 장면으로 풀어 보여 준다. 화면에 꽂힌 채로 스크롤하면 장면이
 * 바뀌고, 장면 안에서도 점·칸이 스크롤만큼 차오른다. 숫자는 전부 진짜 데이터에서
 * 계산하므로, 가격이나 기준 나라가 바뀌면 이야기도 따라 바뀐다.
 */
export function Story({ item, result, bigMacPriceKRW, wageKRW }: Props) {
  const [step, setStep] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  const steps = buildSteps({ item, result, bigMacPriceKRW, wageKRW });
  const count = steps.length;

  const ref = useScrollProgress<HTMLElement>('pinned', (p) => {
    const scaled = Math.min(count - 0.0001, p * count);
    const index = Math.floor(scaled);
    // 장면 안의 진행은 상태로 올리지 않는다. 점마다 리렌더할 이유가 없다.
    stageRef.current?.style.setProperty('--sp', (scaled - index).toFixed(3));
    setStep((prev) => (prev === index ? prev : index));
  });

  return (
    <section
      ref={ref}
      id="story"
      className={styles.story}
      data-nav-theme="dark"
      style={{ '--steps': count } as CSSProperties}
      aria-label="계산이 어떻게 이루어지는지"
    >
      <div className={styles.sticky}>
        <div className={styles.text}>
          {steps.map((s, index) => (
            <div
              key={s.heading}
              className={styles.step}
              data-active={index === step}
              aria-hidden={index !== step}
            >
              <h2 className={styles.heading}>{s.heading}</h2>
              <p className={styles.body}>{s.body}</p>
            </div>
          ))}
          <ol className={styles.progress} aria-hidden="true">
            {steps.map((s, index) => (
              <li key={s.heading} data-on={index <= step} />
            ))}
          </ol>
        </div>

        <div ref={stageRef} className={styles.stage}>
          {steps.map((s, index) =>
            index === step ? (
              <div key={index} className={styles.scene}>
                <p className={styles.value}>
                  <RollingNumber text={s.value} />
                </p>
                <div className={styles.visual}>{s.visual}</div>
              </div>
            ) : null,
          )}
        </div>
      </div>
    </section>
  );
}

function buildSteps({ item, result, bigMacPriceKRW, wageKRW }: Props): Step[] {
  const height = formatHeight(result.stackHeightCm);
  const work = formatWorkTime(result.workHours);

  const whole = Math.max(0, Math.floor(result.count));
  const perDot = Math.max(1, Math.ceil(whole / MAX_DOTS));
  const dots = Math.ceil(whole / perDot);

  const byDay = result.workHours >= HOURS_PER_DAY;
  const unitHours = byDay ? HOURS_PER_DAY : 1;
  const blocks = Math.min(MAX_BLOCKS, Math.max(1, Math.ceil(result.workHours / unitHours)));
  const perBlock = byDay && result.workHours / HOURS_PER_DAY > MAX_BLOCKS
    ? Math.ceil(result.workHours / HOURS_PER_DAY / MAX_BLOCKS)
    : 1;

  return [
    {
      heading: '가격표 하나에서 시작합니다.',
      body: `${item.name}, ${formatWon(item.priceKRW)}.`,
      value: formatWon(item.priceKRW),
      visual: (
        <div className={styles.tag}>
          <Glyph item={item} size={160} className={styles.glyph} />
          <span className={styles.tagName}>{item.name}</span>
        </div>
      ),
    },
    {
      heading: '빅맥 한 개 값으로 나눕니다.',
      body:
        result.remainderKRW > 0
          ? `한 개 ${formatWon(bigMacPriceKRW)}. 다 사고 나면 ${formatWon(result.remainderKRW)}이 남습니다.`
          : `한 개 ${formatWon(bigMacPriceKRW)}. 남는 돈 없이 딱 떨어집니다.`,
      value: `${formatKoreanNumber(whole)}개`,
      visual: (
        <div className={styles.dotsWrap}>
          <div
            className={styles.dots}
            style={{ '--cols': Math.ceil(Math.sqrt(dots * 1.6)) } as CSSProperties}
          >
            {Array.from({ length: dots }, (_, i) => (
              <span
                key={i}
                className={styles.dot}
                style={{ '--k': i / dots } as CSSProperties}
              />
            ))}
          </div>
          {perDot > 1 ? (
            <p className={styles.legend}>점 하나가 빅맥 {formatKoreanNumber(perDot)}개입니다.</p>
          ) : null}
        </div>
      ),
    },
    {
      heading: '그만큼 쌓아 올리면',
      body: `${height.analogy}입니다.`,
      value: height.value,
      visual: (
        <HeightCompare
          className={styles.compare}
          stackCm={result.stackHeightCm}
          comparison={height.comparison}
          burgerCount={result.count}
        />
      ),
    },
    {
      heading: '그 돈을 벌려면',
      body: `최저시급 ${formatWon(Math.round(wageKRW))}을 받으며 일해야 하는 시간입니다.${work.note ? ` ${work.note}.` : ''}`,
      value: work.text,
      visual: (
        <div className={styles.dotsWrap}>
          <div className={styles.blocks}>
            {Array.from({ length: blocks }, (_, i) => (
              <span
                key={i}
                className={styles.block}
                style={{ '--k': i / blocks } as CSSProperties}
              />
            ))}
          </div>
          <p className={styles.legend}>
            {byDay
              ? perBlock > 1
                ? `칸 하나가 하루 8시간씩 ${perBlock}일입니다.`
                : '칸 하나가 하루 8시간입니다.'
              : '칸 하나가 한 시간입니다.'}
          </p>
        </div>
      ),
    },
  ];
}
