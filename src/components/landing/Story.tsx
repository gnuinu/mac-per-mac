import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  formatHeight,
  formatKoreanNumber,
  formatWon,
  formatWorkTime,
} from '../../domain/format';
import type { BigMacResult, CatalogItem } from '../../domain/types';
import { useBurgerSprite } from '../../hooks/useBurgerSprite';
import { canvasFont, useCanvasSize } from '../../hooks/useCanvasSize';
import { useLandmarks } from '../../hooks/useLandmarks';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { drawBurger } from '../../pile/drawPile';
import { burgerSize, planPile } from '../../pile/plan';
import { PileWorld, recordPile, type PileFilm } from '../../pile/world';
import { cameraAt, drawTower } from '../../tower/draw';
import { ItemIcon } from '../item/ItemIcon';
import styles from './Story.module.css';
import { t as tr } from '../../i18n';

interface Props {
  item: CatalogItem;
  result: BigMacResult;
  bigMacPriceKRW: number;
  wageKRW: number;
  burgerCm: number;
}

const HOURS_PER_DAY = 8;
const MAX_DAYS = 40;
/** 장면마다 스크롤을 얼마나 쓸지. 쏟아지고 물러나는 장면을 길게 본다. */
const SPANS = [0.7, 1.25, 1.75, 1.1];
const TOTAL = SPANS.reduce((a, b) => a + b, 0);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);

/** 전체 진행을 몇 번째 장면의 어디쯤인지로 바꾼다. */
function locate(p: number): [number, number] {
  let at = clamp(p) * TOTAL;
  for (let i = 0; i < SPANS.length; i++) {
    const span = SPANS[i]!;
    if (at < span || i === SPANS.length - 1) return [i, Math.min(1, at / span)];
    at -= span;
  }
  return [SPANS.length - 1, 1];
}

/**
 * 계산 한 번을 네 장면으로 풀어 보여 준다. 스크롤이 곧 재생 막대라서 되돌리면
 * 쏟아진 버거가 도로 올라간다. 숫자는 전부 진짜 데이터에서 계산하므로, 가격이나
 * 기준 나라가 바뀌면 이야기도 따라 바뀐다.
 */
export function Story({ item, result, bigMacPriceKRW, wageKRW, burgerCm }: Props) {
  const [step, setStep] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const valueRef = useRef<HTMLParagraphElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const painted = useRef(false);
  const render = useRef<(p: number) => void>(() => undefined);
  const size = useCanvasSize(canvasRef);
  const sprite = useBurgerSprite();
  const [film, setFilm] = useState<{ film: PileFilm; px: number } | null>(null);

  const whole = result.wholeCount;
  const { shown, per } = planPile(whole);
  const stackCm = whole * burgerCm;
  const landmarks = useLandmarks(stackCm, true);
  const height = formatHeight(result.stackHeightCm);
  const work = formatWorkTime(result.workHours);
  const days = useMemo(() => buildDays(result.workHours), [result.workHours]);

  // 녹화는 화면이 멈칫하지 않게 조금씩 나눠 한다.
  const w = size?.w ?? 0;
  const h = size?.h ?? 0;
  useEffect(() => {
    if (w === 0 || shown === 0) return;
    const px = burgerSize(shown, w, h * 0.86);
    const tape = recordPile(new PileWorld(shown, w / px, h / px, 11, 2.2));
    let timer = 0;
    const work = () => {
      const until = performance.now() + 4;
      while (performance.now() < until) {
        const next = tape.next();
        if (next.done) {
          setFilm({ film: next.value, px });
          return;
        }
      }
      timer = window.setTimeout(work, 12);
    };
    timer = window.setTimeout(work, 400);
    return () => window.clearTimeout(timer);
  }, [w, h, shown]);

  useEffect(() => {
    const font = canvasFont();
    render.current = (p) => {
      const [scene, t] = locate(p);
      const value = valueRef.current;
      if (value) {
        const text =
          scene === 0
            ? ''
            : scene === 1
              ? tr('{0}개', formatKoreanNumber(Math.round(whole * landed(film?.film, t, shown))))
              : scene === 2
                ? formatHeight(result.stackHeightCm * clamp(t / 0.3)).value
                : t > 0.88
                  ? work.text
                  : formatWorkTime(result.workHours * Math.max(0.02, t / 0.88)).text;
        if (value.textContent !== text) value.textContent = text;
      }
      swing(tagRef.current, scene === 0 ? t : 1);
      stamp(cardRef.current, scene === 3 ? t : 0);

      if (!size || !sprite) return;
      const { ctx } = size;
      if (scene === 1 && film) paintFilm(film, t);
      else if (scene === 2 && film) paintTower(film, t);
      else if (painted.current) ctx.clearRect(0, 0, size.w, size.h);
      painted.current = scene === 1 || scene === 2;
    };

    const paintFilm = (reel: NonNullable<typeof film>, t: number) => {
      const { ctx, w, h } = size!;
      ctx.clearRect(0, 0, w, h);
      eachBurger(reel, t, (_i, x, y, angle) => drawBurger(ctx, sprite!, x, y, reel.px, angle), w, h);
    };

    const paintTower = (reel: NonNullable<typeof film>, t: number) => {
      const { ctx, w, h } = size!;
      const lift = clamp(t / 0.3);
      const zoom = clamp((t - 0.34) / 0.6);
      const cam = cameraAt(zoom, stackCm, burgerCm, w, h);
      const up = Math.floor(lift * shown + 0.001);
      ctx.globalAlpha = 1;
      const { topY } = drawTower(ctx, w, h, { stackCm: up * per * burgerCm, burgerCm: burgerCm * per, night: true }, cam, sprite!, font, zoom > 0 ? 1 : 0);
      if (lift >= 1) return;
      // 아직 쌓이지 않은 버거는 더미에서 탑 꼭대기로 날아간다.
      const slot = burgerCm * per * cam.scale;
      eachBurger(
        reel,
        1,
        (i, x, y, angle) => {
          if (i < up) return;
          const k = ease(clamp((lift * shown - i + 14) / 14));
          const ty = Math.max(topY - slot * (i - up + 0.5), -slot);
          const bend = Math.sin(k * Math.PI) * h * 0.12;
          drawBurger(ctx, sprite!, x + (cam.x - x) * k, y + (ty - y) * k - bend, reel.px + (slot / sprite!.ratio - reel.px) * k, angle * (1 - k));
        },
        w,
        h,
      );
    };

    render.current(progress.current);
  }, [size, sprite, landmarks, film, whole, shown, per, stackCm, burgerCm, result, work.text]);

  const ref = useScrollProgress<HTMLElement>('pinned', (p) => {
    progress.current = p;
    render.current(p);
    const [scene] = locate(p);
    setStep((prev) => (prev === scene ? prev : scene));
  });

  const steps = [
    { heading: tr('가격표 하나에서 시작합니다.'), body: `${item.name}, ${formatWon(item.priceKRW)}.` },
    {
      heading: tr('빅맥으로 바꾸면'),
      body:
        result.remainderKRW > 0
          ? tr('한 개 {0}. 다 사고 나면 {1}이 남습니다.', formatWon(bigMacPriceKRW), formatWon(result.remainderKRW))
          : tr('한 개 {0}. 남는 돈 없이 딱 떨어집니다.', formatWon(bigMacPriceKRW)),
      note: per > 1 ? tr('그림의 버거 하나가 빅맥 {0}개입니다.', formatKoreanNumber(per)) : null,
    },
    { heading: tr('한 줄로 쌓으면'), body: tr('{0}. 옆에 선 것들도 실제 크기 비율입니다.', height.analogy) },
    {
      heading: tr('그 돈을 벌려면'),
      body: tr('최저시급 {0}으로 {1}. {2}', formatWon(Math.round(wageKRW)), work.text, work.note ? tr('{0}입니다.', work.note) : '').trim(),
    },
  ];

  return (
    <section
      ref={ref}
      id="story"
      className={styles.story}
      data-nav-theme="dark"
      style={{ '--steps': TOTAL } as CSSProperties}
      aria-label={tr('계산이 어떻게 이루어지는지')}
    >
      <div className={styles.sticky}>
        <div className={styles.stage} data-scene={step} aria-hidden="true">
          <canvas ref={canvasRef} className={styles.canvas} />
          <span className={styles.veil} />

          <div ref={tagRef} className={styles.hang}>
            <span className={styles.string} />
            <div className={styles.tag}>
              <ItemIcon item={item} size={72} className={styles.icon} />
              <span className={styles.tagName}>{item.name}</span>
              <span className={styles.tagPrice}>{tr('{0}원', item.priceKRW.toLocaleString('en-US'))}</span>
            </div>
          </div>

          <div ref={cardRef} className={styles.card}>
            <p className={styles.cardTitle}>
              {tr('출근 카드')}{' '}<span>{days.per > 1 ? tr('한 칸에 {0}일', days.per) : days.hourly ? tr('한 칸에 1시간') : tr('하루 8시간')}</span>
            </p>
            <p className={styles.goal}>
              <span>{tr('살 것')}</span>
              {item.name}
            </p>
            {days.weekly ? (
              <p className={styles.week}>
                {[tr('월#요일'), tr('화#요일'), tr('수#요일'), tr('목#요일'), tr('금#요일')].map((day, i) => (
                  <span key={i}>{day}</span>
                ))}
              </p>
            ) : null}
            <ol className={styles.days} data-cells={days.cells} style={{ '--cols': days.cols } as CSSProperties}>
              {Array.from({ length: days.cells }, (_, i) => (
                <li
                  key={i}
                  style={{ '--turn': `${((i * 47) % 24) - 12}deg` } as CSSProperties}
                >
                  <span className={styles.dayNo}>{days.hourly ? `${i + 1}h` : i * days.per + 1}</span>
                  <span className={styles.stamp} data-long={i === days.cells - 1 && days.rest.length > 2}>
                    {i === days.cells - 1 && days.rest ? days.rest : tr('출근')}
                  </span>
                </li>
              ))}
              {Array.from({ length: (days.cols - (days.cells % days.cols)) % days.cols }, (_, i) => (
                <li key={`blank${i}`} />
              ))}
            </ol>
          </div>
        </div>

        <div className={styles.text}>
          {steps.map((s, index) => (
            <div key={s.heading} className={styles.step} data-active={index === step} aria-hidden={index !== step}>
              <h2 className={styles.heading}>{s.heading}</h2>
              <p className={styles.body}>{s.body}</p>
              {s.note ? <p className={styles.note}>{s.note}</p> : null}
            </div>
          ))}
          <p ref={valueRef} className={styles.value} aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}

/** 이 시각까지 바닥에 내려온 버거의 비율. */
function landed(film: PileFilm | undefined, t: number, shown: number): number {
  if (!film || shown === 0) return clamp(t / 0.9);
  const now = filmTime(film, t);
  let n = 0;
  while (n < shown && film.startAt[n]! + 0.45 <= now) n++;
  return n / shown;
}

/** 장면의 9할에서 다 쏟아지고, 나머지는 쌓인 모습을 보여 준다. */
const filmTime = (film: PileFilm, t: number) => clamp(t / 0.9) * (film.frames - 1) * film.gap;

function eachBurger(
  { film, px }: { film: PileFilm; px: number },
  t: number,
  draw: (i: number, x: number, y: number, angle: number) => void,
  _w: number,
  h: number,
) {
  const now = filmTime(film, t);
  const f = now / film.gap;
  const a = Math.min(film.frames - 1, Math.floor(f));
  const b = Math.min(film.frames - 1, a + 1);
  const k = f - a;
  const stride = film.count * 3;
  for (let i = 0; i < film.count; i++) {
    if (film.startAt[i]! > now) continue;
    const pa = a * stride + i * 3;
    const pb = b * stride + i * 3;
    const at = (o: number) => film.data[pa + o]! + (film.data[pb + o]! - film.data[pa + o]!) * k;
    // 기울기는 ±180도를 넘나들 수 있어 사이 값을 내지 않는다.
    draw(i, at(0) * px, h - 4 - at(1) * px, film.data[pa + 2]!);
  }
}

/** 가격표. 들어오면서 흔들리다 멎고, 끝에서 뚝 떨어진다. 뒤이어 버거가 떨어진다. */
function swing(el: HTMLElement | null, t: number) {
  if (!el) return;
  const angle = Math.cos(t * 13) * (window.innerWidth < 600 ? 8 : 15) * (1 - t) ** 1.6;
  const away = clamp((t - 0.7) / 0.3);
  el.style.transform = `translateY(${(away * away * 115).toFixed(1)}vh) rotate(${(angle + away * away * 28).toFixed(2)}deg)`;
  el.style.visibility = away >= 1 ? 'hidden' : 'visible';
}

/** 스크롤만큼 도장을 하루씩 찍는다. 찍힘이 바뀐 칸만 건드린다. */
function stamp(card: HTMLElement | null, t: number) {
  const list = card?.querySelector('ol');
  if (!list) return;
  // 줄을 채우려고 둔 빈칸에는 찍지 않는다.
  const count = Number(list.dataset.cells);
  for (let i = 0; i < count; i++) {
    const cell = list.children[i] as HTMLElement;
    const on = t * 1.12 > (i + 0.5) / count;
    if ((cell.dataset.on === 'true') !== on) cell.dataset.on = String(on);
  }
}

interface Days {
  cells: number;
  cols: number;
  /** 한 칸이 며칠인지. */
  per: number;
  hourly: boolean;
  /** 월화수목금으로 줄을 맞출 수 있는지. */
  weekly: boolean;
  rest: string;
}

function buildDays(hours: number): Days {
  if (hours < HOURS_PER_DAY) {
    const cells = Math.max(1, Math.ceil(hours));
    return { cells, cols: 4, per: 1, hourly: true, weekly: false, rest: '' };
  }
  const days = hours / HOURS_PER_DAY;
  const per = Math.max(1, Math.ceil(days / MAX_DAYS));
  const left = Math.round((days - Math.floor(days)) * HOURS_PER_DAY);
  const cells = Math.ceil(days / per - 0.001);
  const weekly = per === 1 && cells <= 20;
  return {
    cells,
    cols: weekly ? 5 : 8,
    per,
    hourly: false,
    weekly,
    rest: per === 1 && left > 0 ? tr('{0}시간', left) : '',
  };
}
