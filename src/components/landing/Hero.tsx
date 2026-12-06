import { formatWon } from '../../domain/format';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { BurgerArt } from './BurgerArt';
import styles from './Hero.module.css';

interface Props {
  bigMacPriceKRW: number;
  calories: number;
  heightCm: number;
  onStart: () => void;
}

/**
 * 첫 장면. 화면에 꽂힌 채로 스크롤하면 버거가 여덟 겹으로 벌어지고, 제목이
 * "계산의 기준" 설명으로 바뀐다. 무엇으로 세는지를 먼저 보여 주고 시작하려는 것이다.
 */
export function Hero({ bigMacPriceKRW, calories, heightCm, onStart }: Props) {
  const ref = useScrollProgress<HTMLElement>('pinned');

  return (
    <section ref={ref} className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.sticky}>
        <div className={styles.copy}>
          <div className={styles.intro}>
            <h1 id="hero-title" className={styles.title}>
              <span className={styles.line}>아무 가격이나,</span>
              <span className={styles.line}>빅맥으로.</span>
            </h1>
            <p className={styles.lede}>
              금액을 넣거나 물건 이름을 고르면 빅맥 몇 개인지 세어 드립니다.
            </p>
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={onStart}>
                계산하기
              </button>
              <a className={styles.link} href="#story">
                어떻게 세는지 보기
              </a>
            </div>
          </div>

          <div className={styles.basis} aria-hidden="true">
            <p className={styles.basisTitle}>모든 계산은 이 한 개에서.</p>
            <p className={styles.basisText}>
              {formatWon(bigMacPriceKRW)}, {calories.toLocaleString('ko-KR')}kcal, 높이{' '}
              {heightCm}cm.
            </p>
          </div>
        </div>

        <div className={styles.art}>
          <BurgerArt />
        </div>

        <p className={styles.scrollHint} aria-hidden="true">
          스크롤해서 펼쳐 보기
        </p>
      </div>
    </section>
  );
}
