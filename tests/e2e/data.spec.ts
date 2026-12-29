import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import phrases from '../../content/phrases.json' with { type: 'json' };
import { button, finishNewPhrase, number, openRecords, start } from './helpers';

test('2週間空けて開いても復習は10枚まで', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-04-10T09:00:00+05:30'));
  await start(page);
  const events = phrases.slice(0, 25).map((p, i) => ({
    id: `seed-${i}`,
    t: Date.parse('2026-03-01T06:00:00Z') + i * 86_400_000,
    day: `2026-03-${String(i + 1).padStart(2, '0')}`,
    type: 'new',
    phraseId: p.id,
    grade: 'good',
    silent: false,
  }));
  await openRecords(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'seed.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        app: 'hindi-speaking',
        version: 1,
        exportedAt: Date.now(),
        settings: { gender: 'm', kana: false, fontSize: 'normal', theme: 'auto', silent: false },
        events,
      }),
    ),
  });
  await button(page, '置き換える').click();
  await expect(page.getByText('読み込みました。')).toBeVisible();
  await button(page, '今日').click();
  await expect(page.getByText('復習 1/10')).toBeVisible();
});

test('書き出したデータを空の端末に読み込むと、数字が一致する', async ({ page, browser }, info) => {
  await start(page);
  await finishNewPhrase(page);
  await button(page, '答え合わせ').click();
  await button(page, '言い終えた').click();
  await openRecords(page);
  await button(page, '使えた').click();
  const before = await page.locator('.numbers').innerText();

  const download = page.waitForEvent('download');
  await button(page, '書き出す').click();
  const path = info.outputPath('record.json');
  await (await download).saveAs(path);
  const exported = JSON.parse(readFileSync(path, 'utf8'));

  const fresh = await browser.newContext(info.project.use);
  const other = await fresh.newPage();
  await start(other);
  await openRecords(other);
  await other
    .locator('input[type=file]')
    .setInputFiles({ name: 'record.json', mimeType: 'application/json', buffer: readFileSync(path) });
  await button(other, '置き換える').click();
  await expect(other.getByText('読み込みました。')).toBeVisible();
  await expect(other.locator('.numbers')).toHaveText(before.replace(/\n+/g, ''), { useInnerText: false });
  await expect(number(other, '現実で使った回数')).toHaveText('1回');

  // もう一度書き出しても同じ履歴になる。
  const second = other.waitForEvent('download');
  await button(other, '書き出す').click();
  const path2 = info.outputPath('record2.json');
  await (await second).saveAs(path2);
  const byId = (list: { id: string }[]) => list.slice().sort((a, b) => a.id.localeCompare(b.id));
  expect(byId(JSON.parse(readFileSync(path2, 'utf8')).events)).toEqual(byId(exported.events));
  await fresh.close();
});

test('違うファイルを選んでも記録は変わらない', async ({ page }) => {
  await start(page);
  await finishNewPhrase(page);
  await openRecords(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"hello":1}'),
  });
  await expect(page.getByText('何も変更していません')).toBeVisible();
  await expect(number(page, '通算日数')).toHaveText('1日');
});

test('機内モードで開けて、外部への通信がない', async ({ page, context }) => {
  const external: string[] = [];
  context.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.host !== 'localhost:4173') external.push(r.url());
  });
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('新しいフレーズ：聞く')).toBeVisible();
  await finishNewPhrase(page);
  await button(page, '答え合わせ').click();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('400 20px "Noto Sans Devanagari"', 'ह'))).toBe(true);
  expect(external).toEqual([]);
});

test('以前からのページは同じ場所に残る', async ({ page }) => {
  await page.goto('http://localhost:4173/');
  await expect(page).toHaveTitle('Life Goal Tracker');
  await page.goto('http://localhost:4173/india-trip-prep.html');
  await expect(page).toHaveTitle('インド出張準備チェックリスト');
});

test('共有シートが拒否されたらダウンロードで書き出す', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await start(page);
  await openRecords(page);
  const download = page.waitForEvent('download');
  await button(page, '書き出す').click();
  expect((await download).suggestedFilename()).toMatch(/^hindi-record-.*\.json$/);
  await expect(page.getByText('書き出しました。')).toBeVisible();
});
