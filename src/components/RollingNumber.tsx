import { useEffect, useState, type CSSProperties } from 'react';
import styles from './RollingNumber.module.css';

interface Props {
  /** 이미 포맷된 문자열. "1만 2,345"처럼 숫자 아닌 글자가 섞여도 된다. */
  text: string;
  className?: string | undefined;
}

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * 숫자 자리마다 0~9 띠를 세워 두고 굴려서 값을 보여준다. 계량기처럼.
 *
 * 값이 바뀌면 "무엇이 바뀌었는지"를 움직임으로 보여주는 게 목적이라, 바뀐 자리만
 * 구른다. 자리는 오른쪽부터 센다 — 162에서 1,620이 되어도 일의 자리는 일의
 * 자리끼리 이어진다. 화면 낭독기는 띠를 읽지 않고 aria-label의 완성된 값을 읽는다.
 */
export function RollingNumber({ text, className }: Props) {
  // 첫 렌더는 0에서 출발해야 구르는 게 보인다.
  const [shown, setShown] = useState(() => text.replace(/\d/g, '0'));

  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(text));
    return () => cancelAnimationFrame(frame);
  }, [text]);

  const chars = [...shown];
  const total = chars.length;

  return (
    <span className={`${styles.wrap} ${className ?? ''}`} aria-label={text} role="text">
      {chars.map((char, index) => {
        const fromRight = total - index;
        if (!/\d/.test(char)) {
          return (
            <span key={`s${fromRight}`} className={styles.static} aria-hidden="true">
              {char}
            </span>
          );
        }
        return (
          <span
            key={`d${fromRight}`}
            className={styles.column}
            aria-hidden="true"
            style={
              {
                '--digit': Number(char),
                '--delay': `${Math.min(index, 8) * 40}ms`,
              } as CSSProperties
            }
          >
            <span className={styles.strip}>
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
