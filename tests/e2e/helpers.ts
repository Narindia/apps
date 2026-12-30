import { expect, type Page } from '@playwright/test';

export interface FakeSpeech {
  spoken: { text: string; lang: string; rate: number }[];
}

/** 端末のヒンディー語と日本語の声の代わり。 */
export async function fakeVoices(page: Page) {
  await page.addInitScript(() => {
    const spoken: FakeSpeech['spoken'] = [];
    const voices = [
      { lang: 'hi-IN', name: 'fake-hi', localService: true },
      { lang: 'ja-JP', name: 'fake-ja', localService: true },
    ];
    class Utterance {
      lang = '';
      rate = 1;
      voice: unknown = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Utterance });
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => voices,
        speak: (u: Utterance) => {
          spoken.push({ text: u.text, lang: u.lang, rate: u.rate });
          setTimeout(() => u.onend?.(), 20);
        },
        cancel: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
      },
    });
    Object.assign(window, { spoken });
  });
}

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

export async function start(page: Page) {
  await page.goto('./');
  await button(page, '男性の形').click();
  await resume(page);
  await button(page, '最初の文へ').click();
}

export const resume = (page: Page) => button(page, /^(はじめる|つづきから)：/).click();

export async function finishNewPhrase(page: Page) {
  await button(page, '次へ：まねして言う').click();
  await button(page, '次へ：見ないで言う').click();
  await button(page, '答え合わせ').click();
  await button(page, '言えた').click();
  await expect(page.getByText('今日の記録はつきました。いつでもやめられます。')).toBeVisible();
}

export async function finishSwapAndSound(page: Page) {
  for (let i = 0; i < 3; i++) {
    await expect(page.getByText(`入れ替え ${i + 1}/3`)).toBeVisible();
    await button(page, '答え合わせ').click();
    await button(page, '言い終えた').click();
  }
  for (let i = 0; i < 5; i++) {
    await expect(page.getByText(`聞き分け ${i + 1}/5`)).toBeVisible();
    await page.locator('.choices button').first().click();
    await button(page, '次へ').click();
  }
  await expect(page.getByText(/通算/).first()).toBeVisible();
}

export async function openRecords(page: Page) {
  await button(page, '記録・設定').click();
  await expect(page.locator('.numbers')).toBeVisible();
}

export const number = (page: Page, label: string) =>
  page.locator('.numbers div').filter({ hasText: label }).locator('dd');
