/**
 * 숫자 포맷팅. 표시용 문자열만 만들고, 계산은 하지 않는다.
 */

/**
 * 비유에 쓰는 대상. UI가 그림을 그릴 수 있도록 문자열이 아니라 구조로 돌려준다.
 * 도메인은 어떤 그림을 쓸지 모른다 — id만 주고, 스프라이트 선택은 UI 몫이다.
 */
import { lang, t } from '../i18n';
export type LandmarkId =
  | 'bigmac'
  | 'person'
  | 'giraffe'
  | 'apartment'
  | 'building63'
  | 'lotteTower'
  | 'hallasan'
  | 'everest'
  | 'stratosphere'
  | 'karman'
  | 'iss'
  | 'moon';

export interface Landmark {
  id: LandmarkId;
  name: string;
  cm: number;
  /** 개수를 셀 때 붙는 단위. "개" / "명" / "마리" */
  counter: string;
}

export interface HeightComparison {
  landmark: Landmark;
  /** 쌓은 높이 ÷ 랜드마크 높이. */
  ratio: number;
}

export interface FormattedHeight {
  /** 상황에 맞는 단위로 변환한 값. 예: "21.2m" */
  value: string;
  /** 비유 문자열. 예: "63빌딩 2.4개 높이" */
  analogy: string;
  /** 같은 비유를 그림으로 그리기 위한 재료. */
  comparison: HeightComparison;
}

/** 사람 키. 비교 그림에서 눈대중 기준으로 늘 함께 그린다. */
export const PERSON_HEIGHT_CM = 173;

export interface FormattedDuration {
  /** 예: "16일 4시간" */
  text: string;
  /** 기준 설명. 없으면 빈 문자열. 예: "하루 8시간 근무 기준" */
  note: string;
}

const KOREAN_UNITS = [
  { value: 1e16, suffix: t('경') },
  { value: 1e12, suffix: t('조') },
  { value: 1e8, suffix: t('억') },
  { value: 1e4, suffix: t('만') },
  { value: 1, suffix: '' },
] as const;

/** 위에서부터 최대 몇 개 그룹까지 표기할지. 2를 넘으면 읽기 어려워진다. */
const MAX_GROUPS = 2;

function withCommas(n: number): string {
  return n.toLocaleString('en-US');
}

const ENGLISH_UNITS = [
  [1e15, 'quadrillion'],
  [1e12, 'trillion'],
  [1e9, 'billion'],
  [1e6, 'million'],
] as const;

/** 천만부터는 "12.7 million"처럼 줄인다. */
function formatEnglishNumber(n: number): string {
  const unit = Math.abs(n) < 1e7 ? undefined : ENGLISH_UNITS.find(([value]) => Math.abs(n) >= value);
  return unit ? `${(n / unit[0]).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${unit[1]}` : withCommas(n);
}

/**
 * 한국식 단위로 표기한다. 일본어와 중국어도 네 자리씩 끊는 것이 같아 단위만 바꾼다. 4자리씩 경/조/억/만 그룹으로 쪼갠 뒤, 위에서부터
 * 최대 두 그룹만 남긴다.
 *
 *   12345         → "1만 2,345"
 *   320_000_000   → "3억 2,000만"
 *   1_234_567_890_000 → "1조 2,345억"
 */
export function formatKoreanNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (lang === 'en') return formatEnglishNumber(Math.round(n));

  const sign = n < 0 ? '-' : '';
  const rounded = Math.round(Math.abs(n));
  if (rounded === 0) return '0';
  if (rounded < KOREAN_UNITS[3].value) return sign + withCommas(rounded);

  let rest = rounded;
  const groups: { q: number; suffix: string }[] = [];
  for (const unit of KOREAN_UNITS) {
    const q = Math.floor(rest / unit.value);
    rest -= q * unit.value;
    groups.push({ q, suffix: unit.suffix });
  }

  const firstIndex = groups.findIndex((g) => g.q > 0);
  const parts = groups
    .slice(firstIndex, firstIndex + MAX_GROUPS)
    // 창 안에 0인 그룹이 섞이면 "1억 0만"이 되므로 버린다.
    .filter((g) => g.q > 0)
    .map((g) => `${withCommas(g.q)}${g.suffix}`);

  return sign + parts.join(lang === 'ko' ? ' ' : '');
}

/** 예: "1만 2,345개" */
export function formatCount(n: number): string {
  return t('{0}개', formatKoreanNumber(n));
}

/** 예: "5,700원" */
export function formatWon(n: number): string {
  return t('{0}원', formatKoreanNumber(n));
}

/** 예: "123만 4,567kcal" */
export function formatCalories(kcal: number): string {
  return `${formatKoreanNumber(kcal)}${lang === 'en' ? ' ' : ''}kcal`;
}

/**
 * 열량 비유 사다리. 높이 사다리와 같은 짜임이다 — kcal 오름차순이고,
 * 이웃과 최소 몇 배씩 벌려 두었다. 촘촘하면 무엇을 넣든 "1.1번"만 나와서
 * 사다리가 있으나 마나 해진다.
 *
 * 걷기는 체중 70kg 기준 1km에 약 50kcal로 잡았다.
 */
export interface Activity {
  id: string;
  name: string;
  kcal: number;
  counter: string;
}

export const ACTIVITIES: readonly Activity[] = [
  { id: 'stairs', name: t('계단 한 층 오르기'), kcal: 5, counter: t('번') },
  { id: 'walk1km', name: t('한 정거장 걷기'), kcal: 50, counter: t('번') },
  { id: 'namsan', name: t('남산 오르기'), kcal: 300, counter: t('번') },
  { id: 'marathon', name: t('마라톤 완주'), kcal: 2_800, counter: t('번') },
  { id: 'seoulBusan', name: t('서울에서 부산까지 걷기'), kcal: 20_000, counter: t('번') },
  { id: 'earth', name: t('지구 한 바퀴 걷기'), kcal: 2_000_000, counter: t('번') },
];

export interface ActivityComparison {
  activity: Activity;
  ratio: number;
}

/** 비율이 1 이상인 것 중 가장 큰 활동을 고른다. pickLandmark와 같은 규칙. */
export function pickActivity(kcal: number): ActivityComparison {
  const first = ACTIVITIES[0]!;
  if (!Number.isFinite(kcal) || kcal <= 0) return { activity: first, ratio: 0 };

  let picked = first;
  for (const activity of ACTIVITIES) {
    if (kcal / activity.kcal >= 1) picked = activity;
    else break;
  }
  return { activity: picked, ratio: kcal / picked.kcal };
}

/** "서울에서 부산까지 걷기 4.6번". 지표 아래 한 줄로 붙는다. */
export function formatCaloriesAnalogy(kcal: number): string {
  const { activity, ratio } = pickActivity(kcal);
  if (ratio <= 0) return t('아직 아무것도 안 먹었어요');
  if (ratio < 1) return t('{0}의 {1}배', activity.name, trim1(ratio));
  return `${activity.name} ${trim1(ratio)}${activity.counter}`;
}

/** 소수 1자리까지 보여주되, 정수면 소수점을 떼어낸다. */
function trim1(n: number): string {
  if (n >= 10_000) return formatKoreanNumber(Math.round(n));
  const fixed = n.toFixed(1);
  return fixed.endsWith('.0') ? withCommas(Number(fixed)) : fixed;
}

/**
 * 비유 사다리. cm 오름차순으로 정렬되어 있어야 한다.
 *
 * 이웃한 랜드마크가 너무 가까우면 비유가 늘 "1.1개"로만 나와 재미가 없다.
 * 남산(262m)·백두산(2744m)처럼 바로 아래 항목과 1.5배도 차이 나지 않는 것은
 * 일부러 뺐다.
 */
export const LANDMARKS: readonly Landmark[] = [
  { id: 'bigmac', name: t('빅맥'), cm: 8.5, counter: t('개') },
  { id: 'person', name: t('성인 키'), cm: PERSON_HEIGHT_CM, counter: t('명') },
  { id: 'giraffe', name: t('기린'), cm: 550, counter: t('마리') },
  { id: 'apartment', name: t('아파트 5층'), cm: 1_500, counter: t('채') },
  { id: 'building63', name: t('63빌딩'), cm: 24_900, counter: t('개') },
  { id: 'lotteTower', name: t('롯데월드타워'), cm: 55_500, counter: t('개') },
  { id: 'hallasan', name: t('한라산'), cm: 194_700, counter: t('개') },
  { id: 'everest', name: t('에베레스트'), cm: 884_800, counter: t('개') },
  { id: 'stratosphere', name: t('성층권'), cm: 5_000_000, counter: t('배') },
  { id: 'karman', name: t('카르만 선'), cm: 10_000_000, counter: t('배') },
  { id: 'iss', name: t('ISS 궤도'), cm: 40_800_000, counter: t('배') },
  { id: 'moon', name: t('달까지 거리'), cm: 38_440_000_000, counter: t('배') },
];

/**
 * 비율이 1 이상인 가장 큰 랜드마크를 고른다. 그보다 낮으면 가장 작은 것.
 */
export function pickLandmark(cm: number): HeightComparison {
  const first = LANDMARKS[0]!;
  if (!Number.isFinite(cm) || cm <= 0) return { landmark: first, ratio: 0 };

  let picked = first;
  for (const landmark of LANDMARKS) {
    if (cm / landmark.cm >= 1) picked = landmark;
    else break;
  }
  return { landmark: picked, ratio: cm / picked.cm };
}

function heightAnalogy({ landmark, ratio }: HeightComparison): string {
  if (ratio <= 0) return t('아직 아무것도 안 쌓았어요');
  if (ratio < 1) return t('{0}의 {1}배', landmark.name, trim1(ratio));
  return t('{0} {1}{2} 높이', landmark.name, trim1(ratio), landmark.counter);
}

const CM_PER_M = 100;
const CM_PER_KM = 100_000;

/**
 * 높이를 상황에 맞는 단위(cm → m → km)로 바꾸고, 비유 문자열을 함께 반환한다.
 */
export function formatHeight(cm: number): FormattedHeight {
  const comparison = pickLandmark(cm);
  const analogy = heightAnalogy(comparison);

  if (!Number.isFinite(cm) || cm <= 0) return { value: '0cm', analogy, comparison };
  if (cm < CM_PER_M) return { value: `${trim1(cm)}cm`, analogy, comparison };
  if (cm < CM_PER_KM) {
    return { value: `${trim1(cm / CM_PER_M)}m`, analogy, comparison };
  }

  const km = cm / CM_PER_KM;
  // km 단위에서 소수점은 큰 수에서 의미가 없어진다.
  const value = km >= 1000 ? formatKoreanNumber(km) : trim1(km);
  return { value: `${value}km`, analogy, comparison };
}

const WORK_HOURS_PER_DAY = 8;
const WORK_DAYS_PER_YEAR = 250; // 주5일 기준

/**
 * 노동시간을 사람이 읽는 단위로 바꾼다. 하루를 넘어가면 근무일 기준으로 환산하고,
 * 그 기준을 `note`에 담아 함께 돌려준다.
 */
export function formatWorkTime(hours: number): FormattedDuration {
  if (!Number.isFinite(hours) || hours <= 0) return { text: t('0분'), note: '' };

  if (hours < 1) {
    return { text: t('{0}분', Math.max(1, Math.round(hours * 60))), note: '' };
  }

  if (hours < WORK_HOURS_PER_DAY) {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return { text: m > 0 ? t('{0}시간 {1}분', h, m) : t('{0}시간', h), note: '' };
  }

  const days = hours / WORK_HOURS_PER_DAY;
  if (days < WORK_DAYS_PER_YEAR) {
    const d = Math.floor(days);
    const h = Math.round((days - d) * WORK_HOURS_PER_DAY);
    return {
      text: h > 0 ? t('{0}일 {1}시간', d, h) : t('{0}일', d),
      note: t('하루 8시간 근무 기준'),
    };
  }

  const years = days / WORK_DAYS_PER_YEAR;
  const y = Math.floor(years);
  const months = Math.round((years - y) * 12);
  // 반올림이 12개월을 만들면 해를 올린다.
  const [yy, mm] = months >= 12 ? [y + 1, 0] : [y, months];
  return {
    text: mm > 0 ? t('{0}년 {1}개월', formatKoreanNumber(yy), mm) : t('{0}년', formatKoreanNumber(yy)),
    note: t('주5일 하루 8시간 근무 기준'),
  };
}
