/** 화면에 한꺼번에 그릴 버거 수의 상한. 이보다 많으면 버거 하나가 여러 개를 대신한다. */
export const MAX_SHOWN = 160;

export interface PilePlan {
  /** 그릴 버거 수. */
  shown: number;
  /** 버거 하나가 대신하는 빅맥 수. 1이면 실제 개수 그대로다. */
  per: number;
}

/** 1, 2, 5, 10, 20, 50 …처럼 읽기 쉬운 수로만 묶는다. */
export function planPile(count: number, max = MAX_SHOWN): PilePlan {
  const whole = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  if (whole <= max) return { shown: whole, per: 1 };
  let base = 1;
  for (;;) {
    for (const step of [1, 2, 5]) {
      const per = base * step;
      if (whole / per <= max) return { shown: Math.round(whole / per), per };
    }
    base *= 10;
  }
}

/** 버거의 가로 1에 대한 세로 비율. 사진과 같다. */
export const BURGER_RATIO = 0.98;

/** 더미가 그림판 아래쪽 6할쯤을 채우도록 버거 크기를 정한다. */
export function burgerSize(shown: number, width: number, height: number): number {
  if (shown <= 0) return 0;
  const fill = height * 0.62;
  const size = Math.sqrt((width * fill * 0.8) / (shown * BURGER_RATIO));
  return Math.min(size, height * 0.5, width * 0.4);
}
