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
  page.setDefaultTimeout(8000);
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
    await page.getByRole('button', { name: 'はじめる' }).click();
    await page.getByRole('button', { name: '男性', exact: true }).click();
    await page.getByRole('button', { name: '中断してもどる' }).click();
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
    await page.getByRole('button', { name: 'レッスン', exact: true }).click();
  }
  return page;
}

const resume = (page) => page.getByRole('button', { name: /^(レッスンをはじめる|つづきから)/ }).click();
const tap = async (page, words) => {
  for (const w of words) await page.locator('.bank button:enabled').getByText(w, { exact: true }).first().click();
};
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
await click(page, 'はじめる');
await shot(page, '02-gender');
await click(page, '男性');
await shot(page, '03-word');
await click(page, '次へ');
await click(page, '次へ');
await shot(page, '04-quiz');
for (let i = 0; i < 2; i++) {
  const ja = (await page.locator('h1').innerText()).match(/「(.+)」/)[1];
  const part = phrases[0].parts.find((p) => p.ja === ja);
  await page.locator('.choices button').getByText(part.kana, { exact: true }).click();
  if (i === 0) await click(page, '次へ');
}
await click(page, '次へ');
await tap(page, ['ディーレー']);
await shot(page, '05-build');
await tap(page, ['ボーリエー']);
await click(page, '答え合わせ');
await shot(page, '06-build-ok');
await click(page, '次へ');
await shot(page, '07-say');
await click(page, '答えを見る');
await shot(page, '08-say-answer');
await click(page, '言えた');
await shot(page, '09-swap-word');
await click(page, '次へ');
await shot(page, '09-swap');
await click(page, '中断してもどる');
await shot(page, '10-path-resume');
await resume(page);
for (const [i, swap] of phrases[0].swaps.entries()) {
  while ((await page.locator('h1').innerText()) !== 'ことばを順に押して、文を作る') await click(page, '次へ');
  await tap(page, swap.parts.map((p) => p.kana));
  await click(page, '答え合わせ');
  if (i === 0) await shot(page, '09b-swap-ok');
  await page.getByRole('button', { name: /次へ$/ }).click();
}
await shot(page, '11-done');

page = await open({ events: sample() });
await shot(page, '12-path-day36');
await resume(page);
await tap(page, [(await page.locator('.bank button').first().innerText())]);
await click(page, '答え合わせ');
await shot(page, '13-review-wrong');
await click(page, '中断してもどる');
await click(page, '記録・設定');
await shot(page, '14-records');

page = await open({ events: sample(), theme: 'dark', fontSize: 'xlarge' });
await resume(page);
await shot(page, '15-dark-xlarge');

page = await open({ voice: false });
await click(page, 'はじめる');
await click(page, '男性');
await page.waitForTimeout(1800);
await shot(page, '16-no-voice');

await browser.close();
server.kill();
