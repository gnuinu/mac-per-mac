/**
 * 탑 옆에 서는 것들을 입체로 빚어 찍는다. 거리 함수로 모양을 적은 셰이더를 크롬에서
 * 크게 그리고, 줄여서 투명 WebP로 남긴다. 여백을 잘라 내므로 그림의 세로가 곧 실제 높이다.
 *
 *   node scripts/landmarks/render.mjs [이름…]
 *
 * @playwright/test가 필요하다. 앱이 쓰는 것이 아니라서 의존성에는 넣지 않았다.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const here = new URL('./', import.meta.url);
const { chromium } = createRequire(process.env.PLAYWRIGHT_FROM ?? import.meta.url)('@playwright/test');
const read = (name) => readFileSync(new URL(name, here), 'utf8');

/** view: 가운데 x, y, 세로 길이, 카메라 거리. out: 여백을 자른 뒤의 세로 px. */
const JOBS = {
  person: { src: 'person', view: [0, 0.87, 1.95, 3], aspect: 0.62, yaw: 2.25, out: 900 },
  giraffe: { src: 'giraffe', view: [-0.45, 2.72, 5.9, 6], aspect: 0.86, yaw: -0.22, out: 1000 },
  apartment: { src: 'apartment', view: [0, 7.6, 16.4, 40], aspect: 1.62, yaw: 0.3, out: 620 },
  'apartment-night': { src: 'apartment', view: [0, 7.6, 16.4, 40], aspect: 1.62, yaw: 0.3, out: 620, night: 1 },
  building63: { src: 'building63', view: [0, 125, 262, 200], aspect: 0.5, yaw: 0.35, out: 760 },
  'lotte-tower': { src: 'lotte-tower', view: [0, 278, 580, 400], aspect: 0.34, yaw: 0.4, out: 820 },
  'building63-night': { src: 'building63', view: [0, 125, 262, 200], aspect: 0.5, yaw: 0.35, out: 760, night: 1 },
  'lotte-tower-night': { src: 'lotte-tower', view: [0, 278, 580, 400], aspect: 0.34, yaw: 0.4, out: 820, night: 1 },
  hallasan: { src: 'hallasan', view: [0, 0.5, 1.2, 8], aspect: 4.2, yaw: 0, out: 330 },
  everest: { src: 'everest', view: [0, 0.5, 1.2, 8], aspect: 2.4, yaw: 0, out: 620 },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(JOBS);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const page = await browser.newPage();
for (const name of names) {
  const job = JOBS[name];
  if (!existsSync(new URL(`${job.src}.glsl`, here))) continue;
  const shader = read('common.glsl') + read(`${job.src}.glsl`) + read('light.glsl');
  const url = await page.evaluate(
    async ({ job, shader }) => {
      const H = Math.min(2400, Math.round(job.out * 1.15));
      const W = Math.round(H * job.aspect);
      const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
      const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
      const make = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const program = gl.createProgram();
      gl.attachShader(program, make(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
      gl.attachShader(program, make(gl.FRAGMENT_SHADER, shader));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(program, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
      const at = (n) => gl.getUniformLocation(program, n);
      gl.uniform2f(at('uRes'), W, H);
      gl.uniform4f(at('uView'), ...job.view);
      gl.uniform1f(at('uYaw'), job.yaw);
      gl.uniform1f(at('uNight'), job.night ?? 0);
      // 조금씩 어긋나게 여러 번 찍어 평균을 낸다. 가장자리가 매끈해진다.
      const n = 4;
      const sum = new Float32Array(W * H * 4);
      const px = new Uint8Array(W * H * 4);
      for (let i = 0; i < n * n; i++) {
        gl.uniform2f(at('uOff'), ((i % n) + 0.5) / n - 0.5, (Math.floor(i / n) + 0.5) / n - 0.5);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        for (let k = 0; k < px.length; k += 4) {
          const a = px[k + 3] / 255;
          sum[k] += px[k] * a;
          sum[k + 1] += px[k + 1] * a;
          sum[k + 2] += px[k + 2] * a;
          sum[k + 3] += a;
        }
      }
      const image = new ImageData(W, H);
      let [x0, y0, x1, y1] = [W, H, 0, 0];
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const s = ((H - 1 - y) * W + x) * 4;
          const d = (y * W + x) * 4;
          const a = sum[s + 3];
          if (a <= 0) continue;
          for (let c = 0; c < 3; c++) image.data[d + c] = sum[s + c] / a;
          image.data[d + 3] = (a / (n * n)) * 255;
          if (a < n * n * 0.4) continue;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x + 1);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y + 1);
        }
      }
      const full = Object.assign(document.createElement('canvas'), { width: W, height: H });
      full.getContext('2d').putImageData(image, 0, 0);
      const out = Object.assign(document.createElement('canvas'), {
        width: Math.round(((x1 - x0) * job.out) / (y1 - y0)),
        height: job.out,
      });
      const ctx = out.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(full, x0, y0, x1 - x0, y1 - y0, 0, 0, out.width, out.height);
      return out.toDataURL('image/webp', 0.86);
    },
    { job, shader },
  );
  const bytes = Buffer.from(url.split(',')[1], 'base64');
  writeFileSync(new URL(`../../src/assets/landmarks/${name}.webp`, here), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)}KB`);
}
await browser.close();
