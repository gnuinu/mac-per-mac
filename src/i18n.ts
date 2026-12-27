// 화면의 말. 한국어 문장이 그대로 열쇠이고, 번역은 words.ts 에 [영어, 일본어, 중국어] 순서로 있다.
// 고른 언어는 www.gnuinu.com 전체가 함께 쓰는 자리(gnuinu:lang)에 저장한다. 바꾸면 화면을 새로 연다.
import { WORDS } from './words';

export const LANGS = [
  ['ko', '한국어'],
  ['en', 'English'],
  ['ja', '日本語'],
  ['zh', '简体中文'],
] as const;
export type Lang = (typeof LANGS)[number][0];

const KEY = 'gnuinu:lang';
const known = (v: string | null | undefined): Lang | undefined => LANGS.find(([id]) => id === v)?.[0];

function detect(): Lang {
  if (typeof document === 'undefined' || import.meta.env.MODE === 'test') return 'ko';
  const asked = known(new URLSearchParams(location.search).get('lang'));
  try {
    if (asked) localStorage.setItem(KEY, asked);
    const saved = known(localStorage.getItem(KEY));
    if (saved) return saved;
  } catch {
    if (asked) return asked;
  }
  // 검색 로봇에게는 원래의 한국어 화면을 보여 준다
  if (/bot|crawl|spider|preview/i.test(navigator.userAgent)) return 'ko';
  const mine = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2).toLowerCase());
  return mine.includes('ko') ? 'ko' : (mine.map(known).find(Boolean) ?? 'en');
}

export const lang = detect();

/**
 * 한국어 문장을 지금 언어로. {0}, {1} 자리에는 뒤의 값이 차례로 들어간다.
 * 같은 한국어라도 뜻이 다르면 '번#단위'처럼 # 뒤에 구별하는 말을 적는다. 화면에는 나오지 않는다.
 */
export function t(ko: string, ...values: unknown[]): string {
  const text = lang === 'ko' ? undefined : WORDS[ko]?.[lang === 'en' ? 0 : lang === 'ja' ? 1 : 2];
  const filled = (text ?? ko.replace(/#.*$/, '')).replace(/\{(\d)\}/g, (_, i) => String(values[+i]));
  // 영어는 하나일 때 s 를 뗀다
  return lang === 'en' ? filled.replace(/(^|[^\d,.])1 (Big Mac|year|month|day|hour)s\b/g, (_, a, b) => `${a}1 ${b}`) : filled;
}

export function setLang(next: string) {
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // 저장이 막힌 브라우저에서는 주소로 넘긴다
  }
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  try {
    if (localStorage.getItem(KEY) !== next) url.searchParams.set('lang', next);
  } catch {
    url.searchParams.set('lang', next);
  }
  if (url.href === location.href) location.reload();
  else {
    history.replaceState(null, '', url);
    location.reload();
  }
}

type Translated = Partial<Record<Lang, string[]>>;
/** prices.json 의 이름, 메모처럼 데이터가 스스로 가진 번역. i 는 순서다. */
export function own(raw: unknown, i: number, ko: string): string {
  return (lang !== 'ko' && (raw as Translated | undefined)?.[lang]?.[i]) || ko;
}

/** 문서의 언어와 제목을 맞춘다. 화면을 그리기 전에 한 번 부른다. */
export function applyLang(title: string) {
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  document.title = title;
}
