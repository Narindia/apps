// 主要画面を390×844で撮って screenshots/ に保存する。
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const phrases = JSON.parse(readFileSync('content/phrases.json', 'utf8'));
const server = spawn('node', ['scripts/serve.mjs'], { stdio: 'inherit' });
await new Promise((r) => setTimeout(r, 700));
mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });

const day = (i) => new Date(Date.UTC(2026, 1, 2 + i)).toISOString().slice(0, 10);
/** 6週間ほど使った記録の見本。今日は 2026-03-13。 */
function sample() {
  const events = [];
  let n = 0;
  const add = (d, e) => events.push({ id: `s${n++}`, t: Date.parse(`${d}T04:00:00Z`) + n, day: d, ...e });
  let learned = 0;
  for (let i = 0; i < 39; i++) {
    if (i % 7 === 6) continue;
    const d = day(i);
    for (let k = Math.max(0, learned - 5); k < learned; k++) {
      add(d, { type: 'review', phraseId: phrases[k].id, grade: 'good', silent: false });
    }
    if (learned < 27 && i % 4 !== 3) {
      add(d, { type: 'new', phraseId: phrases[learned++].id, grade: 'good', silent: false });
    }
    if (i % 5 === 0) add(d, { type: 'realuse', phraseId: phrases[0].id });
  }
  return events;
}

async function open({ events, theme = 'light', fontSize = 'normal', voice = true } = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    locale: 'ja-JP', timezoneId: 'Asia/Kolkata',
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date('2026-03-13T09:00:00+05:30'));
  if (voice) {
    await page.addInitScript(() => {
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => [{ lang: 'hi-IN', localService: true }],
        speak() {}, cancel() {}, addEventListener() {}, removeEventListener() {},
      } });
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    });
  }
  await page.goto('http://localhost:4173/hindi/');
  if (events) {
    await page.getByRole('button', { name: '男性の形' }).click();
    await page.getByRole('button', { name: '記録・設定' }).click();
    await page.locator('input[type=file]').setInputFiles({
      name: 'a.json', mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({
        app: 'hindi-speaking', version: 1, exportedAt: Date.parse('2026-03-01'),
        settings: { gender: 'm', kana: false, fontSize, theme, silent: false }, events,
      })),
    });
    await page.getByRole('button', { name: '置き換える' }).click();
    await page.getByText('読み込みました。').waitFor();
    await page.getByRole('button', { name: '今日', exact: true }).click();
  }
  return page;
}

const resume = (page) => page.getByRole('button', { name: /^(はじめる|つづきから)：/ }).click();
const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  // 文字切れ・はみ出し・小さいボタンを機械的にも確認する。
  const report = await page.evaluate(() => {
    const body = document.querySelector('.body');
    return {
      overflow: body ? body.scrollHeight - body.clientHeight : 0,
      wide: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll('button:not(.link):not(.calendar button)')]
        .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 47.5)
        .map((b) => b.textContent),
    };
  });
  console.log(name, JSON.stringify(report));
  await page.screenshot({ path: `screenshots/${name}.png` });
}

let page = await open();
await shot(page, '01-welcome');
await click(page, '男性の形');
await shot(page, '01b-start');
await resume(page);
await shot(page, '01c-basics');
await click(page, '最初の文へ');
await shot(page, '02-new-listen');
await click(page, '次へ：まねして言う');
await shot(page, '03-new-mimic');

page = await open({ events: sample() });
await shot(page, '03b-start-day36');
await resume(page);
await shot(page, '04-review-question');
await click(page, '答え合わせ');
await shot(page, '05-review-answer');
await click(page, '言えた');
while (await page.locator('.progress [aria-current]').filter({ hasText: '復習' }).count()) {
  await click(page, '答え合わせ');
  await click(page, '言えた');
}
if (await page.getByText('新しいフレーズ').count()) {
  await click(page, '次へ：まねして言う'); await click(page, '次へ：見ないで言う'); await click(page, '答え合わせ'); await click(page, '言えた');
}
await click(page, '答え合わせ');
await shot(page, '06-swap');
await click(page, '言い終えた');
for (let i = 0; i < 2; i++) { await click(page, '答え合わせ'); await click(page, '言い終えた'); }
await page.locator('.choices button').first().click();
await shot(page, '07-sound');
await click(page, '次へ');
for (let i = 0; i < 4; i++) { await page.locator('.choices button').first().click(); await click(page, '次へ'); }
await shot(page, '08-done');
await click(page, '記録・設定');
await shot(page, '09-records');
await page.locator('.calendar').scrollIntoViewIfNeeded();
await page.getByRole('button', { name: /3月10日/ }).click();
await shot(page, '10-records-calendar');
await page.getByRole('heading', { name: '設定', exact: true }).scrollIntoViewIfNeeded();
await shot(page, '11-settings');
await click(page, '今日');
await click(page, 'やめる').catch(() => {});

page = await open({ events: sample(), theme: 'dark', fontSize: 'xlarge' });
await resume(page);
await shot(page, '12-dark-xlarge');
await click(page, '答え合わせ');
await shot(page, '13-dark-xlarge-answer');
await page.reload();
await page.getByRole('button', { name: /耳だけ/ }).click();
await shot(page, '14-listen');

page = await open({ voice: false });
await click(page, '男性の形');
await resume(page);
await click(page, '最初の文へ');
await page.waitForTimeout(1800);
await page.getByText('ヒンディー語の声がありません').click();
await shot(page, '15-no-voice');

await browser.close();
server.kill();
