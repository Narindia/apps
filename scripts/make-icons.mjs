// アイコンを同梱フォントで描いて app/public に出力する（作り直すときだけ実行）。
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const font = readFileSync(
  'node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-600-normal.woff2',
).toString('base64');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const page = await browser.newPage();
for (const [name, size] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>@font-face{font-family:d;src:url(data:font/woff2;base64,${font})}
    body{margin:0;width:${size}px;height:${size}px;background:#1f5f56;color:#fff;display:flex;
    align-items:center;justify-content:center;font:600 ${size * 0.42}px d;line-height:1}</style>
    <span lang="hi">बोलो</span>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `app/public/${name}.png` });
}
await browser.close();
