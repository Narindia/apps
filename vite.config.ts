import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/** 公開版は同じ場所以外への通信をブラウザ側でも禁止する。 */
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [
    {
      tag: 'meta',
      attrs: {
        'http-equiv': 'Content-Security-Policy',
        content:
          "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'",
      },
      injectTo: 'head-prepend',
    },
  ],
};

export default defineConfig({
  root: 'app',
  base: './',
  build: { outDir: '../dist/hindi', emptyOutDir: true },
  server: { fs: { allow: ['..'] } },
  plugins: [
    react(),
    csp,
    VitePWA({
      // 学習中に勝手に再読み込みしない。新しい版は次に開き直したときに反映される。
      registerType: 'prompt',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'] },
      manifest: {
        name: 'ひとこと ヒンディー',
        short_name: 'ヒンディー',
        lang: 'ja',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f7f5f1',
        theme_color: '#f7f5f1',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
