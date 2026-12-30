import { expect, test } from '@playwright/test';
import { button, fakeVoices, finishNewPhrase, finishSwapAndSound, number, openRecords, resume, start, type FakeSpeech } from './helpers';

const DAY1 = new Date('2026-03-02T09:00:00+05:30');

test('初回起動から2タップで声に出す場面に進み、1日の流れを終えられる', async ({ page }) => {
  await fakeVoices(page);
  const began = Date.now();
  await start(page);
  await expect(page.getByText('新しいフレーズ：1/3 聞く')).toBeVisible();
  await button(page, '次へ：まねして言う').click();
  await expect(page.getByText('声に出して2回言う')).toBeVisible();
  expect(Date.now() - began).toBeLessThan(10_000);
  await button(page, '次へ：見ないで言う').click();
  await expect(page.locator('.hindi')).toHaveCount(0);
  await button(page, '答え合わせ').click();
  await expect(page.locator('.hindi .iast')).toHaveText('dhīre bolie');
  const spoken = await page.evaluate(() => (window as unknown as FakeSpeech).spoken);
  expect(spoken.at(-1)).toMatchObject({ text: 'धीरे बोलिए।', lang: 'hi-IN' });
  await button(page, '▶ ゆっくり').click();
  expect(await page.evaluate(() => (window as unknown as FakeSpeech).spoken.at(-1)!.rate)).toBeLessThan(0.8);
  await button(page, '言えた').click();
  await finishSwapAndSound(page);
  await expect(page.locator('.total')).toHaveText('通算 1 日目');
  await expect(page.getByText('今日 声に出した回数 4 回（累計 4 回）')).toBeVisible();
  await expect(page.getByText('覚え始めたフレーズが 0 → 1 になりました')).toBeVisible();
  // 終わったあとでも、移動中に耳だけモードを使える。
  await page.reload();
  await button(page, '🎧 耳だけ').click();
  await expect(button(page, '再生する')).toBeEnabled();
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
  await expect(again.locator('.menu [aria-current]')).toContainText('入れ替え');
  await resume(again);
  await expect(again.getByText('今日の記録はつきました。いつでもやめられます。')).toBeVisible();
  await expect(again.getByText('入れ替え 1/3')).toBeVisible();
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
  await expect(page.getByText('入れ替え 1/3')).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-03-03T03:10:00+05:30'));
  await page.reload();
  await expect(page.getByRole('heading', { name: '毎日5分、この順にやります' })).toBeVisible();
  await expect(page.locator('.menu')).toContainText('次はここ 1つ');
  await resume(page);
  await expect(page.getByText('復習 1/1')).toBeVisible();
  await button(page, '答え合わせ').click();
  await button(page, '言えた').click();
  await expect(page.getByText('新しいフレーズ：1/3 聞く')).toBeVisible();
});

test('ヒンディー語の声がなくても行き止まりにならない', async ({ page }) => {
  await start(page);
  await expect(page.getByText('ヒンディー語の声がありません')).toBeVisible();
  await page.getByText('ヒンディー語の声がありません').click();
  await expect(page.getByText(/読み上げコンテンツ/)).toBeVisible();
  await finishNewPhrase(page);
  for (let i = 0; i < 3; i++) {
    await button(page, '答え合わせ').click();
    await button(page, '言い終えた').click();
  }
  await expect(page.getByText('この問題は出せません')).toBeVisible();
  await button(page, '聞き分けをとばして終わる').click();
  await expect(page.locator('.total')).toBeVisible();
  await button(page, '記録・設定').click();
  await button(page, '今日').click();
  await button(page, '🎧 耳だけ').click();
  await expect(button(page, '再生する')).toBeDisabled();
});

test('マイクを拒否しても先に進める', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
  });
  await start(page);
  await button(page, '次へ：まねして言う').click();
  await button(page, '● 録音（任意）').click();
  await expect(page.getByText('マイクが使えません')).toBeVisible();
  await button(page, '次へ：見ないで言う').click();
  await button(page, '答え合わせ').click();
  await button(page, '迷った').click();
  await expect(page.getByText('今日の記録はつきました。いつでもやめられます。')).toBeVisible();
});

test('録音して聞き比べられ、直近10件だけ残る', async ({ page }) => {
  await fakeVoices(page);
  await start(page);
  await button(page, '次へ：まねして言う').click();
  for (let i = 0; i < 11; i++) {
    await button(page, '● 録音（任意）').click();
    await page.waitForTimeout(150);
    await button(page, '■ 録音を止める').click();
    await expect(button(page, '● 録音（任意）')).toBeEnabled();
  }
  await button(page, '▶ 模範→自分').click();
  await expect(page.getByText('再生できませんでした')).toHaveCount(0);
  const count = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open('hindi-speaking');
        open.onsuccess = () => {
          const req = open.result.transaction('recordings').objectStore('recordings').count();
          req.onsuccess = () => resolve(req.result);
        };
      }),
  );
  expect(count).toBe(10);
});

test('耳だけモード：日本語のあとヒンディー語を2回流し、聞いた時間を数える', async ({ page }) => {
  await fakeVoices(page);
  await page.clock.install({ time: DAY1 });
  await page.goto('./');
  await button(page, '男性の形').click();
  await button(page, '🎧 耳だけで聞く').click();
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

test('ヒンディー語の声がなくても、自分の録音は最後まで再生される', async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!this.muted) this.addEventListener('ended', () => Object.assign(window, { heard: true }));
      return play.call(this);
    };
  });
  await start(page);
  await button(page, '次へ：まねして言う').click();
  await button(page, '● 録音（任意）').click();
  await page.waitForTimeout(500);
  await button(page, '■ 録音を止める').click();
  await button(page, '▶ 模範→自分').click();
  await page.waitForFunction(() => (window as unknown as { heard?: boolean }).heard);
});

test('聞き分けにも「変だと思う」がある', async ({ page }) => {
  await fakeVoices(page);
  await start(page);
  await finishNewPhrase(page);
  for (let i = 0; i < 3; i++) {
    await button(page, '答え合わせ').click();
    await button(page, '言い終えた').click();
  }
  await button(page, '変だと思う').click();
  await openRecords(page);
  await expect(page.getByText(/聞き分け：/)).toBeVisible();
});

test('全体像、文のしくみ、組み立てが分かる', async ({ page }) => {
  await page.goto('./');
  await button(page, '男性の形').click();
  await expect(page.locator('.menu li')).toHaveCount(4);
  await expect(page.locator('.menu [aria-current]')).toContainText('新しい文');
  await button(page, '移動中').click();
  await resume(page);
  await expect(page.getByRole('heading', { name: '始める前に、3つだけ' })).toBeVisible();
  await button(page, '最初の文へ').click();
  await expect(page.locator('.parts tbody tr')).toHaveCount(2);
  await expect(page.locator('.parts tbody tr').first()).toContainText('ゆっくり');
  await button(page, '文のしくみ').click();
  await expect(page.locator('.basics > li')).toHaveCount(7);
  await button(page, '戻る').click();
  await button(page, '全体を見る').click();
  await expect(button(page, '✓ 移動中')).toBeVisible();
  await button(page, '使い方').click();
  await button(page, '練習に戻る').click();
});
