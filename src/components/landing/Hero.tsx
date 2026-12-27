import { useRef, useState, type FormEvent } from 'react';
import { formatWon } from '../../domain/format';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { BurgerArt, type BurgerArtHandle } from './BurgerArt';
import styles from './Hero.module.css';
import { t } from '../../i18n';

interface Props {
  bigMacPriceKRW: number;
  calories: number;
  heightCm: number;
  /** 금액을 넣고 누르면 그 금액으로, 비워 두면 그냥 계산 구간으로 간다. */
  onStart: (priceKRW: number | null) => void;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));

/**
 * 첫 장면. 화면에 꽂힌 채로 스크롤하면 버거의 재료가 펼쳐지고, 제목이
 * "계산의 기준" 설명으로 바뀐다. 무엇으로 세는지를 먼저 보여 주고 시작하려는 것이다.
 */
export function Hero({ bigMacPriceKRW, calories, heightCm, onStart }: Props) {
  const [amount, setAmount] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    const digits = amount.replace(/\D/g, '');
    (document.activeElement as HTMLElement | null)?.blur();
    onStart(digits ? Number(digits) : null);
  }

  const reduced = useReducedMotion();
  const intro = useRef<HTMLDivElement>(null);
  const basis = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const burger = useRef<BurgerArtHandle>(null);

  const ref = useScrollProgress<HTMLElement>('leave', (p) => {
    if (reduced || !intro.current || !basis.current || !art.current || !veil.current) return;
    const narrow = window.innerWidth <= 640;
    // 눕힌 휴대폰에서는 버거가 처음부터 제자리에 있다. Hero.module.css의 조건과 같다.
    const flat = window.innerHeight <= 480 && window.innerWidth >= 544;
    const scene = narrow ? 2.4 : 2.65;
    const start = narrow ? 0.06 : 0.078;
    const gone = p * scene;
    const open = clamp((gone - start) / (narrow ? 0.55 : 0.715));
    const peel = Math.max(0, (gone - start) / (scene - 1 - start));
    const near = narrow ? 0.22 * (1 - Math.min(1, open * 4)) : 0.08 * (1 - open);

    intro.current.style.opacity = String(clamp(1 - open * 2.2));
    intro.current.style.transform = `translate3d(0, ${-40 * open}px, 0)`;
    intro.current.style.visibility = open > 0.46 ? 'hidden' : 'visible';
    basis.current.style.opacity = String(clamp((open - 0.45) * 3));
    basis.current.style.transform = `translate3d(0, ${30 * (1 - open)}px, 0)`;
    art.current.style.transform = flat
      ? 'none'
      : `translate3d(0, ${(1 - open) * 27}%, 0) scale(${1 + near})`;
    // 꽂힌 구간이 끝나 위로 밀려나는 동안에도 사라지는 경계는 화면 위쪽에 머문다.
    veil.current.style.transform = `translate3d(0, ${Math.max(0, gone - scene + 1) * 100}vh, 0)`;
    if (hint.current) hint.current.style.opacity = String(clamp(1 - gone * 10));
    burger.current?.paint(open, peel);
  });

  return (
    <section ref={ref} className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.sticky}>
        <div className={styles.copy}>
          <div ref={intro} className={styles.intro}>
            <h1 id="hero-title" className={styles.title}>
              <span className={styles.line}>{t('아무 가격이나,')}</span>
              <span className={styles.line}>{t('빅맥으로.')}</span>
            </h1>
            <p className={styles.lede}>
              {t('금액을 넣거나 물건 이름을 고르면 빅맥 몇 개인지 세어 드립니다.')}
            </p>
            <div className={styles.actions}>
              <form className={styles.ask} onSubmit={submit}>
                <input
                  className={styles.askInput}
                  inputMode="numeric"
                  enterKeyHint="go"
                  autoComplete="off"
                  aria-label={t('금액(원)')}
                  placeholder="1,499,000"
                  value={amount}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 15);
                    setAmount(digits ? Number(digits).toLocaleString('en-US') : '');
                  }}
                />
                <span className={styles.askUnit}>{t('원')}</span>
                <button type="submit" className={styles.primary}>
                  {t('세어 보기')}
                </button>
              </form>
              <a className={styles.link} href="#story">
                {t('어떻게 세는지 보기')}
              </a>
            </div>
          </div>

          <div ref={basis} className={styles.basis} aria-hidden="true">
            <p className={styles.basisTitle}>{t('모든 계산은 이 한 개에서.')}</p>
            <p className={styles.basisText}>
              {t('{0}, {1}kcal, 높이 {2}cm.', formatWon(bigMacPriceKRW), calories.toLocaleString('en-US'), heightCm)}
            </p>
          </div>
        </div>

        <div ref={art} className={styles.art}>
          <BurgerArt ref={burger} />
        </div>
        <div ref={veil} className={styles.veil} aria-hidden="true" />

        <p ref={hint} className={styles.scrollHint} aria-hidden="true">
          {t('스크롤해서 펼쳐 보기')}
        </p>
      </div>
    </section>
  );
}
