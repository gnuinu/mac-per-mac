import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * 서브패스 배포용. GitHub Pages는 /<repo>/ 아래에서 서빙되므로 BASE_PATH를 준다.
 * Cloudflare Pages·Vercel은 루트라서 미설정으로 두면 된다.
 */
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: '빅맥계산기',
        short_name: '빅맥계산기',
        description: '가격을 빅맥 개수로 환산해 보여주는 계산기',
        lang: 'ko',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
        // 상대경로로 둔다. manifest 자신의 위치를 기준으로 풀리므로
        // 루트 배포와 서브패스 배포 양쪽에서 그대로 맞는다.
        start_url: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        // 화면(HTML)은 저장본보다 서버의 것을 먼저 쓴다. 저장본을 먼저 주면 업데이트한 뒤
        // 첫 방문마다 예전 화면이 뜬다. 연결이 없거나 3초 안에 답이 없으면 저장본을 쓴다.
        directoryIndex: null,
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request, sameOrigin }) => sameOrigin && request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'page',
              networkTimeoutSeconds: 3,
              plugins: [
                {
                  // GitHub Pages는 HTML도 10분 동안 브라우저에 남긴다. 바뀌었는지 늘 물어본다.
                  requestWillFetch: async ({ request }) => new Request(request, { cache: 'no-cache' }),
                  // 따로 저장하지 않는다. 코드와 짝이 맞는 것은 함께 받아 둔 index.html뿐이다.
                  cacheWillUpdate: async () => null,
                  cachedResponseWillBeUsed: async () =>
                    caches.match(new URL('index.html', location.href).href, { ignoreSearch: true }),
                },
              ],
            },
          },
          {
            // 가격 데이터는 항상 최신을 먼저 시도하고, 오프라인이면 캐시로 폴백.
            // 재배포 없이 prices.json만 교체해도 반영되게 하는 핵심 설정.
            urlPattern: /\/data\/prices\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'prices-data',
              networkTimeoutSeconds: 3,
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
    }),
  ],
});
