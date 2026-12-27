import apartment from '../assets/landmarks/apartment.webp';
import apartmentNight from '../assets/landmarks/apartment-night.webp';
import building63 from '../assets/landmarks/building63.webp';
import building63Night from '../assets/landmarks/building63-night.webp';
import everest from '../assets/landmarks/everest.webp';
import giraffe from '../assets/landmarks/giraffe.webp';
import hallasan from '../assets/landmarks/hallasan.webp';
import lotteTower from '../assets/landmarks/lotte-tower.webp';
import lotteTowerNight from '../assets/landmarks/lotte-tower-night.webp';
import person from '../assets/landmarks/person.webp';
import { t } from '../i18n';

/**
 * 탑 옆에 서는 것들. 그림은 `scripts/landmarks`가 입체로 빚어 찍은 것이고, 여백이
 * 없어서 그림의 세로가 곧 실제 높이다. 여기서는 cm로 크기와 자리만 정한다.
 */
export interface LandmarkArt {
  id: string;
  name: string;
  cm: number;
  /** 이름 옆에 적는 높이. */
  tall: string;
  /** 가운데의 가로 위치와 폭(cm). 서로 겹치지 않게 큰 것일수록 멀리 선다. */
  x: number;
  width: number;
  /** 다 물러났을 때 가운데에서 오른쪽으로 꼭 보여야 하는 폭. 산은 자락이 잘려도 된다. */
  keep?: number;
  image: string;
  /** 불이 켜진 밤 그림. 'dim'이면 낮 그림을 어둡게 물들이고, 없으면 그대로 쓴다. */
  night?: string;
}

export const LANDMARK_ART: readonly LandmarkArt[] = [
  { id: 'person', name: t('성인'), cm: 173, tall: '173cm', x: 90, width: 54, image: person },
  { id: 'giraffe', name: t('기린'), cm: 550, tall: '5.5m', x: 350, width: 354, image: giraffe },
  { id: 'apartment', name: t('아파트 5층'), cm: 1_500, tall: '15m', x: 1_800, width: 2_140, image: apartment, night: apartmentNight },
  { id: 'building63', name: t('63빌딩'), cm: 24_900, tall: '249m', x: 9_000, width: 8_300, image: building63, night: building63Night },
  { id: 'lotteTower', name: t('롯데월드타워'), cm: 55_500, tall: '555m', x: 24_000, width: 8_500, image: lotteTower, night: lotteTowerNight },
  { id: 'hallasan', name: t('한라산'), cm: 194_700, tall: '1,947m', x: 480_000, width: 780_000, keep: 150_000, image: hallasan, night: 'dim' },
  { id: 'everest', name: t('에베레스트'), cm: 884_800, tall: '8,848m', x: 1_180_000, width: 1_860_000, keep: 420_000, image: everest, night: 'dim' },
];

/** 이 높이의 탑 옆에 보이는 것. 바로 위의 하나까지는 화면 끝에 걸친다. */
export function landmarksNear(stackCm: number): readonly LandmarkArt[] {
  const below = LANDMARK_ART.filter((art) => art.cm <= stackCm).length;
  return LANDMARK_ART.slice(0, below + 1);
}

/** 하늘에 그어 두는 높이. 물건이 아니라 경계라서 선과 이름만 둔다. */
export const ALTITUDES: readonly { name: string; cm: number }[] = [
  { name: t('비행기 항로'), cm: 1_100_000 },
  { name: t('성층권'), cm: 5_000_000 },
  { name: t('카르만 선'), cm: 10_000_000 },
  { name: t('ISS 궤도'), cm: 40_800_000 },
  { name: t('정지궤도 위성'), cm: 3_578_600_000 },
];
export const EARTH_RADIUS_CM = 637_100_000;
export const MOON = { cm: 38_440_000_000, radius: 173_740_000 };
