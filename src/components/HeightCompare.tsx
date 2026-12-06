import { useMemo } from 'react';
import {
  PERSON_HEIGHT_CM,
  formatCount,
  type HeightComparison,
} from '../domain/format';
import { useReducedMotion } from '../hooks/useReducedMotion';
import {
  BURGER_TILE,
  LANDMARK_SPRITES,
  PERSON,
  parseSprite,
  type ParsedSprite,
} from './pixel/sprites';
import styles from './HeightCompare.module.css';

interface Props {
  /** 쌓은 높이 (cm). */
  stackCm: number;
  comparison: HeightComparison;
  /** 실제 빅맥 개수. 스택 라벨에 쓴다. */
  burgerCount: number;
  /** 놓이는 자리에서 색·크기를 바꾸고 싶을 때. --hc-* 변수를 덮어쓴다. */
  className?: string | undefined;
}

/*
 * 그림판 좌표. 높이는 고정, 가로 폭은 내용에 맞춰 계산한다.
 * 폭을 고정해두면 스프라이트가 작을 때 가운데가 휑하게 비어 두 대상을
 * 눈으로 견주기 어려워진다.
 */
const VIEW_H = 92;
const GROUND_Y = 84;
const TOP_PAD = 6;
const MAX_H = GROUND_Y - TOP_PAD;
const SIDE_PAD = 8;
/** 사람과 기둥 사이 / 기둥과 랜드마크 사이 간격. */
const GAP_PERSON = 12;
const GAP_GROUP = 26;

/**
 * 이 배율을 넘으면 작은 쪽이 1px 밑으로 내려가 아무것도 안 보인다.
 * 그때는 실제 비율 대신 "잘림 표시 + 배수"로 바꾼다. 인포그래픽의 관례다.
 */
const MAX_TRUE_RATIO = 7;
/** 잘림 모드에서 랜드마크에 주는 고정 높이. */
const CLAMPED_LANDMARK_H = 26;

/** 빅맥 기둥에 그릴 최대 층수. 적을수록 층이 굵고 "쌓인" 느낌이 산다. */
const MAX_TILES = 16;

/** 사람을 그리는 구간. 너무 작으면 점 하나로 남고, 너무 크면 그림판을 덮는다. */
const PERSON_MIN_H = 4;

interface Placed {
  sprite: ParsedSprite;
  /** 한 픽셀 칸의 변 길이. */
  unit: number;
  w: number;
  h: number;
}

/**
 * 스프라이트를 주어진 높이에 맞춘다.
 *
 * 폭은 제한하지 않는다. 납작한 스프라이트(구름·카르만 선)를 폭 기준으로 줄이면
 * 높이까지 같이 줄어들어 실제 비율이 깨지기 때문이다. 그림판이 옆으로 길어지면
 * CSS의 max-width가 전체를 한꺼번에 축소하므로 비율은 그대로 남는다.
 */
function place(sprite: ParsedSprite, height: number): Placed {
  const unit = height / sprite.rows;
  return { sprite, unit, w: unit * sprite.cols, h: height };
}

function Pixels({
  placed,
  x,
  animate,
}: {
  placed: Placed;
  /** 스프라이트 가로 중심. */
  x: number;
  animate: boolean;
}) {
  const { sprite, unit, w, h } = placed;
  const left = x - w / 2;
  const top = GROUND_Y - h;

  return (
    <g
      className={animate ? styles.grow : undefined}
      style={{ transformOrigin: `${x}px ${GROUND_Y}px` }}
    >
      {sprite.runs.map((run, index) => (
        <rect
          key={index}
          x={left + run.x * unit}
          y={top + run.y * unit}
          width={run.w * unit}
          height={unit}
          opacity={run.faint ? 0.45 : 1}
        />
      ))}
    </g>
  );
}

/**
 * 쌓은 빅맥과 비유 대상을 실제 비율대로 나란히 세운다.
 *
 * 수치만으로는 "18.9km"가 얼마나 높은지 감이 안 오므로, 사람을 눈대중 기준으로
 * 함께 세워 크기를 읽을 수 있게 한다.
 */
export function HeightCompare({ stackCm, comparison, burgerCount, className }: Props) {
  const reducedMotion = useReducedMotion();
  const { landmark, ratio } = comparison;

  const sprites = useMemo(
    () => ({
      person: parseSprite(PERSON),
      burger: parseSprite(BURGER_TILE),
      landmark: parseSprite(LANDMARK_SPRITES[landmark.id]),
    }),
    [landmark.id],
  );

  if (!Number.isFinite(stackCm) || stackCm <= 0) return null;
  // 한 개도 못 사면 쌓을 기둥이 없다. 0.8개를 억지로 그리면 층수도 사람 크기도
  // 전부 거짓말이 되므로 아예 그리지 않는다 — 결과 패널이 이미 "한 개까지 N원
  // 모자라요"로 같은 사실을 말하고 있다.
  if (burgerCount < 1) return null;
  // 빅맥 두 개를 빅맥 한 개와 견주는 그림은 아무것도 알려주지 않는다.
  // 이 구간은 아래의 버거 격자가 이미 실제 개수를 그대로 보여주고 있다.
  if (landmark.id === 'bigmac') return null;

  const clamped = ratio > MAX_TRUE_RATIO;

  // 큰 쪽이 그림판을 채우고, 작은 쪽은 실제 비율만큼 작아진다.
  const stackH = ratio >= 1 ? MAX_H : MAX_H * ratio;
  const landmarkH = clamped
    ? CLAMPED_LANDMARK_H
    : ratio >= 1
      ? MAX_H / ratio
      : MAX_H;

  const tallestCm = Math.max(stackCm, landmark.cm);
  const tallestH = Math.max(stackH, landmarkH);
  // 사람은 늘 실제 비율로 그린다. 다만 장면이 빅맥 한 개 크기일 때 사람은 그림판
  // 스무 배 높이가 되고, 에베레스트 옆에서는 1픽셀도 안 된다. 양쪽 다 그리지 않는다.
  const personH = (PERSON_HEIGHT_CM / tallestCm) * tallestH;
  // 비유 대상이 사람이면 눈대중용 사람을 또 세우지 않는다. 같은 사람이 둘
  // 서 있으면 "왜 두 명이지"부터 묻게 된다.
  const showPerson =
    landmark.id !== 'person' && personH >= PERSON_MIN_H && personH <= MAX_H;

  const placedLandmark = place(sprites.landmark, landmarkH);
  const placedPerson = place(sprites.person, personH);

  // 빅맥 기둥: 층수는 실제 개수에서 나온다. 그림판 높이에서 역산하면 0.8개짜리
  // 기둥이 16층으로 그려지는 식으로 개수와 그림이 어긋난다.
  const tiles = Math.min(Math.floor(burgerCount), MAX_TILES);
  const tileH = stackH / tiles;
  const stackUnit = tileH / sprites.burger.rows;
  const tileW = stackUnit * sprites.burger.cols;

  /*
   * 왼쪽부터 차곡차곡 놓고, 마지막 위치로 그림판 폭을 정한다.
   * 순서는 빅맥 기둥 → 비유 대상 → 사람이다. 주인공이 맨 앞에 오고, 눈대중
   * 기준인 사람은 맨 뒤로 빠진다. 범례도 같은 순서라 그림과 글이 나란히 읽힌다.
   */
  let cursor = SIDE_PAD;
  const stackX = cursor + tileW / 2;
  cursor = stackX + tileW / 2 + GAP_GROUP;

  const landmarkX = cursor + placedLandmark.w / 2;
  cursor = landmarkX + placedLandmark.w / 2;

  const personX = cursor + GAP_PERSON + placedPerson.w / 2;
  const viewW =
    (showPerson ? personX + placedPerson.w / 2 : cursor) + SIDE_PAD;

  return (
    <figure className={`${styles.wrap} ${className ?? ''}`}>
      <svg
        className={styles.canvas}
        viewBox={`0 0 ${viewW} ${VIEW_H}`}
        role="img"
        aria-label={`쌓은 높이를 ${landmark.name}와 비교한 그림`}
        shapeRendering="crispEdges"
        fill="currentColor"
      >
        {/* 지면 */}
        <rect
          className={styles.ground}
          x={0}
          y={GROUND_Y}
          width={viewW}
          height={1}
        />

        <g
          className={`${styles.stack} ${reducedMotion ? '' : styles.grow}`}
          style={{ transformOrigin: `${stackX}px ${GROUND_Y}px` }}
        >
          {Array.from({ length: tiles }, (_, i) => {
            const top = GROUND_Y - (i + 1) * tileH;
            return sprites.burger.runs.map((run, index) => (
              <rect
                key={`${i}-${index}`}
                x={stackX - tileW / 2 + run.x * stackUnit}
                y={top + run.y * stackUnit}
                width={run.w * stackUnit}
                height={stackUnit}
                opacity={run.faint ? 0.45 : 1}
              />
            ));
          })}
        </g>

        {/* 실제 비율을 포기했다는 표시. 기둥을 한 번 끊는다. */}
        {clamped ? (
          <rect
            className={styles.break}
            x={stackX - tileW}
            y={TOP_PAD + 18}
            width={tileW * 2}
            height={6}
          />
        ) : null}

        <Pixels placed={placedLandmark} x={landmarkX} animate={!reducedMotion} />

        {showPerson ? (
          <Pixels placed={placedPerson} x={personX} animate={!reducedMotion} />
        ) : null}
      </svg>

      <figcaption className={styles.legend}>
        <span className={styles.item}>
          <em className={styles.swatch} aria-hidden="true" />
          빅맥 {formatCount(Math.floor(burgerCount))}
        </span>
        <span className={styles.item}>
          <em className={`${styles.swatch} ${styles.swatchMuted}`} aria-hidden="true" />
          {landmark.name}
        </span>
        {/* 사람은 눈대중 기준이라 제 항목을 갖는다. 남의 설명에 덧붙이지 않는다. */}
        {showPerson ? (
          <span className={styles.item}>
            <em
              className={`${styles.swatch} ${styles.swatchMuted}`}
              aria-hidden="true"
            />
            성인 키
          </span>
        ) : null}
        {/* 실제 비율로 그리지 못했으면 그렇다고 밝힌다. */}
        {clamped ? <span className={styles.warn}>그림은 비율 축약</span> : null}
      </figcaption>
    </figure>
  );
}
