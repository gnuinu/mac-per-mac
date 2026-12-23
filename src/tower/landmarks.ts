/**
 * 탑 옆에 서는 것들. 전부 cm 좌표로 그린다. 원점은 땅, y는 위로 갈수록 커진다.
 * 그리는 쪽이 배율을 정하므로 여기서는 실제 크기만 신경 쓴다.
 */
type Ctx = CanvasRenderingContext2D;

export interface LandmarkArt {
  id: string;
  name: string;
  cm: number;
  /** 가운데의 가로 위치와 폭(cm). 서로 겹치지 않게 큰 것일수록 멀리 선다. */
  x: number;
  width: number;
  /** 다 물러났을 때 가운데에서 오른쪽으로 꼭 보여야 하는 폭. 산은 자락이 잘려도 된다. */
  keep?: number;
  draw: (ctx: Ctx, night: boolean) => void;
}

function poly(ctx: Ctx, fill: string, points: readonly number[]) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.closePath();
  ctx.fill();
}

function round(ctx: Ctx, fill: string, x: number, y: number, w: number, h: number, r: number) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

function limb(ctx: Ctx, color: string, width: number, points: readonly number[]) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i]!, points[i + 1]!);
  ctx.stroke();
}

function blob(ctx: Ctx, fill: string, x: number, y: number, rx: number, ry: number, turn = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

/** 173cm. 탑 꼭대기를 올려다보는 사람. */
function person(ctx: Ctx) {
  const skin = '#e8b48f';
  // 다리와 신발
  limb(ctx, '#2f4368', 15, [-9, 84, -11, 44, -11, 10]);
  limb(ctx, '#38507c', 15, [8, 84, 12, 44, 14, 10]);
  round(ctx, '#f4f1ea', -23, 0, 25, 9, 4);
  round(ctx, '#f4f1ea', 4, 0, 25, 9, 4);
  // 뒤쪽 팔은 허리에, 앞쪽 팔은 이마에 대고 올려다본다
  limb(ctx, '#c9503b', 11, [15, 134, 30, 114, 17, 96]);
  round(ctx, '#db5f47', -19, 80, 38, 62, 13);
  limb(ctx, skin, 9, [0, 138, -1, 150]);
  blob(ctx, skin, -2, 158, 10.5, 12.5, 0.25);
  ctx.fillStyle = '#33251f';
  ctx.beginPath();
  ctx.ellipse(1, 162, 11.5, 11, 0.25, -0.75, Math.PI * 0.95);
  ctx.fill();
  limb(ctx, '#e56c52', 11, [-15, 134, -31, 140]);
  limb(ctx, skin, 8, [-31, 140, -14, 164]);
}

/** 550cm. */
function giraffe(ctx: Ctx) {
  const coat = '#eebb62';
  const spot = '#b06a2c';
  const dark = '#6d4423';
  // 먼 쪽 다리
  limb(ctx, '#d49e4b', 21, [70, 220, 62, 110, 66, 14]);
  limb(ctx, '#d49e4b', 21, [-62, 230, -52, 110, -56, 14]);
  // 꼬리
  limb(ctx, coat, 7, [104, 270, 124, 220, 120, 170]);
  blob(ctx, dark, 119, 158, 8, 20);
  // 몸통과 목
  poly(ctx, coat, [-92, 300, -118, 470, -86, 476, -34, 346, 60, 318, 108, 296, 112, 236, 84, 206, -60, 202, -94, 236]);
  // 가까운 다리
  limb(ctx, coat, 24, [88, 226, 88, 120, 84, 14]);
  limb(ctx, coat, 24, [-78, 226, -78, 120, -80, 14]);
  for (const x of [66, -56, 84, -80]) round(ctx, dark, x - 13, 0, 26, 15, 4);
  // 머리
  poly(ctx, coat, [-80, 470, -92, 512, -122, 516, -178, 486, -180, 470, -160, 462, -118, 462]);
  limb(ctx, coat, 7, [-102, 512, -98, 538]);
  limb(ctx, coat, 7, [-90, 510, -84, 535]);
  blob(ctx, dark, -98, 541, 7, 8);
  blob(ctx, dark, -84, 538, 7, 8);
  poly(ctx, '#d99f48', [-88, 506, -56, 524, -72, 496]);
  blob(ctx, '#2c1c12', -124, 498, 5, 6);
  blob(ctx, '#d8a55b', -172, 474, 12, 9);
  // 갈기와 무늬
  limb(ctx, dark, 8, [-82, 470, -58, 408, -30, 350]);
  const spots: readonly (readonly number[])[] = [
    [-104, 440, 11, 17], [-86, 412, 10, 16], [-98, 384, 13, 18], [-68, 376, 12, 17],
    [-84, 342, 17, 18], [-50, 332, 15, 14], [-64, 298, 20, 18], [-18, 308, 21, 17],
    [28, 300, 20, 15], [72, 284, 20, 16], [-34, 262, 20, 18], [12, 260, 21, 18],
    [56, 246, 19, 17], [92, 250, 13, 16], [-74, 252, 14, 18], [-12, 222, 16, 12],
    [34, 220, 15, 9], [86, 176, 9, 17], [-78, 178, 9, 17], [87, 130, 7, 13], [-78, 134, 7, 13],
  ];
  spots.forEach(([x, y, rx, ry], i) => blob(ctx, spot, x!, y!, rx!, ry!, (i % 5) * 0.4 - 0.8));
}

/** 15m. 다섯 층짜리 아파트. */
function apartment(ctx: Ctx, night: boolean) {
  poly(ctx, night ? '#5d6379' : '#c9c4ba', [900, 0, 1080, 0, 1080, 1420, 900, 1420]);
  round(ctx, night ? '#7d8297' : '#f0ebe0', -1080, 0, 1980, 1440, 0);
  round(ctx, night ? '#6b7087' : '#d9d2c4', -1120, 1430, 2240, 70, 0);
  for (let floor = 0; floor < 5; floor++) {
    for (let col = 0; col < 6; col++) {
      const x = -1000 + col * 312;
      const y = 60 + floor * 278;
      if (floor === 0 && col === 3) {
        round(ctx, '#4a6b57', x + 20, 0, 180, 230, 6);
        round(ctx, '#d8e4d9', x + 100, 90, 12, 40, 6);
        continue;
      }
      const lit = (floor * 5 + col * 3) % 4 === 0;
      round(ctx, lit ? '#ffd98a' : night ? '#2d3450' : '#8fb2c9', x, y + 60, 232, 130, 4);
      round(ctx, night ? '#9ba0b3' : '#fbf8f1', x + 111, y + 60, 10, 130, 0);
      round(ctx, night ? '#8d92a7' : '#ded6c7', x - 12, y + 28, 256, 40, 4);
    }
  }
}

/** 249m. 금빛 유리. */
function building63(ctx: Ctx) {
  const w = 3700;
  const glass = ctx.createLinearGradient(-w, 0, w, 0);
  glass.addColorStop(0, '#a8681d');
  glass.addColorStop(0.42, '#f2bf5a');
  glass.addColorStop(0.55, '#ffe2a0');
  glass.addColorStop(1, '#8c5417');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.quadraticCurveTo(-w * 0.72, 9000, -w * 0.62, 23600);
  ctx.lineTo(-w * 0.5, 24900);
  ctx.lineTo(w * 0.5, 24900);
  ctx.lineTo(w * 0.62, 23600);
  ctx.quadraticCurveTo(w * 0.72, 9000, w, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let y = 900; y < 24000; y += 780) round(ctx, 'rgba(96,52,8,.3)', -w, y, w * 2, 190, 0);
  for (let i = -3; i <= 3; i++) round(ctx, 'rgba(96,52,8,.16)', i * 760 - 60, 0, 120, 24900, 0);
  ctx.restore();
}

/** 555m. */
function lotteTower(ctx: Ctx) {
  const shell = ctx.createLinearGradient(-6400, 0, 6400, 0);
  shell.addColorStop(0, '#7f93ad');
  shell.addColorStop(0.45, '#e9f1f8');
  shell.addColorStop(1, '#6b7f9b');
  ctx.fillStyle = shell;
  ctx.beginPath();
  ctx.moveTo(-6200, 0);
  ctx.bezierCurveTo(-6400, 18000, -4700, 42000, -1500, 55500);
  ctx.lineTo(-500, 51500);
  ctx.lineTo(500, 51500);
  ctx.lineTo(1500, 55500);
  ctx.bezierCurveTo(4700, 42000, 6400, 18000, 6200, 0);
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let y = 1600; y < 50000; y += 1700) round(ctx, 'rgba(52,72,104,.2)', -6500, y, 13000, 420, 0);
  poly(ctx, 'rgba(48,68,100,.35)', [-700, 0, 700, 0, 260, 52000, -260, 52000]);
  ctx.restore();
}

/** 1,947m. 옆으로 넓게 퍼진 방패 모양. */
function hallasan(ctx: Ctx) {
  const slope = ctx.createLinearGradient(0, 194700, 0, 0);
  slope.addColorStop(0, '#8b8a7c');
  slope.addColorStop(0.28, '#6d8a57');
  slope.addColorStop(1, '#33603f');
  ctx.fillStyle = slope;
  ctx.beginPath();
  ctx.moveTo(-430000, 0);
  ctx.bezierCurveTo(-260000, 26000, -120000, 96000, -48000, 186000);
  ctx.lineTo(-34000, 194700);
  ctx.quadraticCurveTo(0, 176000, 30000, 191000);
  ctx.lineTo(46000, 184000);
  ctx.bezierCurveTo(130000, 92000, 270000, 26000, 430000, 0);
  ctx.fill();
  poly(ctx, 'rgba(18,44,30,.26)', [46000, 184000, 8000, 150000, 40000, 96000, 12000, 40000, 60000, 0, 430000, 0, 268000, 27000, 128000, 94000]);
  poly(ctx, '#f3f6f7', [-48000, 186000, -34000, 194700, -16000, 186000, 0, 181500, 30000, 191000, 46000, 184000, 60000, 166000, 34000, 172000, 14000, 158000, -8000, 172000, -30000, 156000, -44000, 168000, -64000, 164000]);
}

/** 8,848m. */
function everest(ctx: Ctx) {
  const rock = ctx.createLinearGradient(0, 884800, 0, 0);
  rock.addColorStop(0, '#8d9cb6');
  rock.addColorStop(1, '#4d5d7b');
  ctx.fillStyle = rock;
  ctx.beginPath();
  const edge = [-980000, 0, -700000, 250000, -560000, 300000, -330000, 560000, -210000, 640000, 0, 884800, 150000, 700000, 280000, 640000, 480000, 380000, 640000, 330000, 980000, 0];
  for (let i = 0; i < edge.length; i += 2) ctx.lineTo(edge[i]!, edge[i + 1]!);
  ctx.closePath();
  ctx.fill();
  poly(ctx, 'rgba(28,38,62,.38)', [0, 884800, 150000, 700000, 280000, 640000, 480000, 380000, 640000, 330000, 980000, 0, 180000, 0, 60000, 260000, 130000, 440000, 20000, 600000]);
  poly(ctx, '#f7fafc', [0, 884800, -210000, 640000, -330000, 560000, -390000, 490000, -260000, 540000, -190000, 470000, -110000, 590000, -40000, 500000, 20000, 600000, 70000, 520000, 150000, 610000, 220000, 560000, 340000, 560000, 280000, 640000, 150000, 700000]);
}

export const LANDMARK_ART: readonly LandmarkArt[] = [
  { id: 'person', name: '성인 키', cm: 173, x: 86, width: 66, draw: person },
  { id: 'giraffe', name: '기린', cm: 550, x: 350, width: 310, draw: giraffe },
  { id: 'apartment', name: '아파트 5층', cm: 1_500, x: 1_800, width: 2_240, draw: apartment },
  { id: 'building63', name: '63빌딩', cm: 24_900, x: 9_000, width: 7_400, draw: building63 },
  { id: 'lotteTower', name: '롯데월드타워', cm: 55_500, x: 24_000, width: 12_800, draw: lotteTower },
  { id: 'hallasan', name: '한라산', cm: 194_700, x: 480_000, width: 860_000, keep: 150_000, draw: hallasan },
  { id: 'everest', name: '에베레스트', cm: 884_800, x: 1_180_000, width: 1_960_000, keep: 420_000, draw: everest },
];

/** 하늘에 그어 두는 높이. 물건이 아니라 경계라서 선과 이름만 둔다. */
export const ALTITUDES: readonly { name: string; cm: number }[] = [
  { name: '비행기 항로', cm: 1_100_000 },
  { name: '성층권', cm: 5_000_000 },
  { name: '카르만 선', cm: 10_000_000 },
  { name: 'ISS 궤도', cm: 40_800_000 },
  { name: '정지궤도 위성', cm: 3_578_600_000 },
];
export const EARTH_RADIUS_CM = 637_100_000;
export const MOON = { cm: 38_440_000_000, radius: 173_740_000 };
