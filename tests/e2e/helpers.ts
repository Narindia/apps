import { expect, type Page } from '@playwright/test';
import phrases from '../../content/phrases.json' with { type: 'json' };

export { phrases };
export type Utterance = (typeof phrases)[number]['swaps'][number];

/** 端末の読み上げをまねる。ヘッドレスのChromeにはヒンディー語の声がない。 */
export interface FakeSpeech {
  spoken: { text: string; lang: string; rate: number }[];
}

export async function fakeVoices(page: Page) {
  await page.addInitScript(() => {
    const spoken: FakeSpeech['spoken'] = [];
    Object.assign(window, { spoken });
    const voices = [
      { lang: 'hi-IN', name: 'Lekha', localService: true },
      { lang: 'ja-JP', name: 'Kyoko', localService: true },
    ];
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => voices,
        speak: (u: SpeechSynthesisUtterance) => {
          spoken.push({ text: u.text, lang: u.lang, rate: u.rate });
          setTimeout(() => u.onend?.(new Event('end') as SpeechSynthesisEvent), 30);
        },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
}

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

/** 初回：説明 → 話し方 → そのまま最初のレッスン。 */
export async function start(page: Page) {
  await page.goto('./');
  await button(page, 'はじめる').click();
  await button(page, '男性').click();
}

export const resume = (page: Page) => button(page, /^(レッスンをはじめる|つづきから)/).click();

export async function tapWords(page: Page, words: string[]) {
  for (const word of words) {
    await page.locator('.bank button:enabled').getByText(word, { exact: true }).first().click();
  }
}

export async function build(page: Page, u: Utterance) {
  // 替える練習では、先に新しい語のカードが出る。
  await expect(page.locator('h1')).toBeVisible();
  while ((await page.locator('h1').innerText()) !== 'ことばを順に押して、文を作る') await button(page, '次へ').click();
  await tapWords(page, u.parts.map((p) => p.kana));
  await button(page, '答え合わせ').click();
  await expect(page.getByText('✓ 正解')).toBeVisible();
  await button(page, /次へ$/).click();
}

/** 単語カードと意味当てを終えて、文を作る画面まで進む。 */
export async function learnWords(page: Page) {
  const title = page.locator('h1');
  await expect(title).toBeVisible();
  while (/まねして言う|読んで言う/.test(await title.innerText())) await button(page, '次へ').click();
  for (;;) {
    const ja = (await title.innerText()).match(/^「(.+)」はどれ？$/)?.[1];
    if (!ja) return;
    const kana = phrases.flatMap((p) => p.parts).find((p) => p.ja === ja)!.kana;
    await page.locator('.choices button').getByText(kana, { exact: true }).click();
    await button(page, '次へ').click();
  }
}

export async function finishNewPhrase(page: Page, index = 0, grade: '言えた' | 'まだ言えない' = '言えた') {
  await learnWords(page);
  await build(page, phrases[index]!);
  await button(page, '答えを見る').click();
  await button(page, grade).click();
  await expect(page.getByText('今日の記録はつきました')).toBeVisible();
}

export async function finishSwaps(page: Page, index = 0) {
  for (const swap of phrases[index]!.swaps) {
    await build(page, swap);
  }
  await expect(page.getByText('今日のレッスンは終わりです')).toBeVisible();
}

export async function openRecords(page: Page) {
  const close = button(page, '中断してもどる');
  if (await close.isVisible()) await close.click();
  await button(page, '記録・設定').click();
  await expect(page.locator('.numbers')).toBeVisible();
}

export const number = (page: Page, label: string) =>
  page.locator('.numbers div').filter({ hasText: label }).locator('dd');
