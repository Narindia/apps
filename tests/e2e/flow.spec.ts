import { expect, test } from '@playwright/test';
import {
  build, button, fakeVoices, finishNewPhrase, finishSwaps, learnWords, number, openRecords, phrases, resume,
  start, tapWords, type FakeSpeech,
} from './helpers';

const DAY1 = new Date('2026-03-02T09:00:00+05:30');

test('初回はすぐ最初のことばが出て、1日の流れを終えられる', async ({ page }) => {
  await fakeVoices(page);
  await start(page);
  await expect(page.locator('.tabs')).toHaveCount(0);
  await expect(page.locator('.word .kana-big')).toHaveText('ディーレー');
  await expect(page.locator('.word .meaning')).toHaveText('ゆっくり');
  await finishNewPhrase(page);
  const spoken = await page.evaluate(() => (window as unknown as FakeSpeech).spoken);
  expect(spoken.some((s) => s.text === 'धीरे बोलिए।' && s.lang === 'hi-IN')).toBe(true);
  await finishSwaps(page);
  await expect(page.locator('.total')).toHaveText('通算 1 日目');
  await expect(page.getByText('今日 声に出した回数 3 回（累計 3 回）')).toBeVisible();
  await expect(page.getByText('習った文が 0 → 1 になりました')).toBeVisible();
  await button(page, '道のりを見る').click();
  await expect(page.getByRole('heading', { name: '今日の分は終わりました' })).toBeVisible();
  await button(page, '✓ ゆっくり話してください').click();
  await expect(page.locator('.blocks li')).toHaveCount(2);
  await button(page, '戻る').click();
  await button(page, '耳だけで聞く').click();
  await expect(button(page, '再生する')).toBeEnabled();
});

test('並べ間違えたら正しい形を見せて、もう一度作る', async ({ page }) => {
  await start(page);
  await learnWords(page);
  await tapWords(page, ['ボーリエー', 'ディーレー']);
  await button(page, '答え合わせ').click();
  await expect(page.getByText('✕ 正しくは「ディーレー ボーリエー」')).toBeVisible();
  await expect(page.locator('.blocks li')).toHaveCount(2);
  await button(page, 'もう一度作る').click();
  await build(page, phrases[0]!);
  await expect(button(page, '答えを見る')).toBeVisible();
});

test('正解できなくても先へ進めて、途中でやめられる', async ({ page }) => {
  await start(page);
  await button(page, '次へ').click();
  await button(page, '次へ').click();
  await page.locator('.choices button').first().click();
  await button(page, '次へ').click();
  await page.locator('.choices button').first().click();
  await button(page, '次へ').click();
  await button(page, 'わからないので答えを見る').click();
  await expect(page.getByText('答え：「ディーレー ボーリエー」')).toBeVisible();
  await expect(page.locator('.explain')).toContainText('副詞＋動詞');
  await button(page, '次へ').click();
  await expect(button(page, '答えを見る')).toBeVisible();
  await button(page, '× やめる').click();
  await expect(button(page, /^レッスンをはじめる/)).toBeVisible();
});

test('1枚だけで閉じても保存され、達成扱いになり、続きから再開できる', async ({ page, context }) => {
  await page.clock.setFixedTime(DAY1);
  await start(page);
  await finishNewPhrase(page);
  await page.waitForTimeout(300); // IndexedDBの書き込み完了を待つ（人が閉じる速さより十分短い）
  await page.close();
  const again = await context.newPage();
  await again.clock.setFixedTime(DAY1);
  await again.goto('./');
  await expect(again.getByRole('heading', { name: '今日の続きがあります' })).toBeVisible();
  await resume(again);
  await expect(again.getByText('新しいことば 1/1')).toBeVisible();
  await openRecords(again);
  await expect(number(again, '通算日数')).toHaveText('1日');
});

test('日付を進めると予定どおり復習が出る。午前3時が区切り', async ({ page }) => {
  await page.clock.setFixedTime(DAY1);
  await start(page);
  await finishNewPhrase(page);

  await page.clock.setFixedTime(new Date('2026-03-03T02:50:00+05:30'));
  await page.reload();
  await resume(page);
  await expect(page.getByText('新しいことば 1/1')).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-03-03T03:10:00+05:30'));
  await page.reload();
  await expect(page.locator('.path [aria-current]')).toContainText('次はここ');
  await resume(page);
  await expect(page.getByText('復習 1/1')).toBeVisible();
  await build(page, phrases[0]!);
  await expect(page.getByText(/新しいことば 1/)).toBeVisible();
});

test('ヒンディー語の声がなくても行き止まりにならない', async ({ page }) => {
  await start(page);
  await expect(page.getByText('ヒンディー語の声がありません')).toBeVisible();
  await page.getByText('ヒンディー語の声がありません').click();
  await expect(page.getByText(/読み上げコンテンツ/)).toBeVisible();
  await finishNewPhrase(page);
  await finishSwaps(page);
  await button(page, '耳だけで聞く').click();
  await expect(button(page, '再生する')).toBeDisabled();
});

test('耳だけモード：日本語のあとヒンディー語を2回流し、聞いた時間を数える', async ({ page }) => {
  await fakeVoices(page);
  await page.clock.install({ time: DAY1 });
  await page.goto('./');
  await button(page, 'はじめる').click();
  await button(page, '男性').click();
  await button(page, '× やめる').click();
  await button(page, '耳だけで聞く').click();
  await button(page, '再生する').click();
  await expect(page.getByText('画面が消え').first()).toBeVisible();
  for (let i = 0; i < 20; i++) await page.clock.runFor(500);
  const spoken = await page.evaluate(() => (window as unknown as FakeSpeech).spoken);
  const from = spoken.findIndex((s) => s.lang === 'ja-JP');
  expect(spoken.slice(from, from + 3).map((s) => s.lang)).toEqual(['ja-JP', 'hi-IN', 'hi-IN']);
  await button(page, '停止').click();
  await button(page, '今日の画面に戻る').click();
  await openRecords(page);
  await expect(number(page, '声に出した累計')).toHaveText('0回');
  await expect(number(page, '通算日数')).toHaveText('0日');
});

test('会話練習の文をコピーできる', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await start(page);
  await finishNewPhrase(page);
  await openRecords(page);
  await button(page, '会話練習をコピー').click();
  await expect(page.getByText('コピーしました')).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('私が覚えたフレーズ：धीरे बोलिए।');
  expect(text).toContain('私の動詞は男性形が正しい');
});

test('道のり、文のしくみ、使い方を開ける。ローマ字は設定で出る', async ({ page }) => {
  await start(page);
  await button(page, '× やめる').click();
  await expect(page.locator('.path details')).toHaveCount(7);
  await expect(page.locator('.path li:visible')).toHaveCount(5);
  await button(page, '文のしくみ').click();
  await expect(page.locator('.basics > li')).toHaveCount(8);
  await button(page, '戻る').click();
  await button(page, '使い方').click();
  await button(page, '戻る').click();
  await openRecords(page);
  await page.getByRole('group', { name: 'ローマ字' }).getByRole('button', { name: '出す', exact: true }).click();
  await button(page, 'レッスン').click();
  await resume(page);
  await expect(page.locator('.word [lang="hi-Latn"]')).toHaveText('dhīre');
});
