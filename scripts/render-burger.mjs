/**
 * 이전 일러스트 버전의 버거 겹 이미지를 dist/burger-illustrations/에 굽는다. `node scripts/render-burger.mjs`
 *
 * 질감(빵 껍질, 패티의 거친 면, 양상추 잎맥)은 SVG 필터로 그리는데, 필터는
 * 그리는 비용이 커서 스크롤할 때마다 다시 그리면 화면이 끊긴다. 그래서 겹마다
 * 한 번 래스터로 구워 두고, 페이지는 구운 그림을 옮기기만 한다.
 *
 * 모든 겹은 같은 640×700 도면 위의 "붙어 있을 때" 자리에 그려진다. 페이지에서는
 * 같은 크기로 겹쳐 놓고 위아래로 밀기만 하면 된다.
 *
 * Playwright(Chromium)가 필요하다. 프로젝트 의존성에는 넣지 않았다 — 그림을
 * 바꿀 때만 돌리는 도구다.
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(HERE, '..', 'dist', 'burger-illustrations');

const VIEW_W = 640;
const VIEW_H = 700;
const SCALE = 2;
const CX = 320;

/** 매번 같은 그림이 나오도록 씨앗 있는 난수. */
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => n.toFixed(1);

// ── 공통 필터 ────────────────────────────────────────────────────────────

/** 표면에 거친 얼룩을 곱한다. strength가 클수록 진하다. */
function textureFilter(id, { freq, octaves = 4, strength, seed }) {
  const slope = strength;
  const intercept = 1 - strength * 0.62;
  return `
  <filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" result="n"/>
    <feColorMatrix in="n" type="saturate" values="0" result="g"/>
    <feComponentTransfer in="g" result="g2">
      <feFuncR type="linear" slope="${slope}" intercept="${intercept}"/>
      <feFuncG type="linear" slope="${slope}" intercept="${intercept}"/>
      <feFuncB type="linear" slope="${slope}" intercept="${intercept}"/>
      <feFuncA type="linear" slope="0" intercept="1"/>
    </feComponentTransfer>
    <feBlend in="SourceGraphic" in2="g2" mode="multiply" result="b"/>
    <feComposite in="b" in2="SourceAlpha" operator="in"/>
  </filter>`;
}

/**
 * 표면 요철. 노이즈를 높이 지도로 삼아 왼쪽 위에서 빛을 비추고, 그늘진 골만
 * 곱해서 어둡게 한다. 주름진 양상추, 다진 고기, 빵 속살의 구멍이 여기서 나온다.
 */
function bumpFilter(id, { freq, octaves = 3, scale, elevation = 50, seed, mix = 1, contrast = 0.7 }) {
  // 평평한 면이 받는 밝기를 1(곱해도 그대로)에 맞춘다. 빛을 덜 받는 골만 어두워진다.
  const flat = 1.1 * Math.sin((elevation * Math.PI) / 180);
  const slope = (contrast / flat).toFixed(3);
  const intercept = (1 - contrast).toFixed(3);
  return `
  <filter id="${id}" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" result="n"/>
    <feDiffuseLighting in="n" surfaceScale="${scale}" diffuseConstant="1.1" lighting-color="#ffffff" result="light">
      <feDistantLight azimuth="235" elevation="${elevation}"/>
    </feDiffuseLighting>
    <feComponentTransfer in="light" result="l2">
      <feFuncR type="linear" slope="${slope}" intercept="${intercept}"/>
      <feFuncG type="linear" slope="${slope}" intercept="${intercept}"/>
      <feFuncB type="linear" slope="${slope}" intercept="${intercept}"/>
    </feComponentTransfer>
    <feBlend in="SourceGraphic" in2="l2" mode="multiply" result="lit"/>
    <feComposite in="lit" in2="SourceGraphic" operator="arithmetic" k2="${mix}" k3="${1 - mix}" result="m"/>
    <feComposite in="m" in2="SourceAlpha" operator="in"/>
  </filter>`;
}

/** 가장자리를 울퉁불퉁하게. 패티와 양상추에 쓴다. */
function roughFilter(id, { freq, scale, seed }) {
  return `
  <filter id="${id}" x="-10%" y="-20%" width="120%" height="140%">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;
}

/** 겹 아래로 떨어지는 부드러운 그림자. 벌어지면 틈에 깊이가 생긴다. */
const SHADOW = `
  <filter id="shadow" x="-20%" y="-30%" width="140%" height="180%">
    <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="b"/>
    <feOffset in="b" dy="9" result="o"/>
    <feComponentTransfer in="o" result="s"><feFuncA type="linear" slope="0.32"/></feComponentTransfer>
    <feMerge><feMergeNode in="s"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="soft2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>`;

// ── 원기둥 (패티·빵 단면) ───────────────────────────────────────────────

/** 윗면 타원 중심 y, 반지름 rx/ry, 두께 t인 원기둥의 실루엣. */
function cylinder(y, rx, ry, t) {
  const l = CX - rx;
  const r = CX + rx;
  return `M${l},${y} A${rx},${ry} 0 0 1 ${r},${y} L${r},${y + t} A${rx},${ry} 0 0 1 ${l},${y + t} Z`;
}

function ellipse(y, rx, ry) {
  return `<ellipse cx="${CX}" cy="${y}" rx="${rx}" ry="${ry}"`;
}

// ── 겹 ───────────────────────────────────────────────────────────────────

function topBun() {
  const base = 318;
  const rx = 152;
  const ry = 28;
  const top = 196;
  const l = CX - rx;
  const r = CX + rx;
  const dome = `M${l},${base} C${l},${base - 82} ${CX - 84},${top} ${CX},${top} C${CX + 84},${top} ${r},${base - 82} ${r},${base} A${rx},${ry} 0 0 1 ${l},${base} Z`;

  // 참깨: 돔 표면 위에 흩뿌린다. 가장자리로 갈수록 눕혀서 작아 보이게.
  const rand = rng(11);
  const seeds = [];
  let tries = 0;
  while (seeds.length < 46 && tries < 4000) {
    tries += 1;
    const u = rand() * 2 - 1;
    const x = CX + u * (rx - 14);
    const yTop = base - (base - top) * Math.pow(Math.max(0, 1 - u * u), 0.62);
    const y = yTop + 10 + rand() * (base - 26 - yTop - 10);
    if (y > base - 20) continue;
    if (seeds.some((s) => Math.hypot(s.x - x, (s.y - y) * 1.4) < 17)) continue;
    const edge = Math.abs(u);
    const tilt = (y - top) / (base - top); // 아래로 갈수록 옆면이라 눕는다
    seeds.push({
      x,
      y,
      rot: (rand() - 0.5) * 80 + u * 30,
      sx: 4.6 * (1 - edge * 0.45),
      sy: 2.3 * (1 - tilt * 0.35),
    });
  }

  const seedSvg = seeds
    .map(
      (s) => `
    <g transform="translate(${f(s.x)} ${f(s.y)}) rotate(${f(s.rot)})">
      <ellipse cx="0.9" cy="1.6" rx="${f(s.sx)}" ry="${f(s.sy)}" fill="#6b3510" opacity="0.35" filter="url(#soft2)"/>
      <ellipse cx="0" cy="0" rx="${f(s.sx)}" ry="${f(s.sy)}" fill="url(#seed)"/>
      <ellipse cx="${f(-s.sx * 0.3)}" cy="${f(-s.sy * 0.35)}" rx="${f(s.sx * 0.45)}" ry="${f(s.sy * 0.3)}" fill="#fff" opacity="0.7"/>
    </g>`,
    )
    .join('');

  return {
    name: 'top-bun',
    defs: `
    ${textureFilter('crust', { freq: 0.55, strength: 0.2, seed: 3 })}
    ${bumpFilter('bunBump', { freq: 0.12, octaves: 2, scale: 0.8, elevation: 62, seed: 4, contrast: 0.3 })}
    <radialGradient id="bun" cx="0.36" cy="0.18" r="0.95">
      <stop offset="0" stop-color="#f9c983"/>
      <stop offset="0.28" stop-color="#e9a24c"/>
      <stop offset="0.62" stop-color="#c9772b"/>
      <stop offset="0.9" stop-color="#9a5219"/>
      <stop offset="1" stop-color="#7c3f12"/>
    </radialGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f3d39c" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#efcf96" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#d8a865" stop-opacity="0.95"/>
    </linearGradient>
    <radialGradient id="seed" cx="0.35" cy="0.3" r="0.8">
      <stop offset="0" stop-color="#fffaf0"/>
      <stop offset="0.6" stop-color="#f3e2bb"/>
      <stop offset="1" stop-color="#cfae74"/>
    </radialGradient>
    <clipPath id="domeClip"><path d="${dome}"/></clipPath>`,
    body: `
    <g filter="url(#shadow)">
      <g filter="url(#bunBump)"><path d="${dome}" fill="url(#bun)" filter="url(#crust)"/></g>
      <g clip-path="url(#domeClip)">
        <!-- 아래 가장자리: 덜 구워진 연한 띠 -->
        <path d="M${l - 4},${base - 14} A${rx + 4},${ry} 0 0 0 ${r + 4},${base - 14} L${r + 4},${base + ry + 6} L${l - 4},${base + ry + 6} Z" fill="url(#rim)" transform="translate(0 6)"/>
        <!-- 윤기 -->
        <ellipse cx="268" cy="236" rx="74" ry="24" fill="#fff" opacity="0.42" filter="url(#soft)" transform="rotate(-14 268 236)"/>
        <ellipse cx="250" cy="226" rx="26" ry="8" fill="#fff" opacity="0.5" filter="url(#soft2)" transform="rotate(-18 250 226)"/>
        <!-- 오른쪽 아래 그늘 -->
        <ellipse cx="430" cy="300" rx="70" ry="40" fill="#5a2a08" opacity="0.28" filter="url(#soft)"/>
      </g>
      ${seedSvg}
    </g>`,
  };
}

function lettuce(name, y, seed) {
  const rand = rng(seed);
  const rx = 170;
  const ry = 33;
  const steps = 180;
  const phase = rand() * Math.PI * 2;
  const pts = [];
  for (let i = 0; i < steps; i += 1) {
    const th = (i / steps) * Math.PI * 2;
    const wob = 1 + 0.035 * Math.sin(11 * th + phase) + 0.018 * Math.sin(23 * th + phase * 2);
    const front = Math.max(0, Math.sin(th));
    const droop = front * (6 + 7 * (0.5 + 0.5 * Math.sin(9 * th + phase)));
    pts.push([CX + Math.cos(th) * rx * wob, y + Math.sin(th) * ry * wob + droop]);
  }
  const outline = `M${pts.map(([x, yy]) => `${f(x)},${f(yy)}`).join(' L')} Z`;
  const under = `M${pts.map(([x, yy]) => `${f(x)},${f(yy + 7)}`).join(' L')} Z`;

  // 잎맥: 가운데서 바깥으로 뻗는 연한 곡선.
  const veins = [];
  for (let i = 0; i < 9; i += 1) {
    const th = (i / 9) * Math.PI * 2 + rand() * 0.5;
    const x2 = CX + Math.cos(th) * rx * 0.92;
    const y2 = y + Math.sin(th) * ry * 0.92 + Math.max(0, Math.sin(th)) * 8;
    const mx = CX + Math.cos(th + 0.25) * rx * 0.5;
    const my = y + Math.sin(th + 0.25) * ry * 0.5;
    veins.push(`M${CX},${y} Q${f(mx)},${f(my)} ${f(x2)},${f(y2)}`);
  }

  return {
    name,
    defs: `
    ${textureFilter('leaf', { freq: 0.9, octaves: 3, strength: 0.18, seed: seed + 1 })}
    ${bumpFilter('crinkle', { freq: 0.035, octaves: 3, scale: 6, elevation: 58, seed: seed + 4, contrast: 0.32 })}
    ${roughFilter('ruffle', { freq: 0.04, scale: 9, seed })}
    <radialGradient id="leafTop" cx="0.42" cy="0.35" r="0.75">
      <stop offset="0" stop-color="#d4f08f"/>
      <stop offset="0.45" stop-color="#9ad155"/>
      <stop offset="0.8" stop-color="#5fa833"/>
      <stop offset="1" stop-color="#3e7f22"/>
    </radialGradient>`,
    body: `
    <g filter="url(#shadow)">
      <g filter="url(#ruffle)">
        <path d="${under}" fill="#3d7a20"/>
        <g filter="url(#crinkle)">
          <path d="${outline}" fill="url(#leafTop)" filter="url(#leaf)"/>
          <path d="${veins.join(' ')}" stroke="#f1fbd6" stroke-width="1.3" fill="none" opacity="0.28"/>
        </g>
        <path d="${outline}" fill="none" stroke="#e6f9b4" stroke-width="1.5" opacity="0.35"/>
      </g>
    </g>`,
  };
}

function cheese(y) {
  // 네모난 치즈 한 장을 비스듬히 놓은 모양. 모서리가 녹아 늘어진다.
  const d = `M${CX - 172},${y + 6}
    Q${CX - 90},${y - 18} ${CX},${y - 24}
    Q${CX + 90},${y - 18} ${CX + 172},${y + 6}
    Q${CX + 182},${y + 22} ${CX + 174},${y + 40}
    Q${CX + 168},${y + 48} ${CX + 160},${y + 30}
    Q${CX + 90},${y + 36} ${CX + 20},${y + 44}
    Q${CX + 12},${y + 70} ${CX - 2},${y + 66}
    Q${CX - 10},${y + 56} ${CX - 14},${y + 44}
    Q${CX - 90},${y + 34} ${CX - 150},${y + 26}
    Q${CX - 166},${y + 44} ${CX - 178},${y + 30}
    Q${CX - 182},${y + 18} ${CX - 172},${y + 6} Z`;
  return {
    name: 'cheese',
    defs: `
    ${textureFilter('cheeseTex', { freq: 1.6, octaves: 2, strength: 0.1, seed: 21 })}
    <linearGradient id="cheeseFill" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0" stop-color="#ffdc6a"/>
      <stop offset="0.55" stop-color="#f9bb2c"/>
      <stop offset="1" stop-color="#e2911a"/>
    </linearGradient>`,
    body: `
    <g filter="url(#shadow)">
      <path d="${d}" fill="#c9750f" transform="translate(0 4)"/>
      <path d="${d}" fill="url(#cheeseFill)" filter="url(#cheeseTex)"/>
      <ellipse cx="${CX - 50}" cy="${y - 6}" rx="80" ry="9" fill="#fff" opacity="0.4" filter="url(#soft2)" transform="rotate(-5 ${CX - 50} ${y - 6})"/>
      <ellipse cx="${CX + 6}" cy="${y + 54}" rx="4" ry="9" fill="#fff" opacity="0.45" filter="url(#soft2)"/>
    </g>`,
  };
}

function patty(name, y, seed) {
  const rx = 156;
  const ry = 30;
  const t = 34;
  const rand = rng(seed);

  const specks = [];
  for (let i = 0; i < 140; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.94;
    const x = CX + Math.cos(a) * rx * r;
    const yy = y + Math.sin(a) * ry * r;
    const light = rand() > 0.55;
    specks.push(
      `<ellipse cx="${f(x)}" cy="${f(yy)}" rx="${f(1.2 + rand() * 3)}" ry="${f(0.8 + rand() * 1.6)}" fill="${light ? '#a8724a' : '#1e0f07'}" opacity="${f(0.35 + rand() * 0.4)}"/>`,
    );
  }
  // 기름진 반짝임
  for (let i = 0; i < 26; i += 1) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.85;
    specks.push(
      `<ellipse cx="${f(CX + Math.cos(a) * rx * r)}" cy="${f(y + Math.sin(a) * ry * r)}" rx="${f(1 + rand() * 2.2)}" ry="${f(0.6 + rand())}" fill="#fff4e0" opacity="${f(0.25 + rand() * 0.35)}"/>`,
    );
  }

  return {
    name,
    defs: `
    ${textureFilter('meat', { freq: 0.75, octaves: 4, strength: 0.55, seed: seed + 2 })}
    ${bumpFilter('mince', { freq: 0.22, octaves: 3, scale: 4, elevation: 48, seed: seed + 5 })}
    ${roughFilter('meatEdge', { freq: 0.06, scale: 7, seed: seed + 3 })}
    <linearGradient id="pattySide" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#22120a"/>
      <stop offset="0.3" stop-color="#6a3c22"/>
      <stop offset="0.55" stop-color="#55301b"/>
      <stop offset="1" stop-color="#1c0e06"/>
    </linearGradient>
    <radialGradient id="pattyTop" cx="0.4" cy="0.4" r="0.7">
      <stop offset="0" stop-color="#8d5733"/>
      <stop offset="0.6" stop-color="#5e3520"/>
      <stop offset="1" stop-color="#3a1f10"/>
    </radialGradient>
    <clipPath id="topClip">${ellipse(y, rx, ry)}/></clipPath>`,
    body: `
    <g filter="url(#shadow)">
      <g filter="url(#meatEdge)">
        <g filter="url(#mince)">
          <path d="${cylinder(y, rx, ry, t)}" fill="url(#pattySide)" filter="url(#meat)"/>
          ${ellipse(y, rx, ry)} fill="url(#pattyTop)" filter="url(#meat)"/>
          <g clip-path="url(#topClip)">${specks.join('')}</g>
        </g>
        <!-- 옆면 아래쪽은 더 어둡다 -->
        <path d="M${CX - rx},${y + t - 6} A${rx},${ry} 0 0 0 ${CX + rx},${y + t - 6} L${CX + rx},${y + t} A${rx},${ry} 0 0 1 ${CX - rx},${y + t} Z" fill="#120804" opacity="0.5" transform="translate(0 0)"/>
      </g>
    </g>`,
  };
}

/** 단면이 위로 보이는 빵. 가운데 빵과 아랫빵. */
function cutBun(name, y, t, { rounded }) {
  const rx = 150;
  const ry = 29;
  const l = CX - rx;
  const r = CX + rx;
  const side = rounded
    ? `M${l},${y} A${rx},${ry} 0 0 1 ${r},${y} L${r},${y + t - 10} Q${r - 2},${y + t + 4} ${r - 18},${y + t + 8} A${rx - 18},${ry - 2} 0 0 1 ${l + 18},${y + t + 8} Q${l + 2},${y + t + 4} ${l},${y + t - 10} Z`
    : cylinder(y, rx, ry, t);

  return {
    name,
    defs: `
    ${textureFilter('crust2', { freq: 0.55, strength: 0.2, seed: name.length + 5 })}
    ${textureFilter('crumb', { freq: 1.25, octaves: 3, strength: 0.3, seed: name.length + 9 })}
    ${bumpFilter('pores', { freq: 0.26, octaves: 3, scale: 2.4, elevation: 58, seed: name.length + 12, contrast: 0.45 })}
    ${bumpFilter('bunBump2', { freq: 0.12, octaves: 2, scale: 0.8, elevation: 62, seed: name.length + 2, contrast: 0.3 })}
    <linearGradient id="bunSide" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8f4c17"/>
      <stop offset="0.28" stop-color="#e3a253"/>
      <stop offset="0.5" stop-color="#d48d3d"/>
      <stop offset="1" stop-color="#83420f"/>
    </linearGradient>
    <linearGradient id="bunSideV" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#4a2205" stop-opacity="0.35"/>
    </linearGradient>
    <radialGradient id="cut" cx="0.45" cy="0.42" r="0.62">
      <stop offset="0" stop-color="#f7e6c2"/>
      <stop offset="0.62" stop-color="#ecc98d"/>
      <stop offset="0.86" stop-color="#cf9248"/>
      <stop offset="1" stop-color="#a8641f"/>
    </radialGradient>`,
    body: `
    <g filter="url(#shadow)">
      <g filter="url(#bunBump2)"><path d="${side}" fill="url(#bunSide)" filter="url(#crust2)"/></g>
      <path d="${side}" fill="url(#bunSideV)"/>
      <g filter="url(#pores)">${ellipse(y, rx, ry)} fill="url(#cut)" filter="url(#crumb)"/></g>
      ${ellipse(y, rx - 2, ry - 1)} fill="none" stroke="#9c5a1c" stroke-width="2.5" opacity="0.55"/>
    </g>`,
  };
}

// ── 쌓는 순서와 자리 ────────────────────────────────────────────────────
// 각 겹의 윗면 y = 위 겹의 윗면 y + 위 겹의 두께. BurgerArt.tsx의 이름표 높이도 이 값을 따른다.

const LAYERS = [
  topBun(),
  lettuce('lettuce-1', 322, 31),
  cheese(330),
  patty('patty-1', 340, 41),
  cutBun('middle-bun', 374, 26, { rounded: false }),
  lettuce('lettuce-2', 402, 57),
  patty('patty-2', 410, 63),
  cutBun('bottom-bun', 446, 34, { rounded: true }),
];

function svgDoc(layer, width = VIEW_W * SCALE, height = VIEW_H * SCALE) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${VIEW_W} ${VIEW_H}">
  <defs>${SHADOW}${layer.defs}</defs>
  ${layer.body}
</svg>`;
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<canvas id="c"></canvas>');

  for (const layer of LAYERS) {
    const svg = svgDoc(layer);
    const dataUrl = await page.evaluate(
      async ({ svg, w, h }) => {
        const img = new Image();
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        await img.decode();
        const canvas = document.getElementById('c');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/webp', 0.86);
      },
      { svg, w: VIEW_W * SCALE, h: VIEW_H * SCALE },
    );
    const file = join(OUT_DIR, `${layer.name}.webp`);
    writeFileSync(file, Buffer.from(dataUrl.split(',')[1], 'base64'));
    console.log('wrote', file);
  }

  await browser.close();
}

main();
