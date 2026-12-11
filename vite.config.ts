import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(async () => {
  const plugins: any[] = [react()];
  if (!process.env.DISABLE_PWA) {
    const { VitePWA } = await import('vite-plugin-pwa');
    plugins.push(
      VitePWA({
        registerType: 'autoUpdate',
        workbox: {
          runtimeCaching: [
            { // Лента и каталог: свежесть важнее — но открываются и офлайн
              urlPattern: ({ request, url }: any) =>
                request.method === 'GET' && (url.pathname.startsWith('/api/posts') || url.pathname.startsWith('/api/catalog')),
              handler: 'NetworkFirst',
              options: {
                cacheName: 'api-fresh',
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
                cacheableResponse: { statuses: [200] },
              },
            },
            { // Статика и загруженные фото: редко меняются — держим в кэше
              urlPattern: ({ request, url }: any) =>
                request.method === 'GET' &&
                (url.pathname.startsWith('/uploads/') ||
                  /\.(?:png|jpe?g|webp|svg|gif|ico|avif|woff2?)$/.test(url.pathname)),
              handler: 'CacheFirst',
              options: {
                cacheName: 'media-static',
                expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
        manifest: {
          name: 'Ипподром — автосообщество и бортжурнал',
          short_name: 'Ипподром',
          lang: 'ru',
          description: 'Конюшня, бортжурнал и сервисная история от вашего дилера',
          theme_color: '#0f172a',
          background_color: '#0f172a',
          display: 'standalone',
          start_url: './',
          icons: [
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
          ],
        },
      }),
    );
  }
  return { plugins, base: './', server: { proxy: { '/api': 'http://localhost:4000' } } };
});
