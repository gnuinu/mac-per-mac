import { BURGER_RATIO } from './plan';

/**
 * 버거 더미의 물리. 길이 단위는 버거 가로폭이고 y는 위로 갈수록 커진다.
 *
 * 버거 하나를 네 귀퉁이의 작은 동그라미와 가운데 큰 동그라미로 놓고, 부딪힌 다음
 * 다시 제 모양으로 맞춘다(shape matching). 동그라미 하나로 하면 구슬처럼 굴러
 * 버거로 보이지 않고, 가운데를 비우면 서로 맞물려 버린다.
 */
const CORNER_X = 0.3;
const CORNER_Y = BURGER_RATIO / 2 - 0.2;
const RADIUS = 0.2;
const CORNERS: readonly (readonly [number, number])[] = [
  [-CORNER_X, -CORNER_Y],
  [CORNER_X, -CORNER_Y],
  [-CORNER_X, CORNER_Y],
  [CORNER_X, CORNER_Y],
  [0, 0],
];
/** 버거 하나를 이루는 점의 수. */
const P = 5;
/** 매 걸음 수만 번 읽는 값이라 납작한 배열로 편다. */
const OX = Float64Array.from(CORNERS, ([ox]) => ox);
const OY = Float64Array.from(CORNERS, ([, oy]) => oy);
const CORE = 0.45;
/** 이보다 멀면 두 버거는 닿을 수 없다. 한 걸음에 움직일 만큼의 여유를 넣었다. */
const NEAR = 1.4;
const SLACK = 0.12;
const GRAVITY = 26;
const DT = 1 / 120;
const ITERATIONS = 9;
/** 닿아 있는 버거가 이보다 덜 움직이면 그 자리에 세운다. */
const STILL = 0.0024;
/** 화면에 들어설 때의 낙하 속도(한 걸음에 가는 거리). */
const FALLING = 0.1;
/** 몇 개 안 될 때는 옆으로 눕지 않고 빵이 바닥에 닿게 앉힌다. */
const FEW = 12;

export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class PileWorld {
  readonly count: number;
  readonly width: number;
  /** 버거마다 가운데 x, y와 기울기. */
  readonly pose: Float32Array;
  /** 떨어지기 시작하는 시각(초). */
  readonly startAt: Float32Array;
  time = 0;
  /** 바닥이 열리면 전부 아래로 빠진다. */
  open = false;
  /** 아직 움직이는지. 다 멎으면 화면도 그만 그린다. */
  moving = true;

  private readonly x: Float64Array;
  private readonly y: Float64Array;
  private readonly px: Float64Array;
  private readonly py: Float64Array;
  /** 이번 걸음에 닿을 수 있는 동그라미의 짝. 되풀이할 때마다 다시 찾지 않는다. */
  private pairs = new Int32Array(4096);
  private pairCount = 0;
  /** 가로 칸마다 버거를 줄로 이은 것. */
  private readonly heads: Int32Array;
  private readonly links: Int32Array;
  /** 이번 걸음에 무언가에 닿은 버거. 공중에서 멈추는 일을 막는다. */
  private readonly touching: Uint8Array;
  private quiet = 0;
  private wakeUntil: number;

  constructor(count: number, width: number, height: number, seed: number, seconds?: number) {
    this.count = count;
    this.width = Math.max(width, 1.1);
    this.pose = new Float32Array(count * 3);
    this.startAt = new Float32Array(count);
    this.x = new Float64Array(count * P);
    this.y = new Float64Array(count * P);
    this.px = new Float64Array(count * P);
    this.py = new Float64Array(count * P);
    this.touching = new Uint8Array(count);
    this.heads = new Int32Array(Math.ceil(this.width / NEAR) + 2);
    this.links = new Int32Array(count);

    const rand = random(seed);
    const span = seconds ?? Math.min(2.4, 0.12 * count);
    // 공중에서 겹쳐 태어나면 서로 밀어내 벽으로 몰린다. 막 떨어진 것들을 피해 자리를
    // 고르고, 많을 때는 가운데로 모아 봉긋하게 쌓는다.
    const heap = count > 20 ? 0.75 : 0;
    const room = this.width - 1.1;
    for (let i = 0; i < count; i++) {
      this.startAt[i] = count > 1 ? (span * i) / count : 0;
      let cx = 0;
      let clear = -1;
      for (let attempt = 0; attempt < 10 && clear < 1.1; attempt++) {
        const at = rand() < heap ? (rand() + rand() + rand()) / 3 : rand();
        const spot = 0.55 + room * (0.06 + 0.88 * at);
        let gap = 9;
        for (let k = i - 1; k >= 0 && this.startAt[i]! - this.startAt[k]! < 0.1; k--) {
          gap = Math.min(gap, Math.abs(spot - this.pose[k * 3]!));
        }
        if (gap > clear) {
          clear = gap;
          cx = spot;
        }
      }
      this.pose[i * 3] = cx;
      const angle = (rand() - 0.5) * (count <= FEW ? 0.7 : 1.5);
      this.place(i, cx, height + 0.8, angle);
      // 이미 떨어지던 중이라 치고 아래 속도를 준다. 뒤에 오는 것과 간격이 벌어진다.
      if (count > FEW) for (let k = 0; k < P; k++) this.py[i * P + k]! += FALLING;
    }
    this.wakeUntil = span + 3.2;
    this.readPose();
  }

  private place(i: number, cx: number, cy: number, angle: number) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    CORNERS.forEach(([ox, oy], k) => {
      const j = i * P + k;
      this.x[j] = this.px[j] = cx + ox * c - oy * s;
      this.y[j] = this.py[j] = cy + ox * s + oy * c;
    });
  }

  private readPose() {
    for (let i = 0; i < this.count; i++) this.match(i, false);
  }

  /** 점들에 가장 잘 맞는 자리와 기울기를 구하고, 필요하면 점을 그 모양으로 되돌린다. */
  private match(i: number, restore: boolean) {
    const { x, y, pose } = this;
    const j = i * P;
    const cx = (x[j]! + x[j + 1]! + x[j + 2]! + x[j + 3]! + x[j + 4]! * 2) / 6;
    const cy = (y[j]! + y[j + 1]! + y[j + 2]! + y[j + 3]! + y[j + 4]! * 2) / 6;
    let dot = 0;
    let cross = 0;
    for (let k = 0; k < 4; k++) {
      const rx = x[j + k]! - cx;
      const ry = y[j + k]! - cy;
      dot += OX[k]! * rx + OY[k]! * ry;
      cross += OX[k]! * ry - OY[k]! * rx;
    }
    if (!restore) {
      pose[i * 3] = cx;
      pose[i * 3 + 1] = cy;
      pose[i * 3 + 2] = Math.atan2(cross, dot);
      return;
    }
    let c: number;
    let s: number;
    if (this.count <= FEW) {
      const upright = Math.atan2(cross, dot) * 0.997;
      c = Math.cos(upright);
      s = Math.sin(upright);
    } else {
      const length = Math.sqrt(dot * dot + cross * cross) || 1;
      c = dot / length;
      s = cross / length;
    }
    for (let k = 0; k < P; k++) {
      x[j + k] = cx + OX[k]! * c - OY[k]! * s;
      y[j + k] = cy + OX[k]! * s + OY[k]! * c;
    }
  }

  /** 1/60초 나아간다. 다 가라앉았으면 false. */
  step(): boolean {
    this.moving = this.advance();
    return this.moving;
  }

  private advance(): boolean {
    let moved = 0;
    for (let sub = 0; sub < 2; sub++) moved = Math.max(moved, this.substep());
    const allOut = this.count === 0 || this.time > this.startAt[this.count - 1]! + 0.3;
    this.quiet = allOut && moved < STILL * 1.5 ? this.quiet + 1 : 0;
    // 끝내 조금 꿈틀거리는 더미도 있다. 눈에 띄지 않는 떨림이라 때가 되면 세운다.
    return this.open || (this.quiet < 12 && this.time < this.wakeUntil);
  }

  private substep(): number {
    const { x, y, px, py, count, width } = this;
    this.time += DT;
    let live = 0;
    while (live < count && this.startAt[live]! <= this.time) live++;
    const n = live * P;

    for (let j = 0; j < n; j++) {
      const vx = (x[j]! - px[j]!) * 0.994;
      const vy = Math.max((y[j]! - py[j]!) * 0.994 - GRAVITY * DT * DT, -0.15);
      px[j] = x[j]!;
      py[j] = y[j]!;
      x[j] = x[j]! + vx;
      y[j] = y[j]! + vy;
    }

    this.touching.fill(0);
    this.pairCount = 0;
    if (!this.open) this.findPairs(live);

    for (let it = 0; it < ITERATIONS; it++) {
      if (!this.open) this.collide();
      for (let i = 0; i < live; i++) {
        for (let k = 0; k < P; k++) {
          const j = i * P + k;
          const r = k === 4 ? CORE : RADIUS;
          if (x[j]! < r) x[j] = r;
          else if (x[j]! > width - r) x[j] = width - r;
          if (!this.open && y[j]! < r) {
            y[j] = r;
            this.touching[i] = 1;
            // 바닥에서는 미끄러지다 선다.
            px[j] = px[j]! + (x[j]! - px[j]!) * 0.35;
          }
        }
      }
      for (let i = 0; i < live; i++) this.match(i, true);
    }

    let moved = 0;
    for (let i = 0; i < live; i++) {
      let far = 0;
      for (let j = i * P; j < i * P + P; j++) {
        far = Math.max(far, Math.abs(x[j]! - px[j]!) + Math.abs(y[j]! - py[j]!));
      }
      if (far < STILL && this.touching[i]) {
        for (let j = i * P; j < i * P + P; j++) {
          x[j] = px[j]!;
          y[j] = py[j]!;
        }
      } else moved = Math.max(moved, far);
      this.match(i, false);
    }
    return moved;
  }

  private findPairs(live: number) {
    const { x, y, heads, links } = this;
    heads.fill(-1);
    for (let i = 0; i < live; i++) {
      const cx = x[i * P + 4]!;
      const cy = y[i * P + 4]!;
      const column = Math.min(heads.length - 1, Math.max(0, Math.floor(cx / NEAR)));
      for (let c = Math.max(0, column - 1); c <= Math.min(heads.length - 1, column + 1); c++) {
        for (let o = heads[c]!; o >= 0; o = links[o]!) {
          const dy = y[o * P + 4]! - cy;
          if (dy > NEAR || dy < -NEAR) continue;
          const dx = x[o * P + 4]! - cx;
          if (dx * dx + dy * dy < NEAR * NEAR) this.addPairs(i * P, o * P);
        }
      }
      links[i] = heads[column]!;
      heads[column] = i;
    }
  }

  private addPairs(i: number, o: number) {
    const { x, y } = this;
    if (this.pairCount + P * P * 2 > this.pairs.length) {
      const bigger = new Int32Array(this.pairs.length * 2);
      bigger.set(this.pairs);
      this.pairs = bigger;
    }
    for (let a = i; a < i + P; a++) {
      const ra = a === i + 4 ? CORE : RADIUS;
      for (let b = o; b < o + P; b++) {
        const reach = ra + (b === o + 4 ? CORE : RADIUS) + SLACK;
        const dx = x[b]! - x[a]!;
        const dy = y[b]! - y[a]!;
        if (dx * dx + dy * dy >= reach * reach) continue;
        this.pairs[this.pairCount++] = a;
        this.pairs[this.pairCount++] = b;
      }
    }
  }

  private collide() {
    const { x, y, px, py, pairs, pairCount } = this;
    for (let k = 0; k < pairCount; k += 2) {
      const a = pairs[k]!;
      const b = pairs[k + 1]!;
      const reach = (a % P === 4 ? CORE : RADIUS) + (b % P === 4 ? CORE : RADIUS);
      const dx = x[b]! - x[a]!;
      const dy = y[b]! - y[a]!;
      const d2 = dx * dx + dy * dy;
      if (d2 >= reach * reach || d2 < 1e-9) continue;
      const d = Math.sqrt(d2);
      const push = ((reach - d) / d) * 0.5;
      this.touching[(a / P) | 0] = 1;
      this.touching[(b / P) | 0] = 1;
      x[a] = x[a]! - dx * push;
      y[a] = y[a]! - dy * push;
      x[b] = x[b]! + dx * push;
      y[b] = y[b]! + dy * push;
      // 맞닿은 면의 마찰. 서로 다른 속도를 조금씩 맞춘다.
      const rvx = x[b]! - px[b]! - (x[a]! - px[a]!);
      const rvy = y[b]! - py[b]! - (y[a]! - py[a]!);
      px[a] = px[a]! - rvx * 0.05;
      py[a] = py[a]! - rvy * 0.05;
      px[b] = px[b]! + rvx * 0.05;
      py[b] = py[b]! + rvy * 0.05;
    }
  }

  /** 한 지점을 톡 친다. 가까운 버거일수록 크게 튄다. */
  poke(cx: number, cy: number) {
    for (let i = 0; i < this.count; i++) {
      if (this.startAt[i]! > this.time) break;
      const dx = this.pose[i * 3]! - cx;
      const dy = this.pose[i * 3 + 1]! - cy;
      const d = Math.hypot(dx, dy);
      if (d > 2.4) continue;
      const power = (1 - d / 2.4) * 0.1;
      const spin = (dx >= 0 ? -1 : 1) * power * 0.35;
      for (let k = 0; k < P; k++) {
        const j = i * P + k;
        this.px[j] = this.px[j]! - (dx / (d + 0.4)) * power - CORNERS[k]![1] * spin;
        this.py[j] = this.py[j]! - power - CORNERS[k]![0] * -spin;
      }
    }
    this.quiet = 0;
    this.wakeUntil = this.time + 2.2;
    this.moving = true;
  }
}

export interface PileFilm {
  count: number;
  frames: number;
  /** 장면마다 버거 자세를 이어 붙인 것. */
  data: Float32Array;
  startAt: Float32Array;
  /** 장면 사이 간격(초). */
  gap: number;
}

/**
 * 쏟아지는 과정을 미리 녹화한다. 스크롤로 앞뒤로 감아 보려면 같은 시각에 늘 같은
 * 그림이 나와야 해서, 그때그때 계산하지 않고 찍어 둔 것을 돌려 본다.
 */
export function* recordPile(world: PileWorld, limitSeconds = 7): Generator<void, PileFilm> {
  const chunks: Float32Array[] = [world.pose.slice()];
  const limit = limitSeconds * 60;
  for (let f = 1; f <= limit; f++) {
    const moving = world.step();
    if (f % 2 === 0 || !moving) chunks.push(world.pose.slice());
    if (!moving) break;
    if (f % 6 === 0) yield;
  }
  const size = world.count * 3;
  const data = new Float32Array(size * chunks.length);
  chunks.forEach((chunk, i) => data.set(chunk, i * size));
  return { count: world.count, frames: chunks.length, data, startAt: world.startAt, gap: 1 / 30 };
}
