import { useEffect, useState, type ReactNode } from 'react';
import { BurgerIcon } from '../icons/BurgerIcon';
import { HomeLink } from './HomeLink';
import styles from './Nav.module.css';
import { t } from '../../i18n';

interface Props {
  /** 오른쪽 끝에 놓을 것. 나라 고르기. */
  trailing: ReactNode;
}

const LINKS = [
  { href: '#story', label: t('세는 법') },
  { href: '#calc', label: t('계산하기') },
  { href: '#world', label: t('나라별') },
];

/**
 * 막대 바로 밑에 검은 구간(`data-nav-theme="dark"`)이 지나가는지.
 * 흰 반투명 막대를 검은 면 위에 그대로 두면 탁한 회색으로 보인다.
 */
function useDarkBehind(): boolean {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const probe = 26; // 막대 높이의 절반쯤
      const covers = (y: number) =>
        [...document.querySelectorAll('[data-nav-theme="dark"]')].some((el) => {
          const rect = el.getBoundingClientRect();
          return rect.top <= y && rect.bottom >= y;
        });
      setDark(covers(probe));
      // 아이폰 사파리는 아래 주소 막대 뒤를 문서 바탕색으로 칠한다. 검은 구간에서 흰 띠가 뜨지 않게.
      document.documentElement.classList.toggle('night', covers(window.innerHeight));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      document.documentElement.classList.remove('night');
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return dark;
}

/** 화면 위에 늘 떠 있는 반투명 막대. 뒤의 장면이 비쳐 보인다. */
export function Nav({ trailing }: Props) {
  const dark = useDarkBehind();

  return (
    <header className={styles.nav} data-theme={dark ? 'dark' : 'light'}>
      <div className={styles.inner}>
        <HomeLink className={styles.home} />
        <a href="#top" className={styles.brand} aria-label={t('빅맥계산기, 맨 위로')}>
          <BurgerIcon className={styles.mark} />
          {t('빅맥계산기')}
        </a>
        <nav className={styles.links} aria-label={t('구간')}>
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className={styles.link}>
              {link.label}
            </a>
          ))}
        </nav>
        <div className={styles.trailing}>{trailing}</div>
      </div>
    </header>
  );
}
